class AudioEngine {
  private ctx: AudioContext | null = null;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmEnabled = false;
  private sfxEnabled = true;
  private unlockBound = false;

  private bindGestureUnlock() {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;
    const unlock = () => {
      if (this.bgmEnabled) {
        this.ensureContext();
      }
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      this.unlockBound = false;
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setPrefs(bgm: boolean, sfx: boolean) {
    this.sfxEnabled = sfx;
    if (bgm !== this.bgmEnabled) {
      this.bgmEnabled = bgm;
      if (bgm) {
        this.bindGestureUnlock();
        this.startBgm();
      } else {
        this.stopBgm();
      }
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  public playCorrect() {
    if (!this.sfxEnabled) return;
    this.playTone(523.25, 0.14, 'triangle', 0.11, 0);
    this.playTone(659.25, 0.16, 'triangle', 0.11, 0.08);
    this.playTone(783.99, 0.24, 'sine', 0.1, 0.16);
  }

  public playWrong() {
    if (!this.sfxEnabled) return;
    this.playTone(260, 0.18, 'sawtooth', 0.05, 0);
    this.playTone(210, 0.25, 'sawtooth', 0.04, 0.11);
  }

  public playCoin() {
    if (!this.sfxEnabled) return;
    this.playTone(987.77, 0.09, 'sine', 0.08, 0);
    this.playTone(1318.5, 0.18, 'sine', 0.07, 0.06);
  }

  public playShieldBreak() {
    if (!this.sfxEnabled) return;
    this.playTone(660, 0.1, 'triangle', 0.1, 0);
    this.playTone(880, 0.14, 'triangle', 0.1, 0.06);
    this.playTone(1174.66, 0.28, 'sine', 0.1, 0.12);
  }

  public playClick() {
    if (!this.sfxEnabled) return;
    this.playTone(440, 0.06, 'sine', 0.05, 0);
  }

  public playVictory() {
    if (!this.sfxEnabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, i === 3 ? 0.45 : 0.16, 'triangle', 0.11, i * 0.1);
    });
  }

  private startBgm() {
    if (this.bgmTimer !== null) return;
    const melody = [
      392.0, 440.0, 523.25, 440.0,
      392.0, 329.63, 392.0, 0,
      523.25, 587.33, 659.25, 523.25,
      440.0, 392.0, 329.63, 0,
    ];
    this.bgmTimer = window.setInterval(() => {
      if (!this.bgmEnabled) return;
      const note = melody[this.bgmStep % melody.length];
      this.bgmStep += 1;
      if (note > 0) {
        this.playTone(note, 0.42, 'sine', 0.025, 0);
      }
    }, 460);
  }

  private stopBgm() {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const audioEngine = new AudioEngine();

export function speakEnglish(text: string, rate = 0.92) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'en-US';
    utter.rate = Math.max(0.65, Math.min(1.25, rate));
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => /en-US/i.test(v.lang) && /natural|google|samantha|aria/i.test(v.name)) ||
      voices.find((v) => /^en-US/i.test(v.lang)) ||
      voices.find((v) => /^en/i.test(v.lang));
    if (preferred) utter.voice = preferred;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore speech synthesis errors on restricted browsers
  }
}
