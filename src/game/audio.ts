import { assetUrl, type AmbienceId } from "./content";

export const DEFAULT_VOLUME = 60;
export const AMBIENCE_RATIO = 0.42;
export const AMBIENCE_FADE_MS = 400;

export interface MotsAudioSettings {
  enabled: boolean;
  volume: number;
  ambienceEnabled: boolean;
}

export interface AudioParamLike {
  value: number;
  setValueAtTime(value: number, time: number): unknown;
  linearRampToValueAtTime(value: number, time: number): unknown;
  exponentialRampToValueAtTime(value: number, time: number): unknown;
  setTargetAtTime(value: number, time: number, timeConstant: number): unknown;
}

export interface GainNodeLike {
  gain: AudioParamLike;
  connect(node: unknown): unknown;
}

export interface OscillatorNodeLike {
  type: OscillatorType;
  frequency: AudioParamLike;
  connect(node: unknown): unknown;
  start(time?: number): void;
  stop(time?: number): void;
}

export interface BufferSourceLike {
  buffer: AudioBufferLike | null;
  loop: boolean;
  connect(node: unknown): unknown;
  start(time?: number): void;
  stop(time?: number): void;
}

export interface AudioBufferLike {
  duration: number;
}

export interface AudioContextLike {
  currentTime: number;
  state: AudioContextState;
  destination: unknown;
  createGain(): GainNodeLike;
  createOscillator(): OscillatorNodeLike;
  createBufferSource(): BufferSourceLike;
  createBuffer(channels: number, length: number, sampleRate: number): AudioBufferLike;
  decodeAudioData(data: ArrayBuffer): Promise<AudioBufferLike>;
  resume(): Promise<void> | void;
  suspend(): Promise<void> | void;
  close(): Promise<void> | void;
}

export interface MotsAudioDeps {
  createContext?: () => AudioContextLike | null;
  loadArrayBuffer?: (url: string) => Promise<ArrayBuffer>;
}

export function clampVolume(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return DEFAULT_VOLUME;
  return Math.min(100, Math.max(0, Math.round(value)));
}

export function audioGains(volume: number): { effects: number; ambience: number } {
  const ratio = clampVolume(volume) / 100;
  return { effects: ratio, ambience: ratio * AMBIENCE_RATIO };
}

function defaultCreateContext(): AudioContextLike | null {
  if (typeof window === "undefined") return null;
  try {
    const win = window as unknown as {
      AudioContext?: typeof AudioContext;
      webkitAudioContext?: typeof AudioContext;
    };
    const AC = win.AudioContext ?? win.webkitAudioContext;
    if (!AC) return null;
    return new AC() as unknown as AudioContextLike;
  } catch {
    return null;
  }
}

async function defaultLoadArrayBuffer(url: string): Promise<ArrayBuffer> {
  const response = await fetch(url);
  if (!response.ok) throw new Error("audio indisponible");
  return response.arrayBuffer();
}

interface PlayingAmbience {
  id: AmbienceId;
  source: BufferSourceLike;
  fade: GainNodeLike;
}

/** Effets synthetises et ambiances locales, sur un unique contexte Web Audio cree au premier geste. */
export class MotsAudio {
  private settings: MotsAudioSettings = {
    enabled: true,
    volume: DEFAULT_VOLUME,
    ambienceEnabled: true,
  };
  private ctx: AudioContextLike | null = null;
  private master: GainNodeLike | null = null;
  private ambienceBus: GainNodeLike | null = null;
  private unlocked = false;
  private disposed = false;
  private desiredAmbience: AmbienceId | null = null;
  private playing: PlayingAmbience | null = null;
  private buffers = new Map<AmbienceId, AudioBufferLike>();
  private pendingLoads = new Map<AmbienceId, Promise<AudioBufferLike>>();
  private token = 0;
  private lastTick = -Infinity;
  private readonly createContext: () => AudioContextLike | null;
  private readonly loadArrayBuffer: (url: string) => Promise<ArrayBuffer>;

