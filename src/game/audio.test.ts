import { describe, expect, it, vi } from "vitest";
import { assetUrl } from "./content";
import {
  AMBIENCE_FADE_MS,
  AMBIENCE_RATIO,
  DEFAULT_VOLUME,
  MotsAudio,
  audioGains,
  clampVolume,
  type AudioBufferLike,
  type AudioContextLike,
  type AudioParamLike,
  type BufferSourceLike,
  type GainNodeLike,
  type OscillatorNodeLike,
} from "./audio";

interface TaggedBuffer extends AudioBufferLike {
  tag: string;
}

class FakeParam implements AudioParamLike {
  value: number;
  calls: { method: string; args: number[] }[] = [];

  constructor(value = 1) {
    this.value = value;
  }

  private record(method: string, args: number[]) {
    this.calls.push({ method, args });
  }

  setValueAtTime(value: number, time: number) {
    this.value = value;
    this.record("setValueAtTime", [value, time]);
    return this;
  }

  linearRampToValueAtTime(value: number, time: number) {
    this.value = value;
    this.record("linearRampToValueAtTime", [value, time]);
    return this;
  }

  exponentialRampToValueAtTime(value: number, time: number) {
    this.value = value;
    this.record("exponentialRampToValueAtTime", [value, time]);
    return this;
  }

  setTargetAtTime(value: number, time: number, timeConstant: number) {
    this.value = value;
    this.record("setTargetAtTime", [value, time, timeConstant]);
    return this;
  }

  last(method: string) {
    return [...this.calls].reverse().find((call) => call.method === method);
  }
}

class FakeGain implements GainNodeLike {
  gain = new FakeParam(1);
  connections: unknown[] = [];

  connect(node: unknown) {
    this.connections.push(node);
    return node;
  }
}

class FakeOsc implements OscillatorNodeLike {
  type: OscillatorType = "sine";
  frequency = new FakeParam(440);
  connections: unknown[] = [];
  started: number | null = null;
  stopped: number | null = null;

  connect(node: unknown) {
    this.connections.push(node);
    return node;
  }

  start(time?: number) {
    this.started = time ?? 0;
  }

  stop(time?: number) {
    this.stopped = time ?? 0;
  }
}

class FakeSource implements BufferSourceLike {
  buffer: AudioBufferLike | null = null;
  loop = false;
  connections: unknown[] = [];
  started: number | null = null;
  stopped: number | null = null;
  stopCalls: number[] = [];

  connect(node: unknown) {
    this.connections.push(node);
    return node;
  }

  start(time?: number) {
    this.started = time ?? 0;
  }

  stop(time?: number) {
    const at = time ?? 0;
    this.stopped = at;
    this.stopCalls.push(at);
  }
}

class FakeContext implements AudioContextLike {
  currentTime = 0;
  state: AudioContextState;
  destination = { name: "destination" };
  gains: FakeGain[] = [];
  oscs: FakeOsc[] = [];
  sources: FakeSource[] = [];
  calls: string[] = [];

  constructor(
    private readonly decoded: Map<ArrayBuffer, TaggedBuffer> = new Map(),
    initial: AudioContextState = "running",
  ) {
    this.state = initial;
  }

  createGain() {
    const gain = new FakeGain();
    this.gains.push(gain);
    return gain;
  }

  createOscillator() {
    const osc = new FakeOsc();
    this.oscs.push(osc);
    return osc;
  }

  createBufferSource() {
    const source = new FakeSource();
    this.sources.push(source);
    return source;
  }

  createBuffer(_channels: number, length: number, sampleRate: number): AudioBufferLike {
    return { duration: length / sampleRate };
  }

  decodeAudioData(data: ArrayBuffer): Promise<AudioBufferLike> {
    return Promise.resolve(this.decoded.get(data) ?? { duration: 1, tag: "inconnu" });
  }

  resume() {
    this.calls.push("resume");
    this.state = "running";
    return Promise.resolve();
  }

  suspend() {
    this.calls.push("suspend");
    this.state = "suspended";
    return Promise.resolve();
  }

  close() {
    this.calls.push("close");
    this.state = "closed";
    return Promise.resolve();
  }
}

const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

