// Procedural Web Audio API SFX & cheerful fantasy BGM loop (100% local, zero external files)

interface BiomeMusicTheme {
  tempoMs: number;
  melody: number[];
  bass: number[];
  pad: number[];
  leadWave: OscillatorType;
  leadVol: number;
  bassVol: number;
  padVol: number;
}

const BIOME_BGM_THEMES: Record<string, BiomeMusicTheme> = {
  // 星语村: warm C-major pentatonic music-box town theme
  town: {
    tempoMs: 265,
    melody: [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 783.99, 659.25, 523.25, 587.33, 659.25, 493.88, 587.33, 659.25, 0],
    bass: [261.63, 261.63, 293.66, 293.66, 220.0, 220.0, 196.0, 196.0],
    pad: [329.63, 349.23, 261.63, 293.66],
    leadWave: 'triangle',
    leadVol: 0.028,
    bassVol: 0.032,
    padVol: 0.011,
  },
  // C1 星象研习院: bright G-major academic arpeggio
  c1: {
    tempoMs: 225,
    melody: [392.0, 493.88, 587.33, 739.99, 659.25, 587.33, 493.88, 0, 440.0, 587.33, 659.25, 783.99, 659.25, 587.33, 493.88, 587.33],
    bass: [196.0, 196.0, 164.81, 164.81, 146.83, 146.83, 196.0, 220.0],
    pad: [293.66, 246.94, 220.0, 293.66],
    leadWave: 'triangle',
    leadVol: 0.03,
    bassVol: 0.03,
    padVol: 0.01,
  },
  // C2 银币议事庭: stately golden D-major courtly motif
  c2: {
    tempoMs: 240,
    melody: [587.33, 0, 440.0, 587.33, 739.99, 659.25, 587.33, 493.88, 554.37, 0, 440.0, 659.25, 739.99, 587.33, 493.88, 440.0],
    bass: [146.83, 220.0, 196.0, 220.0, 164.81, 220.0, 146.83, 196.0],
    pad: [293.66, 246.94, 277.18, 293.66],
    leadWave: 'triangle',
    leadVol: 0.029,
    bassVol: 0.032,
    padVol: 0.011,
  },
  // C3 格物炼金塔: curious E-Dorian clockwork sparkle
  c3: {
    tempoMs: 195,
    melody: [659.25, 587.33, 493.88, 659.25, 739.99, 659.25, 554.37, 493.88, 659.25, 783.99, 739.99, 659.25, 587.33, 554.37, 493.88, 0],
    bass: [164.81, 164.81, 146.83, 146.83, 138.59, 138.59, 146.83, 164.81],
    pad: [246.94, 293.66, 277.18, 246.94],
    leadWave: 'sine',
    leadVol: 0.034,
    bassVol: 0.028,
    padVol: 0.01,
  },
  // C4 翠林航海港: breezy F-Lydian coastal jig
  c4: {
    tempoMs: 205,
    melody: [523.25, 659.25, 783.99, 987.77, 880.0, 783.99, 659.25, 587.33, 698.46, 783.99, 880.0, 783.99, 659.25, 587.33, 523.25, 0],
    bass: [174.61, 261.63, 196.0, 293.66, 220.0, 261.63, 196.0, 174.61],
    pad: [261.63, 293.66, 329.63, 261.63],
    leadWave: 'triangle',
    leadVol: 0.031,
    bassVol: 0.03,
    padVol: 0.011,
  },
  // C5 典籍博雅馆: serene A-minor waltz-like library chime
  c5: {
    tempoMs: 280,
    melody: [440.0, 523.25, 659.25, 587.33, 523.25, 493.88, 440.0, 0, 392.0, 493.88, 587.33, 659.25, 523.25, 493.88, 392.0, 440.0],
    bass: [220.0, 220.0, 174.61, 174.61, 196.0, 196.0, 164.81, 220.0],
    pad: [261.63, 220.0, 246.94, 261.63],
    leadWave: 'sine',
    leadVol: 0.03,
    bassVol: 0.028,
    padVol: 0.012,
  },
  // C6 镜湖心智坊: dreamy F#-minor floating glass bells
  c6: {
    tempoMs: 270,
    melody: [739.99, 0, 659.25, 554.37, 493.88, 554.37, 659.25, 0, 739.99, 880.0, 739.99, 659.25, 587.33, 554.37, 493.88, 0],
    bass: [185.0, 185.0, 146.83, 146.83, 164.81, 164.81, 123.47, 185.0],
    pad: [277.18, 220.0, 246.94, 277.18],
    leadWave: 'sine',
    leadVol: 0.032,
    bassVol: 0.028,
    padVol: 0.013,
  },
  // C7 穹顶环球集: dramatic E-harmonic-minor bazaar pulse
  c7: {
    tempoMs: 185,
    melody: [659.25, 622.25, 493.88, 659.25, 783.99, 739.99, 659.25, 622.25, 493.88, 523.25, 622.25, 659.25, 783.99, 622.25, 493.88, 0],
    bass: [164.81, 164.81, 196.0, 196.0, 207.65, 207.65, 185.0, 164.81],
    pad: [246.94, 311.13, 261.63, 246.94],
    leadWave: 'triangle',
    leadVol: 0.031,
    bassVol: 0.033,
    padVol: 0.011,
  },
  // 星穹秘境: sparkling bright bonus room fanfare
  bonus: {
    tempoMs: 165,
    melody: [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 880.0, 1046.5, 987.77, 783.99, 659.25, 783.99, 1046.5, 1174.66, 1046.5, 0],
    bass: [261.63, 329.63, 220.0, 261.63, 196.0, 246.94, 261.63, 196.0],
    pad: [329.63, 392.0, 349.23, 329.63],
    leadWave: 'triangle',
    leadVol: 0.032,
    bassVol: 0.03,
    padVol: 0.01,
  },
  // 云端跳跳乐: bouncy rapid teal-sky chiptune
  jump: {
    tempoMs: 175,
    melody: [587.33, 739.99, 880.0, 739.99, 659.25, 880.0, 987.77, 880.0, 739.99, 659.25, 587.33, 659.25, 739.99, 880.0, 987.77, 0],
    bass: [293.66, 220.0, 246.94, 196.0, 220.0, 164.81, 196.0, 293.66],
    pad: [293.66, 329.63, 369.99, 293.66],
    leadWave: 'triangle',
    leadVol: 0.03,
    bassVol: 0.028,
    padVol: 0.009,
  },
  // 无尽星象塔: driving C-minor heroic tower climb
  tower: {
    tempoMs: 180,
    melody: [523.25, 622.25, 783.99, 622.25, 587.33, 783.99, 932.33, 783.99, 698.46, 622.25, 587.33, 523.25, 493.88, 587.33, 622.25, 783.99],
    bass: [130.81, 130.81, 155.56, 155.56, 174.61, 174.61, 196.0, 196.0],
    pad: [261.63, 311.13, 293.66, 246.94],
    leadWave: 'triangle',
    leadVol: 0.032,
    bassVol: 0.035,
    padVol: 0.011,
  },
};