  constructor(deps: MotsAudioDeps = {}) {
    this.createContext = deps.createContext ?? defaultCreateContext;
    this.loadArrayBuffer = deps.loadArrayBuffer ?? defaultLoadArrayBuffer;
  }

  setEnabled(enabled: boolean): void {
    this.setSettings({ ...this.settings, enabled });
  }

  setSettings(next: MotsAudioSettings): void {
    const volume = clampVolume(next.volume);
    this.settings = {
      enabled: Boolean(next.enabled),
      volume,
      ambienceEnabled: Boolean(next.ambienceEnabled),
    };
    if (!this.unlocked) return;
    if (!this.settings.enabled) {
      this.token += 1;
      this.updateGains();
      this.stopImmediately();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.updateGains();
    if (!this.settings.ambienceEnabled) {
      this.token += 1;
      this.fadeOutCurrent();
      return;
    }
    this.applyAmbience();
  }

  unlock(): void {
    if (this.disposed) return;
    this.unlocked = true;
    if (!this.settings.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      if (ctx.state === "suspended") void ctx.resume();
    } catch {
      /* contexte indisponible */
    }
    this.applyAmbience();
  }

  setAmbience(id: AmbienceId | null): void {
    this.desiredAmbience = id;
    this.token += 1;
    if (!this.unlocked) return;
    this.applyAmbience();
  }

  handleVisibility(hidden: boolean): void {
    const ctx = this.ctx;
    if (!ctx) return;
    try {
      if (hidden) {
        void ctx.suspend();
      } else if (this.unlocked && this.settings.enabled && ctx.state === "suspended") {
        void ctx.resume();
      }
    } catch {
      /* contexte indisponible */
    }
  }

  private ensureContext(): AudioContextLike | null {
    if (this.disposed || !this.settings.enabled) return null;
    if (this.ctx) return this.ctx;
    let ctx: AudioContextLike | null = null;
    try {
      ctx = this.createContext();
    } catch {
      ctx = null;
    }
    if (!ctx) return null;
    try {
      const master = ctx.createGain();
      const bus = ctx.createGain();
      const gains = audioGains(this.settings.volume);
      master.gain.value = this.settings.enabled ? gains.effects : 0;
      bus.gain.value = this.settings.enabled && this.settings.ambienceEnabled ? gains.ambience : 0;
      master.connect(ctx.destination);
      bus.connect(ctx.destination);
      this.ctx = ctx;
      this.master = master;
      this.ambienceBus = bus;
      return ctx;
    } catch {
      this.ctx = null;
      this.master = null;
      this.ambienceBus = null;
      try {
        void ctx.close();
      } catch {
        /* contexte deja ferme */
      }
      return null;
    }
  }

  private updateGains(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const gains = audioGains(this.settings.volume);
    const effects = this.settings.enabled ? gains.effects : 0;
    const ambience = this.settings.enabled ? gains.ambience : 0;
    try {
      this.master?.gain.setTargetAtTime(effects, now, 0.03);
      this.ambienceBus?.gain.setTargetAtTime(ambience, now, 0.03);
    } catch {
      /* parametre indisponible */
    }
  }

  private applyAmbience(): void {
    const ctx = this.ctx;
    if (!ctx || !this.unlocked || !this.settings.enabled) return;
    const target = this.settings.ambienceEnabled ? this.desiredAmbience : null;
    if (this.playing && this.playing.id !== target) this.fadeOutCurrent();
    if (!target) return;
    if (this.playing?.id === target) return;
    const cached = this.buffers.get(target);
    if (cached) {
      this.startSource(target, cached);
      return;
    }
    const token = this.token;
    let pending = this.pendingLoads.get(target);
    if (!pending) {
      const load = this.loadBuffer(target)
        .then((buffer) => {
          this.buffers.set(target, buffer);
          return buffer;
        })
        .finally(() => {
          if (this.pendingLoads.get(target) === load) this.pendingLoads.delete(target);
        });
      this.pendingLoads.set(target, load);
      pending = load;
    }
    void pending
      .then((buffer) => {
        if (token !== this.token) return;
        if (!this.unlocked || !this.settings.enabled || !this.settings.ambienceEnabled) return;
        if (this.desiredAmbience !== target) return;
        if (this.playing?.id === target) return;
        this.startSource(target, buffer);
      })
      .catch(() => {
        /* ambiance silencieuse si le fichier manque */
      });
  }

  private async loadBuffer(id: AmbienceId): Promise<AudioBufferLike> {
    const data = await this.loadArrayBuffer(assetUrl(`audio/${id}.mp3`));
    if (!this.ctx) throw new Error("contexte absent");
    return this.ctx.decodeAudioData(data);
  }

  private startSource(id: AmbienceId, buffer: AudioBufferLike): void {
    const ctx = this.ctx;
    const bus = this.ambienceBus;
    if (!ctx || !bus) return;
    try {
      const now = ctx.currentTime;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const fade = ctx.createGain();
      fade.gain.setValueAtTime(0, now);
      fade.gain.linearRampToValueAtTime(1, now + AMBIENCE_FADE_MS / 1000);
      source.connect(fade);
      fade.connect(bus);
      source.start(now);
      this.playing = { id, source, fade };
    } catch {
      /* source indisponible */
    }
  }

  private fadeOutCurrent(): void {
    const current = this.playing;
    this.playing = null;
    const ctx = this.ctx;
    if (!current || !ctx) return;
    const stopAt = ctx.currentTime + AMBIENCE_FADE_MS / 1000;
    try {
      current.fade.gain.linearRampToValueAtTime(0, stopAt);
      current.source.stop(stopAt);
    } catch {
      /* deja arretee */
    }
  }

  private stopImmediately(): void {
    const current = this.playing;
    this.playing = null;
    const ctx = this.ctx;
    if (!current || !ctx) return;
    try {
      current.source.stop(ctx.currentTime);
    } catch {
      /* deja arretee */
    }
  }

  private canPlay(): boolean {
    return this.unlocked && this.settings.enabled && !this.disposed && this.ctx !== null && this.master !== null;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = "sine",
    gain = 0.08,
    delay = 0,
    slideTo?: number,
  ): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    try {
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), start + duration);
      g.gain.setValueAtTime(0, start);
      g.gain.linearRampToValueAtTime(gain, start + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(g);
      g.connect(master);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    } catch {
      /* oscillateur indisponible */
    }
  }

  click(): void {
    this.tone(392, 0.06, "triangle", 0.05);
  }

  select(): void {
    this.tone(440, 0.045, "sine", 0.03);
  }

  tap(): void {
    this.tone(523, 0.05, "sine", 0.03);
  }

  tick(): void {
    if (!this.canPlay()) return;
    const now = this.ctx?.currentTime ?? 0;
    if (now - this.lastTick < 0.045) return;
    this.lastTick = now;
    this.tone(698, 0.035, "sine", 0.03);
  }

  found(): void {
    this.tone(523, 0.12, "triangle", 0.09);
    this.tone(784, 0.16, "triangle", 0.08, 0.08);
  }

  alreadyFound(): void {
    this.tone(392, 0.045, "sine", 0.025);
    this.tone(330, 0.05, "sine", 0.02, 0.06);
  }

  miss(): void {
    this.tone(196, 0.16, "triangle", 0.05, 0, 130);
  }

  hint(): void {
    this.tone(659, 0.1, "sine", 0.06);
  }

  complete(): void {
    this.tone(261.63, 0.55, "sine", 0.045);
    [523, 659, 784, 1046].forEach((freq, index) => {
      this.tone(freq, 0.2, "triangle", 0.09, index * 0.11);
    });
  }

  next(): void {
    this.tone(587, 0.09, "triangle", 0.06);
    this.tone(784, 0.12, "triangle", 0.05, 0.07);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.token += 1;
    this.unlocked = false;
    this.playing = null;
    const ctx = this.ctx;
    this.ctx = null;
    this.master = null;
    this.ambienceBus = null;
    if (!ctx) return;
    try {
      void ctx.close();
    } catch {
      /* deja ferme */
    }
  }
}