function harness(options: { state?: AudioContextState } = {}) {
  const contexts: FakeContext[] = [];
  const loads: string[] = [];
  const decoded = new Map<ArrayBuffer, TaggedBuffer>();
  const loadArrayBuffer = vi.fn(async (url: string) => {
    loads.push(url);
    const raw = new ArrayBuffer(8);
    decoded.set(raw, { duration: 1, tag: url });
    return raw;
  });
  const audio = new MotsAudio({
    createContext: () => {
      const ctx = new FakeContext(decoded, options.state ?? "running");
      contexts.push(ctx);
      return ctx;
    },
    loadArrayBuffer,
  });
  return { audio, contexts, loads, loadArrayBuffer, decoded };
}

describe("MotsAudio : constantes et calculs", () => {
  it("borne le volume et calcule les gains des effets et de l'ambiance", () => {
    expect(DEFAULT_VOLUME).toBe(60);
    expect(AMBIENCE_RATIO).toBe(0.42);
    expect(AMBIENCE_FADE_MS).toBe(400);
    expect(clampVolume(60)).toBe(60);
    expect(clampVolume(0)).toBe(0);
    expect(clampVolume(-12)).toBe(0);
    expect(clampVolume(140)).toBe(100);
    expect(clampVolume(33.6)).toBe(34);
    expect(clampVolume(Number.NaN)).toBe(60);
    expect(clampVolume("80")).toBe(60);
    expect(clampVolume(undefined)).toBe(60);
    const gains = audioGains(60);
    expect(gains.effects).toBeCloseTo(0.6, 5);
    expect(gains.ambience).toBeCloseTo(0.252, 5);
    expect(audioGains(0)).toEqual({ effects: 0, ambience: 0 });
    expect(audioGains(250).effects).toBe(1);
    expect(audioGains(250).ambience).toBeCloseTo(0.42, 5);
  });
});

