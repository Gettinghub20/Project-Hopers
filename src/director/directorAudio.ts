import type { DirectorSoundCueType } from './types';

class DirectorAudioBank {
  private ctx: AudioContext | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public playCue(type: DirectorSoundCueType, muted = false, masterVol = 0.78): void {
    if (muted || masterVol <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    const vol = Math.min(0.85, masterVol * 0.75);
    gain.connect(ctx.destination);

    try {
      if (type === 'radio_squelch') {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1480, now);
        osc.frequency.exponentialRampToValueAtTime(920, now + 0.065);
        gain.gain.setValueAtTime(0.11 * vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.connect(gain);
        osc.start(now);
        osc.stop(now + 0.085);
      } else if (type === 'thunder') {
        const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.4), ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.55));
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(220, now);
        lp.frequency.exponentialRampToValueAtTime(55, now + 1.3);
        gain.gain.setValueAtTime(0.65 * vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);
        src.connect(lp);
        lp.connect(gain);
        src.start(now);
      } else {
        const heavy = type === 'deck_impact';
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(heavy ? 115 : 150, now);
        osc.frequency.exponentialRampToValueAtTime(heavy ? 34 : 48, now + 0.22);
        gain.gain.setValueAtTime((heavy ? 0.5 : 0.32) * vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
        osc.connect(gain);
        osc.start(now);
        osc.stop(now + 0.28);
      }
    } catch {
      // Ignore audio errors
    }
  }
}

export const directorAudioBank = new DirectorAudioBank();
