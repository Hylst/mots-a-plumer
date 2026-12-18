/** Petits sons de plumes et de lettres, synthetises en Web Audio. */
export class MotsAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  enabled = true;

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(enabled ? 0.45 : 0, this.ctx.currentTime, 0.03);
  }

  private ensure(): AudioContext | null {
    if (!this.enabled) return null;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.45;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return this.ctx;
    } catch {
      return null;
    }
  }

  private tone(freq: number, duration: number, type: OscillatorType = "sine", gain = 0.1, delay = 0) {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(gain, start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(g);
    g.connect(this.master);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  click() {
    this.tone(392, 0.06, "triangle", 0.06);
  }

  select() {
    this.tone(440, 0.045, "sine", 0.035);
  }

  found() {
    this.tone(523, 0.12, "triangle", 0.1);
    this.tone(784, 0.16, "triangle", 0.09, 0.08);
  }

  miss() {
    this.tone(196, 0.13, "sawtooth", 0.04);
  }

  hint() {
    this.tone(659, 0.1, "sine", 0.07);
  }

  complete() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.2, "triangle", 0.1, i * 0.11));
  }

  next() {
    this.tone(587, 0.09, "triangle", 0.07);
    this.tone(784, 0.12, "triangle", 0.06, 0.07);
  }

  dispose() {
    try {
      void this.ctx?.close();
    } catch {
      /* deja ferme */
    }
    this.ctx = null;
    this.master = null;
  }
}