describe("MotsAudio : déblocage et ambiances", () => {
  it("ne crée aucun contexte et ne charge rien avant unlock", async () => {
    const { audio, contexts, loads } = harness();
    audio.setAmbience("campagne");
    audio.click();
    audio.found();
    await flush();
    expect(contexts).toHaveLength(0);
    expect(loads).toHaveLength(0);
  });

  it("crée le contexte une fois au déblocage et démarre l'ambiance demandée", async () => {
    const { audio, contexts, loads } = harness({ state: "suspended" });
    audio.setAmbience("campagne");
    audio.unlock();
    audio.unlock();
    expect(contexts).toHaveLength(1);
    const ctx = contexts[0];
    expect(ctx.calls).toContain("resume");
    await flush();
    expect(loads).toHaveLength(1);
    expect(loads[0]).toBe(assetUrl("audio/campagne.mp3"));
    expect(loads[0].endsWith("audio/campagne.mp3")).toBe(true);
    expect(loads[0].startsWith("http")).toBe(false);
    expect(ctx.sources).toHaveLength(1);
    const source = ctx.sources[0];
    expect(source.loop).toBe(true);
    expect((source.buffer as TaggedBuffer).tag).toBe(assetUrl("audio/campagne.mp3"));
    expect(source.started).toBe(0);
    const fade = source.connections[0] as FakeGain;
    const bus = ctx.gains[1];
    expect(fade.connections[0]).toBe(bus);
    expect(bus.connections[0]).toBe(ctx.destination);
    expect(fade.gain.calls[0]).toEqual({ method: "setValueAtTime", args: [0, 0] });
    expect(fade.gain.last("linearRampToValueAtTime")?.args).toEqual([1, 0.4]);
  });

  it("change d'ambiance avec fondu, ne recharge pas la même et s'arrête sur null", async () => {
    const { audio, contexts, loads } = harness();
    audio.unlock();
    audio.setAmbience("campagne");
    await flush();
    expect(loads).toEqual([assetUrl("audio/campagne.mp3")]);
    const ctx = contexts[0];
    const first = ctx.sources[0];
    audio.setAmbience("campagne");
    await flush();
    expect(loads).toHaveLength(1);
    expect(ctx.sources).toHaveLength(1);
    ctx.currentTime = 5;
    audio.setAmbience("maison");
    await flush();
    expect(loads).toHaveLength(2);
    expect(loads[1].endsWith("audio/maison.mp3")).toBe(true);
    const firstGain = first.connections[0] as FakeGain;
    expect(firstGain.gain.last("linearRampToValueAtTime")?.args).toEqual([0, 5.4]);
    expect(first.stopped).toBeCloseTo(5.4, 5);
    expect(ctx.sources).toHaveLength(2);
    expect((ctx.sources[1].buffer as TaggedBuffer).tag).toBe(assetUrl("audio/maison.mp3"));
    ctx.currentTime = 8;
    audio.setAmbience(null);
    const secondGain = ctx.sources[1].connections[0] as FakeGain;
    expect(secondGain.gain.last("linearRampToValueAtTime")?.args).toEqual([0, 8.4]);
    expect(ctx.sources[1].stopped).toBeCloseTo(8.4, 5);
  });

  it("ignore une promesse de chargement obsolète", async () => {
    const resolvers: Record<string, (buffer: ArrayBuffer) => void> = {};
    const calls: string[] = [];
    const decoded = new Map<ArrayBuffer, TaggedBuffer>();
    const ctx = new FakeContext(decoded);
    const audio = new MotsAudio({
      createContext: () => ctx,
      loadArrayBuffer: (url) => {
        calls.push(url);
        const name = url.split("/").pop() ?? url;
        return new Promise<ArrayBuffer>((resolve) => {
          resolvers[name] = resolve;
        });
      },
    });
    audio.unlock();
    audio.setAmbience("mer");
    audio.setAmbience("pluie");
    expect(calls.map((url) => url.split("/").pop())).toEqual(["mer.mp3", "pluie.mp3"]);
    const rainBuffer = new ArrayBuffer(8);
    decoded.set(rainBuffer, { duration: 1, tag: "pluie" });
    resolvers["pluie.mp3"](rainBuffer);
    await flush();
    expect(ctx.sources).toHaveLength(1);
    expect((ctx.sources[0].buffer as TaggedBuffer).tag).toBe("pluie");
    const seaBuffer = new ArrayBuffer(8);
    decoded.set(seaBuffer, { duration: 1, tag: "mer" });
    resolvers["mer.mp3"](seaBuffer);
    await flush();
    expect(ctx.sources).toHaveLength(1);
    expect((ctx.sources[0].buffer as TaggedBuffer).tag).toBe("pluie");
  });

  it("respecte enabled et ambienceEnabled", async () => {
    const { audio, contexts, loads } = harness();
    audio.setSettings({ enabled: true, volume: 60, ambienceEnabled: false });
    audio.unlock();
    audio.setAmbience("campagne");
    await flush();
    expect(contexts).toHaveLength(1);
    expect(loads).toHaveLength(0);
    expect(contexts[0].sources).toHaveLength(0);
    audio.setSettings({ enabled: true, volume: 60, ambienceEnabled: true });
    await flush();
    expect(loads).toHaveLength(1);
    expect(contexts[0].sources).toHaveLength(1);
    const ctx = contexts[0];
    const source = ctx.sources[0];
    const master = ctx.gains[0];
    const bus = ctx.gains[1];
    ctx.currentTime = 3;
    audio.setSettings({ enabled: false, volume: 60, ambienceEnabled: true });
    expect(master.gain.last("setTargetAtTime")?.args[0]).toBe(0);
    expect(bus.gain.last("setTargetAtTime")?.args[0]).toBe(0);
    expect(source.stopped).toBe(3);
    const oscCount = ctx.oscs.length;
    audio.click();
    expect(ctx.oscs).toHaveLength(oscCount);
    ctx.currentTime = 4;
    audio.setSettings({ enabled: true, volume: 60, ambienceEnabled: true });
    expect(master.gain.last("setTargetAtTime")?.args[0]).toBeCloseTo(0.6, 5);
    expect(bus.gain.last("setTargetAtTime")?.args[0]).toBeCloseTo(0.252, 5);
    await flush();
    expect(loads).toHaveLength(1);
    expect(ctx.sources).toHaveLength(2);
    expect(ctx.sources[1].started).toBe(4);
    ctx.currentTime = 6;
    audio.setSettings({ enabled: true, volume: 60, ambienceEnabled: false });
    expect(ctx.sources[1].stopped).toBeCloseTo(6.4, 5);
    await flush();
    expect(ctx.sources).toHaveLength(2);
    audio.setSettings({ enabled: true, volume: 60, ambienceEnabled: true });
    await flush();
    expect(ctx.sources).toHaveLength(3);
  });

  it("met à jour les gains au changement de volume et borne la valeur", () => {
    const { audio, contexts } = harness();
    audio.unlock();
    const ctx = contexts[0];
    const master = ctx.gains[0];
    const bus = ctx.gains[1];
    expect(master.gain.value).toBeCloseTo(0.6, 5);
    expect(bus.gain.value).toBeCloseTo(0.252, 5);
    audio.setSettings({ enabled: true, volume: 30, ambienceEnabled: true });
    expect(master.gain.last("setTargetAtTime")?.args[0]).toBeCloseTo(0.3, 5);
    expect(bus.gain.last("setTargetAtTime")?.args[0]).toBeCloseTo(0.126, 5);
    audio.setSettings({ enabled: true, volume: 250, ambienceEnabled: true });
    expect(master.gain.last("setTargetAtTime")?.args[0]).toBe(1);
    expect(bus.gain.last("setTargetAtTime")?.args[0]).toBeCloseTo(0.42, 5);
  });
});