class GameAudioEngine {
  private ctx: AudioContext | null = null;
  private bgmEnabled = true;
  private sfxEnabled = true;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private currentBiome = 'town';
  private intensity = 0;
  private sfxLastAt: Record<string, number> = {};

  public setIntensity(level: number) {
    this.intensity = Math.max(0, Math.min(2, Math.floor(level)));
  }

  public setPrefs(bgm: boolean, sfx: boolean) {
    this.bgmEnabled = bgm;
    this.sfxEnabled = sfx;
    if (!bgm) {
      this.stopBgm();
    } else if (this.ctx) {
      this.startBiomeBgm(this.currentBiome);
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
      this.startBiomeBgm(this.currentBiome);
    }
  }

  public setBiomeBgm(biomeId: string) {
    const target = BIOME_BGM_THEMES[biomeId] ? biomeId : 'c1';
    if (this.currentBiome === target && this.bgmTimer !== null) return;
    this.currentBiome = target;
    if (this.bgmEnabled && this.ctx) {
      this.stopBgm();
      this.startBiomeBgm(target);
    }
  }

  public setTownMode(isTown: boolean) {
    this.setBiomeBgm(isTown ? 'town' : this.currentBiome === 'town' ? 'c1' : this.currentBiome);
  }

  public startBgm(isTown: boolean) {
    this.setBiomeBgm(isTown ? 'town' : this.currentBiome === 'town' ? 'c1' : this.currentBiome);
  }

