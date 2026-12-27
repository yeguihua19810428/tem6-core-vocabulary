// Procedural Web Audio API SFX & cheerful fantasy BGM loop (100% local, zero external files)

class GameAudioEngine {
  private ctx: AudioContext | null = null;
  private bgmEnabled = true;
  private sfxEnabled = true;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private isTownMode = true;

  public setPrefs(bgm: boolean, sfx: boolean) {
    this.bgmEnabled = bgm;
    this.sfxEnabled = sfx;
    if (!bgm) {
      this.stopBgm();
    } else if (this.ctx) {
      this.startBgm(this.isTownMode);
    }
  }

  public unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.bgmEnabled && this.bgmTimer === null) {
      this.startBgm(this.isTownMode);
    }
  }

  public setTownMode(isTown: boolean) {
    if (this.isTownMode === isTown && this.bgmTimer !== null) return;
    this.isTownMode = isTown;
    if (this.bgmEnabled && this.ctx) {
      this.stopBgm();
      this.startBgm(isTown);
    }
  }

  public startBgm(isTown: boolean) {
    this.isTownMode = isTown;
    if (!this.bgmEnabled || typeof window === 'undefined') return;
    if (this.bgmTimer !== null) return;

    // Bright pentatonic Maple-style meadow / town arpeggio
    const townMelody = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 783.99, 659.25, 523.25, 587.33, 659.25, 493.88, 587.33, 659.25, 0];
    const townBass = [261.63, 261.63, 293.66, 293.66, 220.0, 220.0, 196.0, 196.0];
    const fieldMelody = [659.25, 783.99, 987.77, 783.99, 880.0, 783.99, 659.25, 587.33, 523.25, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 659.25];
    const fieldBass = [164.81, 164.81, 196.0, 196.0, 220.0, 220.0, 146.83, 196.0];

    const intervalMs = isTown ? 260 : 210;
    this.bgmTimer = window.setInterval(() => {
      if (!this.bgmEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const mel = isTown ? townMelody : fieldMelody;
      const bass = isTown ? townBass : fieldBass;
      const note = mel[this.bgmStep % mel.length];
      const bNote = bass[Math.floor(this.bgmStep / 2) % bass.length];
      const now = this.ctx.currentTime;
      if (note > 0) {
        this.tone(note, 'triangle', now, 0.14, isTown ? 0.028 : 0.032);
      }
      if (this.bgmStep % 2 === 0 && bNote > 0) {
        this.tone(bNote, 'sine', now, 0.24, 0.034);
      }
      this.bgmStep = (this.bgmStep + 1) % 64;
    }, intervalMs);
  }

  public stopBgm() {
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private tone(
    freq: number,
    type: OscillatorType,
    startTime: number,
    duration: number,
    volume: number,
    freqEnd?: number
  ) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startTime + duration);
    }
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private sfx(fn: (now: number) => void) {
    if (!this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    fn(this.ctx.currentTime);
  }

  public playJump() {
    this.sfx((now) => this.tone(240, 'triangle', now, 0.13, 0.08, 520));
  }

  public playDoubleJump() {
    this.sfx((now) => {
      this.tone(360, 'sine', now, 0.11, 0.075, 760);
      this.tone(520, 'triangle', now + 0.04, 0.12, 0.055, 920);
    });
  }

  public playSlash() {
    this.sfx((now) => {
      this.tone(320, 'sawtooth', now, 0.08, 0.055, 110);
      this.tone(580, 'triangle', now, 0.06, 0.035, 220);
    });
  }

  public playMagic() {
    this.sfx((now) => {
      this.tone(660, 'sine', now, 0.14, 0.06, 980);
      this.tone(990, 'triangle', now + 0.04, 0.14, 0.04, 520);
    });
  }

  public playArrow() {
    this.sfx((now) => this.tone(720, 'triangle', now, 0.075, 0.055, 260));
  }

  public playStar() {
    this.sfx((now) => this.tone(880, 'square', now, 0.06, 0.028, 420));
  }

  public playHit() {
    this.sfx((now) => {
      this.tone(180, 'square', now, 0.065, 0.045, 90);
      this.tone(280, 'triangle', now, 0.05, 0.035, 120);
    });
  }

  public playCrit() {
    this.sfx((now) => {
      this.tone(520, 'sawtooth', now, 0.08, 0.06, 980);
      this.tone(780, 'triangle', now + 0.03, 0.12, 0.06, 1170);
    });
  }

  public playHurt() {
    this.sfx((now) => this.tone(190, 'sawtooth', now, 0.14, 0.07, 75));
  }

  public playCoin() {
    this.sfx((now) => {
      this.tone(988, 'sine', now, 0.07, 0.055);
      this.tone(1319, 'sine', now + 0.055, 0.12, 0.05);
    });
  }

  public playPotion() {
    this.sfx((now) => {
      this.tone(440, 'sine', now, 0.09, 0.055, 660);
      this.tone(660, 'sine', now + 0.07, 0.14, 0.055, 880);
    });
  }

  public playResonanceBurst() {
    this.sfx((now) => {
      this.tone(523.25, 'triangle', now, 0.12, 0.08);
      this.tone(659.25, 'triangle', now + 0.06, 0.14, 0.08);
      this.tone(783.99, 'triangle', now + 0.12, 0.18, 0.08);
      this.tone(1046.5, 'sine', now + 0.18, 0.28, 0.085);
    });
  }

  public playShieldBreak() {
    this.sfx((now) => {
      this.tone(920, 'sawtooth', now, 0.12, 0.075, 180);
      this.tone(659.25, 'triangle', now + 0.08, 0.18, 0.075, 1319);
      this.tone(1046.5, 'sine', now + 0.18, 0.34, 0.08);
    });
  }

  public playLevelUp() {
    this.sfx((now) => {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
        this.tone(f, 'triangle', now + idx * 0.08, 0.26, 0.075);
      });
    });
  }

  public playJobAdvance() {
    this.sfx((now) => {
      [392.0, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
        this.tone(f, 'triangle', now + idx * 0.09, 0.32, 0.08);
      });
    });
  }

  public playPortal() {
    this.sfx((now) => {
      this.tone(360, 'sine', now, 0.18, 0.065, 960);
      this.tone(540, 'triangle', now + 0.06, 0.22, 0.05, 1280);
    });
  }

  public playError() {
    this.sfx((now) => {
      this.tone(240, 'sawtooth', now, 0.11, 0.045, 175);
      this.tone(185, 'sawtooth', now + 0.08, 0.13, 0.045, 140);
    });
  }

  public playVictory() {
    this.sfx((now) => {
      [523.25, 659.25, 783.99, 659.25, 1046.5].forEach((f, idx) => {
        this.tone(f, 'triangle', now + idx * 0.11, idx === 4 ? 0.45 : 0.16, 0.075);
      });
    });
  }

  public playClick() {
    this.sfx((now) => this.tone(620, 'sine', now, 0.05, 0.04, 780));
  }

  public speakWord(word: string, rate = 0.92) {
    speakWord(word, rate);
  }

  public destroy() {
    this.stopBgm();
  }
}

export const rpgAudio = new GameAudioEngine();

export function speakWord(word: string, rate = 0.92) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(word);
    utter.lang = 'en-US';
    utter.rate = rate;
    utter.pitch = 1.0;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech errors in headless environments
  }
}