describe("MotsAudio : visibilité, effets et cycle de vie", () => {
  it("suspend et reprend le contexte selon la visibilité", () => {
    const { audio, contexts } = harness();
    audio.handleVisibility(false);
    expect(contexts).toHaveLength(0);
    audio.unlock();
    const ctx = contexts[0];
    audio.handleVisibility(true);
    expect(ctx.calls).toContain("suspend");
    expect(ctx.state).toBe("suspended");
    audio.handleVisibility(false);
    expect(ctx.calls.filter((call) => call === "resume")).toHaveLength(1);
    expect(ctx.state).toBe("running");
    ctx.calls.length = 0;
    audio.setSettings({ enabled: false, volume: 60, ambienceEnabled: true });
    ctx.state = "suspended";
    audio.handleVisibility(false);
    expect(ctx.calls).not.toContain("resume");
  });

  it("joue les effets avec douceur, limite tick et évite sawtooth", () => {
    const { audio, contexts } = harness();
    audio.unlock();
    const ctx = contexts[0];
    ctx.currentTime = 10;
    audio.tick();
    audio.tick();
    expect(ctx.oscs).toHaveLength(1);
    ctx.currentTime = 10.02;
    audio.tick();
    expect(ctx.oscs).toHaveLength(1);
    ctx.currentTime = 10.06;
    audio.tick();
    expect(ctx.oscs).toHaveLength(2);
    ctx.oscs.length = 0;
    audio.miss();
    expect(ctx.oscs).toHaveLength(1);
    expect(["triangle", "sine"]).toContain(ctx.oscs[0].type);
    const slide = ctx.oscs[0].frequency.last("exponentialRampToValueAtTime");
    expect(slide?.args[0]).toBeLessThan(196);
    ctx.oscs.length = 0;
    audio.alreadyFound();
    expect(ctx.oscs).toHaveLength(2);
    ctx.oscs.length = 0;
    audio.complete();
    expect(ctx.oscs.length).toBeGreaterThanOrEqual(5);
    const freqs = ctx.oscs.map(
      (osc) => osc.frequency.calls.find((call) => call.method === "setValueAtTime")?.args[0] ?? 0,
    );
    const arpeggio = [523, 659, 784, 1046].map((target) => freqs.findIndex((freq) => Math.abs(freq - target) < 0.5));
    expect(arpeggio.every((index) => index >= 0)).toBe(true);
    expect([...arpeggio].sort((a, b) => a - b)).toEqual(arpeggio);
    ctx.oscs.length = 0;
    for (const name of ["click", "select", "tap", "found", "hint", "next"] as const) {
      const before = ctx.oscs.length;
      audio[name]();
      expect(ctx.oscs.length).toBeGreaterThan(before);
    }
    expect(ctx.oscs.some((osc) => osc.type === "sawtooth")).toBe(false);
  });

  it("ferme proprement le contexte et reste silencieux en cas de repli", async () => {
    const { audio, contexts } = harness();
    audio.unlock();
    const ctx = contexts[0];
    audio.dispose();
    audio.dispose();
    expect(ctx.calls.filter((call) => call === "close")).toHaveLength(1);
    expect(ctx.state).toBe("closed");
    const oscCount = ctx.oscs.length;
    audio.click();
    expect(ctx.oscs).toHaveLength(oscCount);

    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const silent = new MotsAudio({
      createContext: () => null,
      loadArrayBuffer: vi.fn(async () => new ArrayBuffer(4)),
    });
    expect(() => {
      silent.unlock();
      silent.setAmbience("campagne");
      silent.click();
      silent.found();
      silent.handleVisibility(true);
      silent.handleVisibility(false);
      silent.dispose();
    }).not.toThrow();
    await flush();
    expect(errorSpy).not.toHaveBeenCalled();

    const failing = new MotsAudio({
      createContext: () => new FakeContext(new Map()),
      loadArrayBuffer: vi.fn(async () => {
        throw new Error("reseau");
      }),
    });
    failing.unlock();
    failing.setAmbience("campagne");
    await flush();
    failing.click();
    failing.dispose();
    expect(errorSpy).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });
});
