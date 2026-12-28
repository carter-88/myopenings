// Synthesized offline Web Audio API sound effects (no external files needed)

class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainVal = 0.12,
    delay = 0
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  move() {
    this.playTone(210, 0.06, 'triangle', 0.14);
    this.playTone(130, 0.05, 'sine', 0.1, 0.01);
  }

  capture() {
    this.playTone(160, 0.09, 'sawtooth', 0.1);
    this.playTone(95, 0.08, 'triangle', 0.14, 0.015);
  }

  wrong() {
    this.playTone(170, 0.12, 'sawtooth', 0.08);
    this.playTone(130, 0.16, 'sawtooth', 0.08, 0.08);
  }

  complete() {
    this.playTone(523.25, 0.14, 'sine', 0.1, 0); // C5
    this.playTone(659.25, 0.14, 'sine', 0.1, 0.09); // E5
    this.playTone(783.99, 0.24, 'sine', 0.12, 0.18); // G5
  }
}

export const sound = new SoundEngine();
