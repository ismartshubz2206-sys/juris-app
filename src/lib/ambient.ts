/**
 * Gentle ambient sound for JURIS (optional, OFF by default).
 *
 * A soft, slowly-breathing synth pad generated with the Web Audio API —
 * no audio files needed. Visible controls live on the welcome note screen
 * and in Settings. The preference is persisted locally.
 */

import { STORAGE_KEYS } from "@/lib/constants";

class AmbientEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private oscs: OscillatorNode[] = [];
  private lfos: OscillatorNode[] = null as unknown as OscillatorNode[];
  private playing = false;

  isPlaying(): boolean {
    return this.playing;
  }

  preferenceEnabled(): boolean {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(STORAGE_KEYS.ambientSound) === "1";
  }

  setPreference(on: boolean) {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(STORAGE_KEYS.ambientSound, on ? "1" : "0");
  }

  async start(): Promise<boolean> {
    if (this.playing) return true;
    try {
      const Ctx =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return false;

      if (!this.ctx) this.ctx = new Ctx();
      if (this.ctx.state === "suspended") await this.ctx.resume();

      const ctx = this.ctx;
      const master = ctx.createGain();
      master.gain.value = 0;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 700;
      filter.Q.value = 0.4;

      filter.connect(master);
      master.connect(ctx.destination);
      this.master = master;

      // A soft A-minor-ish pad: A2, E3, C4, with slight detune for warmth.
      const freqs = [110, 164.81, 261.63];
      this.oscs = [];
      this.lfos = [] as unknown as OscillatorNode[];

      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.value = f;
        osc.detune.value = i === 1 ? 4 : -3;

        const oscGain = ctx.createGain();
        oscGain.gain.value = 0.16 / (i + 1);

        // Very slow individual swells so the pad breathes organically.
        const lfo = ctx.createOscillator();
        lfo.type = "sine";
        lfo.frequency.value = 0.05 + i * 0.023;
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = 0.06 / (i + 1);
        lfo.connect(lfoGain);
        lfoGain.connect(oscGain.gain);

        osc.connect(oscGain);
        oscGain.connect(filter);
        osc.start();
        lfo.start();

        this.oscs.push(osc);
        this.lfos.push(lfo);
      });

      // Fade in gently.
      master.gain.setValueAtTime(0, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0.055, ctx.currentTime + 3.5);

      this.playing = true;
      return true;
    } catch {
      this.playing = false;
      return false;
    }
  }

  stop() {
    if (!this.ctx || !this.master || !this.playing) return;
    const ctx = this.ctx;
    const master = this.master;
    try {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.6);
    } catch {
      /* ignore */
    }
    const oscs = this.oscs;
    const lfos = this.lfos;
    window.setTimeout(() => {
      try {
        oscs.forEach((o) => o.stop());
        lfos.forEach((l) => l.stop());
      } catch {
        /* ignore */
      }
    }, 1800);
    this.oscs = [];
    this.lfos = [] as unknown as OscillatorNode[];
    this.playing = false;
  }

  /** Apply the stored preference (call once on mount, before any user gesture). */
  applyPreference() {
    if (this.preferenceEnabled()) {
      void this.start();
    } else {
      this.stop();
    }
  }
}

export const ambient = new AmbientEngine();