  public startBiomeBgm(biomeId: string) {
    const key = BIOME_BGM_THEMES[biomeId] ? biomeId : 'town';
    this.currentBiome = key;
    if (!this.bgmEnabled || typeof window === 'undefined') return;
    if (this.bgmTimer !== null) return;

    const theme = BIOME_BGM_THEMES[key];
    this.bgmTimer = window.setInterval(() => {
      if (!this.bgmEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const note = theme.melody[this.bgmStep % theme.melody.length];
      const bNote = theme.bass[Math.floor(this.bgmStep / 2) % theme.bass.length];
      const pNote = theme.pad[Math.floor(this.bgmStep / 4) % theme.pad.length];
      const now = this.ctx.currentTime;
      if (note > 0) {
        this.tone(note, theme.leadWave, now, theme.tempoMs * 0.00072, theme.leadVol);
      }
      if (this.bgmStep % 2 === 0 && bNote > 0) {
        this.tone(bNote, 'sine', now, theme.tempoMs * 0.00125, theme.bassVol);
      }
      if (this.bgmStep % 4 === 0 && pNote > 0) {
        this.tone(pNote, 'sine', now, theme.tempoMs * 0.0034, theme.padVol);
      }
      // Dynamic combo/Fever percussion intensity layer
      if (this.intensity >= 1 && this.bgmStep % 2 === 0) {
        const isDownbeat = this.bgmStep % 4 === 0;
        this.tone(isDownbeat ? 118 : 96, 'sine', now, 0.085, isDownbeat ? 0.055 : 0.036, 40);
      }
      if (this.intensity >= 2 && this.bgmStep % 2 === 1) {
        this.tone(1320, 'triangle', now, 0.03, 0.018, 420);
      }
      this.bgmStep = (this.bgmStep + 1) % 64;
    }, theme.tempoMs);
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

  private sfx(fn: (now: number) => void, tag?: string, minGapMs = 0) {
    if (!this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    if (tag && minGapMs > 0) {
      const nowMs = performance.now();
      if (nowMs - (this.sfxLastAt[tag] ?? 0) < minGapMs) return;
      this.sfxLastAt[tag] = nowMs;
    }
    fn(this.ctx.currentTime);
  }

  private jitter(freq: number, spread = 0.08): number {
    return freq * (1 + (Math.random() - 0.5) * 2 * spread);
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
      const p = this.jitter(320, 0.08);
      this.tone(p, 'sawtooth', now, 0.075, 0.048, 110);
      this.tone(p * 1.8, 'triangle', now, 0.055, 0.03, 220);
    }, 'slash', 85);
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

  public playHit(combo = 0) {
    const pitchBoost = Math.min(1.45, 1 + Math.floor(combo / 3) * 0.045);
    this.sfx((now) => {
      this.tone(185 * pitchBoost, 'square', now, 0.065, 0.042, 88 * pitchBoost);
      this.tone(300 * pitchBoost, 'triangle', now, 0.055, 0.038, 130 * pitchBoost);
    });
  }

  public playCrit(combo = 0) {
    const pitchBoost = Math.min(1.4, 1 + Math.floor(combo / 4) * 0.04);
    this.sfx((now) => {
      this.tone(110, 'sine', now, 0.09, 0.08, 52);
      this.tone(540 * pitchBoost, 'sawtooth', now, 0.085, 0.06, 1020 * pitchBoost);
      this.tone(820 * pitchBoost, 'triangle', now + 0.025, 0.13, 0.062, 1280 * pitchBoost);
    });
  }

  public playLanding() {
    this.sfx((now) => {
      this.tone(135, 'triangle', now, 0.075, 0.045, 58);
    });
  }

  public playBossPhase() {
    this.sfx((now) => {
      this.tone(146.83, 'sawtooth', now, 0.34, 0.065, 98);
      this.tone(220.0, 'triangle', now + 0.04, 0.36, 0.06, 164.81);
      this.tone(311.13, 'sawtooth', now + 0.08, 0.3, 0.04, 246.94);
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
      this.tone(120, 'sine', now, 0.28, 0.1, 42);
      this.tone(980, 'sawtooth', now, 0.13, 0.075, 180);
      this.tone(659.25, 'triangle', now + 0.06, 0.2, 0.08, 1319);
      this.tone(1046.5, 'sine', now + 0.15, 0.38, 0.09);
      this.tone(1567.98, 'triangle', now + 0.22, 0.32, 0.055);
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

  public playSniperShot(isCrit = false) {
    this.sfx((now) => {
      const hi = this.jitter(isCrit ? 1180 : 920, 0.07);
      this.tone(hi, 'sawtooth', now, 0.06, isCrit ? 0.055 : 0.04, 165);
      this.tone(isCrit ? 480 : 320, 'triangle', now + 0.01, 0.075, 0.035, 90);
    }, isCrit ? 'sniper_crit' : 'sniper', isCrit ? 40 : 95);
  }

  public playArcanistPulse() {
    this.sfx((now) => {
      const low = this.jitter(240, 0.06);
      this.tone(low, 'sawtooth', now, 0.14, 0.042, 86);
      this.tone(low * 2.15, 'sine', now, 0.12, 0.038, 260);
    }, 'arcanist', 120);
  }

  public playCryoChime() {
    this.sfx((now) => {
      const c = this.jitter(1320, 0.07);
      this.tone(c, 'sine', now, 0.085, 0.032, 988);
      this.tone(c * 1.33, 'triangle', now + 0.025, 0.095, 0.022, 1244);
    }, 'cryo', 120);
  }

  public playDeployOp() {
    this.sfx((now) => {
      this.tone(280, 'triangle', now, 0.09, 0.06, 520);
      this.tone(560, 'sine', now + 0.045, 0.12, 0.05, 840);
    });
  }

  public playOverclockActivate() {
    this.sfx((now) => {
      this.tone(261.63, 'sawtooth', now, 0.22, 0.055, 523.25);
      this.tone(523.25, 'triangle', now + 0.08, 0.26, 0.065, 1046.5);
      this.tone(1567.98, 'sine', now + 0.16, 0.28, 0.05);
    });
  }

  public speakWord(word: string, rate = 0.92) {
    speakWord(word, rate);
  }

  public destroy() {
    this.stopBgm();
  }
}

export const rpgAudio = new GameAudioEngine();

let cachedTtsMissingWarned = false;

export function hasEnglishTtsVoice(): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    const voices = window.speechSynthesis.getVoices();
    // If voices list hasn't populated yet (async on Chromium), assume available until checked
    if (!voices || voices.length === 0) return true;
    return voices.some((v) => v.lang?.toLowerCase().startsWith('en'));
  } catch {
    return false;
  }
}

export function shouldWarnMissingTts(): boolean {
  if (cachedTtsMissingWarned) return false;
  if (!hasEnglishTtsVoice()) {
    cachedTtsMissingWarned = true;
    return true;
  }
  return false;
}

export function speakWord(word: string, rate = 0.92): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(word);
    utter.lang = 'en-US';
    utter.rate = rate;
    utter.pitch = 1.0;
    const voices = window.speechSynthesis.getVoices?.() ?? [];
    const enVoice =
      voices.find((v) => v.lang?.toLowerCase() === 'en-us') ||
      voices.find((v) => v.lang?.toLowerCase().startsWith('en'));
    if (enVoice) utter.voice = enVoice;
    window.speechSynthesis.speak(utter);
    return voices.length === 0 || Boolean(enVoice);
  } catch {
    return false;
  }
}
