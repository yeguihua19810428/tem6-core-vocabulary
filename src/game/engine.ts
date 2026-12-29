import {
  BUILTIN_UNIT_SUMMARIES,
  getPetById,
  loadUnitById,
} from '../data';
import type { VocabItem } from '../types';
import { rpgAudio, shouldWarnMissingTts, speakWord as playWordTts } from './audio';
import {
  BIOMES,
  canAdvanceJob,
  computePlayerStats,
  EQUIPMENT_ITEMS,
  generateBonusRoomMap,
  generateJumpQuestMap,
  generateStageMap,
  generateTowerFloorMap,
  generateTownMap,
  getAvailableSkillPoints,
  getEquipmentById,
  getExpToNextLevel,
  getJobAdvanceRequirement,
  getNextStageId,
  getPassiveLevel,
  getSkillLevel,
  JOBS,
  POTION_MAP,
} from './data';
import {
  AmbientMote,
  PetVisualState,
  render3DOverlay,
  renderGameWorld,
} from './renderer';
import { Chibi3DRenderer } from './renderer3d';
import {
  ACHIEVEMENTS,
  BOSS_RELICS,
  createDailyState,
  getBossRelicById,
  getBossRelicForContinent,
  getDailyQuestById,
  getPetEvoCost,
  getPetEvoTitle,
  getPetSkill,
  getStarCoinCost,
  getStarSuccessRate,
  getTodayKey,
  MAX_PET_LEVEL,
  MAX_STAR_LEVEL,
  rollRandomAffix,
  SCROLL_SHOP_PRICE,
  STONE_SHOP_PRICE,
} from './systems';
import {
  loadSave,
  persistSave,
  recordMistake,
  recordWordResult,
  resetSave,
} from './storage';
import {
  getPlayerTitle,
  getTrailSkin,
  loadSprintBestScore,
} from './cosmetics';
import type {
  BossShieldState,
  ChestGambleState,
  ComputedStats,
  DailyQuestDef,
  DelayedBomb,
  EliteAffix,
  ExplosiveBarrel,
  FloatingText,
  GameSave,
  GameScreenState,
  HudSnapshot,
  InputState,
  JobId,
  LootDrop,
  MapDef,
  MonsterEntity,
  NpcEntity,
  Particle,
  PlayerState,
  PlayerTitleId,
  Portal,
  PotionId,
  Projectile,
  RogueliteBuffOption,
  RunBuffId,
  SlashEffect,
  StageSummary,
  StyleRank,
  TrailSkinId,
  TutorialHudState,
  TutorialStepId,
  WordChallenge,
} from './types';

function computeStyleRank(combo: number): { rank: StyleRank; tag: string } {
  if (combo >= 50) return { rank: 'SSS', tag: 'MYTHIC' };
  if (combo >= 35) return { rank: 'SS', tag: 'STELLAR' };
  if (combo >= 24) return { rank: 'S', tag: 'GODLIKE' };
  if (combo >= 16) return { rank: 'A', tag: 'BLAZING' };
  if (combo >= 10) return { rank: 'B', tag: 'SAVAGE' };
  if (combo >= 5) return { rank: 'C', tag: 'CRISP' };
  return { rank: 'D', tag: 'DASH' };
}

const RUN_BUFF_POOL: Array<{ id: RunBuffId; title: string; desc: string; accent: string; isMechanic?: boolean }> = [
  { id: 'atk', title: 'ATK +20%', desc: '本局全伤害提升 20%', accent: '#F87171' },
  { id: 'crit', title: 'CRIT +18%', desc: '本局暴击率提升 18%', accent: '#FBBF24' },
  { id: 'speed', title: 'HASTE +18%', desc: '本局移速与攻速 +18%', accent: '#34D399' },
  { id: 'lifesteal', title: 'LEECH +6', desc: '本局暴击回复 6 点生命', accent: '#FB7185' },
  { id: 'cdr', title: 'CHARGE +35%', desc: '本局星落觉醒充能加速', accent: '#38BDF8' },
  { id: 'fever', title: 'FEVER +40%', desc: '本局无双怒气积攒 +40%', accent: '#FB923C' },
  { id: 'heal', title: 'VITAL +40%', desc: '立刻回复 40% 生命与法力', accent: '#4ADE80' },
  { id: 'bossDmg', title: 'SLAYER +30%', desc: '对精英/首领伤害 +30%', accent: '#C084FC' },
  // V2.5 Mechanic-changing buildcraft cards (2+ active triggers SYNERGY!)
  { id: 'feather', title: 'HOMING FEATHER', desc: '普攻额外射出跟踪星羽', accent: '#5EEAD4', isMechanic: true },
  { id: 'bomb', title: 'DASH BOMB', desc: '闪避原地留延时爆弹', accent: '#FB923C', isMechanic: true },
  { id: 'chain', title: 'ARC LIGHTNING', desc: '暴击闪电链弹射 2 敌', accent: '#7DD3FC', isMechanic: true },
  { id: 'echo', title: 'MIRROR ECHO', desc: 'S级连击额外释放星波', accent: '#E879F9', isMechanic: true },
];

const MECHANIC_BUFF_IDS: RunBuffId[] = ['feather', 'bomb', 'chain', 'echo'];

const GRAVITY = 1520;
const MAX_FALL = 880;
const PLAYER_W = 42;
const PLAYER_H = 60;
const COYOTE_TIME = 0.12;
const JUMP_BUFFER = 0.13;
const FEVER_DURATION = 10.0;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function shortMeaning(raw: string): string {
  const cleaned = raw
    .replace(/\s+/g, ' ')
    .replace(/（[^）]*）/g, '')
    .replace(/\([^)]*\)/g, '')
    .trim();
  const firstClause = cleaned.split(/[；;，,]/)[0]?.trim() || cleaned;
  return firstClause.length > 14 ? `${firstClause.slice(0, 13)}…` : firstClause;
}

function pickDistractors(target: VocabItem, pool: VocabItem[], count = 2): string[] {
  const targetShort = shortMeaning(target.meaning);
  const candidates = pool.filter(
    (w) => w.id !== target.id && shortMeaning(w.meaning) !== targetShort,
  );
  const picked: string[] = [];
  const used = new Set<string>([targetShort]);
  // Shuffle deterministically-random
  const shuffled = [...candidates].sort(() => Math.random() - 0.5);
  for (const c of shuffled) {
    const s = shortMeaning(c.meaning);
    if (!s || used.has(s)) continue;
    used.add(s);
    picked.push(s);
    if (picked.length >= count) break;
  }
  const fallbacks = ['加速推进', '显著特征', '潜在影响', '维持平衡', '关键依据'];
  for (const f of fallbacks) {
    if (picked.length >= count) break;
    if (!used.has(f)) {
      used.add(f);
      picked.push(f);
    }
  }
  return picked;
}

export class MapleVocabEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudUpdate: (snap: HudSnapshot) => void;
  private onOpenNpc: (role: 'shop' | 'mentor' | 'codex') => void;
  private onOpenWorldMap: () => void;
  private renderer3d: Chibi3DRenderer | null = null;
  private threeContainer: HTMLElement | null = null;
  private renderMode: '3d' | '2d' = (() => {
    try {
      return localStorage.getItem('star-island-render-mode') === '2d' ? '2d' : '3d';
    } catch {
      return '3d';
    }
  })();

  private rafId: number | null = null;
  private lastTime = 0;
  private elapsed = 0;
  private viewW = 1280;
  private viewH = 720;
  private dpr = 1;

  private save: GameSave;
  private stats: ComputedStats;
  private screen: GameScreenState = 'TITLE_MENU';

  private map: MapDef;
  private stageWords: VocabItem[] = [];
  private globalFallbackWords: VocabItem[] = [];
  private wordCursor = 0;
  private wordsClearedInStage: Set<string> = new Set();
  private wordsMasteredObjs: VocabItem[] = [];
  private activeChallenge: WordChallenge | null = null;
  private challengeCooldown = 0;

  private player: PlayerState;
  private petVisual: PetVisualState;
  private petAttackTimer = 1.6;
  private monsters: MonsterEntity[] = [];
  private bossShield: BossShieldState = {
    active: false,
    wordChallenge: null,
    orbs: [],
    triggeredAt60: false,
    triggeredAt30: false,
    breakStunTimer: 0,
    attackTimer: 2.2,
    patternTimer: 3.4,
    phase: 1,
    summonCount: 0,
    enraged: false,
    telegraphs: [],
  };
  private projectiles: Projectile[] = [];
  private slashes: SlashEffect[] = [];
  private drops: LootDrop[] = [];
  private floatingTexts: FloatingText[] = [];
  private particles: Particle[] = [];
  private ambient: AmbientMote[] = [];

  private nextEntityId = 1;
  private camX = 0;
  private camY = 0;
  private shakeTime = 0;
  private shakePower = 0;
  private hitstopTimer = 0;
  private screenFlashAlpha = 0;
  private screenFlashColor = '#FEF08A';

  private kills = 0;
  private stageExpGained = 0;
  private stageCoinsGained = 0;
  private stageScrollsGained = 0;
  private stageStonesGained = 0;
  private stageRelicDropped: string | null = null;
  private stageResonanceHits = 0;
  private stageMaxCombo = 0;
  private stageLeveledUp = false;
  private stageElapsed = 0;
  private resonanceCharge = 0;
  private dodgeCounters = 0;
  private runBuffs: Partial<Record<RunBuffId, number>> = {};
  private buffChoice: RogueliteBuffOption[] | null = null;
  private nextBuffKillMilestone = 6;
  private gamble: ChestGambleState | null = null;
  private mapLoadSeq = 0;
  private delayedBombs: DelayedBomb[] = [];
  private zoomScale = 1;
  private bossIntroTimer = 0;
  private bossIntroData: { name: string; title: string; englishTag: string } | null = null;
  private ultBannerTimer = 0;
  private ultBannerData: { word: string; meaning: string; accent: string } | null = null;
  private towerRiskMode = false;
  private wordStreak = 0;
  private combo = 0;
  private comboTimer = 0;
  private spawnRespawnTimer = 0;
  private summary: StageSummary | null = null;
  private tutorialActive = false;
  private tutorialStep: TutorialStepId = 'done';
  private tutorialMoved = false;
  private tutorialJumped = false;
  private tutorialStartX = 0;
  private bonusPortalSpawned = false;
  private bonusRoomEntered = false;
  private bonusTimeLeft = 0;
  private savedParentState: {
    map: MapDef;
    stageWords: VocabItem[];
    wordCursor: number;
    kills: number;
    playerX: number;
    playerY: number;
    monsters: MonsterEntity[];
    activeChallenge: WordChallenge | null;
    stageExpGained: number;
    stageCoinsGained: number;
    stageResonanceHits: number;
    stageMaxCombo: number;
    stageLeveledUp: boolean;
  } | null = null;

  private toast: { id: number; word?: string; text: string; tone: 'gold' | 'green' | 'amber' | 'sky'; timer: number } | null = null;
  private toastSeq = 1;
  private saveVersion = 1;
  private hudEmitTimer = 0;
  private lastHudSavePersist = 0;
  private saveDirty = false;
  private titleAutoTimer = 0;

  private nearbyNpc: NpcEntity | null = null;
  private nearbyPortal: Portal | null = null;

  private input: InputState = {
    left: false,
    right: false,
    up: false,
    down: false,
    jump: false,
    attack: false,
    skillX: false,
    skillC: false,
    skillV: false,
    dash: false,
    petSkill: false,
  };
  private prevJump = false;
  private prevAttack = false;
  private prevSkillX = false;
  private prevSkillC = false;
  private prevSkillV = false;
  private prevDash = false;
  private prevPetSkill = false;

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundResize: () => void;
  private boundBlur: () => void;

  constructor(
    canvas: HTMLCanvasElement,
    callbacks: {
      onHudUpdate: (snap: HudSnapshot) => void;
      onOpenNpc: (role: 'shop' | 'mentor' | 'codex') => void;
      onOpenWorldMap: () => void;
    },
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Unable to initialize 2D canvas context');
    this.ctx = ctx;
    this.onHudUpdate = callbacks.onHudUpdate;
    this.onOpenNpc = callbacks.onOpenNpc;
    this.onOpenWorldMap = callbacks.onOpenWorldMap;

    this.save = loadSave();
    this.stats = computePlayerStats(this.save);
    rpgAudio.setPrefs(this.save.audio.bgm, this.save.audio.sfx);

    this.map = generateTownMap();
    this.player = this.createPlayerState(this.map.spawnX, this.map.spawnY);
    this.petVisual = this.createPetVisual();
    this.initAmbient();
    this.centerCameraImmediate();

    // Load a small pool of fallback CET-6 words for distractors
    void loadUnitById('c1-s1').then((unit) => {
      if (unit?.words) this.globalFallbackWords = unit.words;
    });

    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundResize = this.handleResize.bind(this);
    this.boundBlur = () => this.clearInputs();

    window.addEventListener('keydown', this.boundKeyDown, { passive: false });
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('resize', this.boundResize);
    window.addEventListener('blur', this.boundBlur);

    this.handleResize();
    this.emitHud();
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public getSaveSnapshot(): GameSave {
    return this.save;
  }

  public getStatsSnapshot(): ComputedStats {
    return this.stats;
  }

  public startNewOrContinue(job?: JobId, playerName?: string): void {
    rpgAudio.unlock();
    if (job) {
      this.save.job = job;
      const starter = EQUIPMENT_ITEMS.find((i) => i.slot === 'weapon' && i.tier === 1 && i.jobLock === job);
      if (starter) {
        if (!this.save.ownedGear.includes(starter.id)) {
          this.save.ownedGear.push(starter.id);
        }
        this.save.equipped.weapon = starter.id;
      }
    }
    if (playerName && playerName.trim()) {
      this.save.playerName = playerName.trim().slice(0, 12);
    }
    this.save.hasStarted = true;
    this.stats = computePlayerStats(this.save);
    this.save.hp = this.stats.maxHp;
    this.save.mp = this.stats.maxMp;
    this.persistNow();
    rpgAudio.playClick();

    // Launch live interactive tutorial for first-time players
    if (!this.save.tutorialDone) {
      this.tutorialActive = true;
      this.tutorialStep = 'move_jump';
      this.tutorialMoved = false;
      this.tutorialJumped = false;
    } else {
      this.tutorialActive = false;
      this.tutorialStep = 'done';
    }

    // Always launch into 星语村 on first entry or resume town/stage
    if (!this.save.lastMapId || this.save.lastMapId === 'town') {
      this.enterTown();
    } else {
      const ok = BUILTIN_UNIT_SUMMARIES.some((u) => u.id === this.save.lastMapId);
      if (ok) {
        void this.enterStage(this.save.lastMapId);
      } else {
        this.enterTown();
      }
    }
    if (this.tutorialActive) {
      this.tutorialStartX = this.player.x;
      this.emitHud();
    }
  }

  private getTutorialOrder(): Exclude<TutorialStepId, 'done'>[] {
    return ['move_jump', 'enter_stage', 'attack', 'dash', 'kill', 'word'];
  }

  private setTutorialStep(next: TutorialStepId): void {
    this.tutorialStep = next;
    if (next === 'move_jump') {
      this.tutorialMoved = false;
      this.tutorialJumped = false;
      this.tutorialStartX = this.player.x;
    }
    if (next === 'word') {
      this.triggerTutorialWordChallenge();
    }
    this.emitHud();
  }

  private triggerTutorialWordChallenge(): void {
    if (this.map.isTown || this.map.isJumpQuest || this.bossShield.active) return;
    this.resonanceCharge = 100;
    if (!this.activeChallenge) {
      const ch = this.createWordChallenge(false);
      if (ch) {
        this.activeChallenge = ch;
        rpgAudio.playClick();
        this.showToast('⚡ 星落觉醒已就绪！按 1/2/3 或点击词意引爆全屏！', 'sky');
      }
    }
  }

  private completeTutorial(): void {
    if (!this.tutorialActive && this.save.tutorialDone) return;
    this.tutorialActive = false;
    this.tutorialStep = 'done';
    this.save.tutorialDone = true;
    if (!this.save.tutorialRewardClaimed) {
      this.save.tutorialRewardClaimed = true;
      this.save.coins += 120;
      this.save.starScrolls += 1;
      rpgAudio.playLevelUp();
      this.spawnBurst(this.player.x, this.player.y - 40, '#FDE047', 26, 'star');
      this.spawnFloatText(this.player.x, this.player.y - 90, '毕业礼 +120金币 +1卷轴!', '#FEF08A', '#78350F', 20, true);
      this.showToast('🎉 新手引导完成！赠送 +120 金币、+1 星辉强化卷！', 'gold');
    } else {
      this.showToast('🎉 已完成新手操作引导！', 'green');
    }
    this.saveDirty = true;
    this.persistNow();
    this.emitHud();
  }

  public restartTutorial(): void {
    this.save.tutorialDone = false;
    this.tutorialActive = true;
    this.tutorialMoved = false;
    this.tutorialJumped = false;
    this.tutorialStartX = this.player.x;
    this.tutorialStep = 'move_jump';
    this.saveDirty = true;
    this.persistNow();
    this.showToast('已重新开启分步新手引导，跟着左上角提示操作即可！', 'sky');
    this.emitHud();
  }

  public skipTutorial(): void {
    this.tutorialActive = false;
    this.tutorialStep = 'done';
    this.save.tutorialDone = true;
    this.saveDirty = true;
    this.persistNow();
    this.showToast('已跳过引导，随时可点右上角「教学」查看速查卡', 'sky');
    this.emitHud();
  }

  public advanceTutorialStep(): void {
    if (!this.tutorialActive) return;
    const order = this.getTutorialOrder();
    const idx = order.indexOf(this.tutorialStep as Exclude<TutorialStepId, 'done'>);
    if (idx < 0 || idx >= order.length - 1) {
      this.completeTutorial();
      return;
    }
    let next = order[idx + 1];
    if (next === 'enter_stage' && !this.map.isTown && !this.map.isJumpQuest) {
      next = 'attack';
    }
    if (this.map.isTown && (next === 'attack' || next === 'dash' || next === 'kill' || next === 'word')) {
      this.showToast('先进入第 1 关就可以体验战斗啦！', 'amber');
      this.setTutorialStep('enter_stage');
      return;
    }
    this.setTutorialStep(next);
  }

  public quickEnterFirstStage(): void {
    const firstId = BUILTIN_UNIT_SUMMARIES[0]?.id ?? 'c1-s1';
    void this.enterStage(firstId);
  }

  private getTutorialHudState(): TutorialHudState | null {
    if (!this.tutorialActive || this.tutorialStep === 'done') return null;
    const order = this.getTutorialOrder();
    const idx = Math.max(0, order.indexOf(this.tutorialStep as Exclude<TutorialStepId, 'done'>));
    return {
      active: true,
      step: this.tutorialStep,
      index: idx + 1,
      total: order.length,
      moved: this.tutorialMoved,
      jumped: this.tutorialJumped,
    };
  }

  public enterTown(): void {
    this.mapLoadSeq += 1;
    rpgAudio.unlock();
    this.map = generateTownMap();
    this.save.lastMapId = 'town';
    this.stageWords = [];
    this.activeChallenge = null;
    this.buffChoice = null;
    this.gamble = null;
    this.runBuffs = {};
    this.resonanceCharge = 0;
    this.dodgeCounters = 0;
    this.stageElapsed = 0;
    this.monsters = [];
    this.projectiles = [];
    this.slashes = [];
    this.drops = [];
    this.floatingTexts = [];
    this.particles = [];
    this.delayedBombs = [];
    this.zoomScale = 1;
    this.bossIntroTimer = 0;
    this.bossIntroData = null;
    this.ultBannerTimer = 0;
    this.ultBannerData = null;
    this.resetBossShield();
    this.bonusPortalSpawned = false;
    this.bonusRoomEntered = false;
    this.bonusTimeLeft = 0;
    this.savedParentState = null;
    this.stats = computePlayerStats(this.save);
    this.save.hp = this.stats.maxHp;
    this.save.mp = this.stats.maxMp;
    this.player = this.createPlayerState(this.map.spawnX, this.map.spawnY);
    this.petVisual = this.createPetVisual();
    this.initAmbient();
    this.centerCameraImmediate();
    this.screen = 'PLAYING';
    this.summary = null;
    this.combo = 0;
    this.persistNow();
    rpgAudio.setBiomeBgm(this.map.biomeId);
    this.showToast('回到星语村，生命与法力已回满', 'green');
    this.emitHud();
  }

  public async enterStage(stageId: string, opts?: { isDailyRun?: boolean; dailyTodayKey?: string }): Promise<void> {
    const seq = ++this.mapLoadSeq;
    rpgAudio.unlock();
    const summary = BUILTIN_UNIT_SUMMARIES.find((u) => u.id === stageId);
    if (!summary) {
      this.enterTown();
      return;
    }
    const unit = await loadUnitById(stageId);
    if (seq !== this.mapLoadSeq) return;
    this.map = generateStageMap(summary);
    if (opts?.isDailyRun) {
      this.map.isDailyRun = true;
      this.map.name = `每日挑战 · ${this.map.name}`;
    }
    this.save.lastMapId = stageId;
    this.stageWords = unit?.words ? [...unit.words].sort(() => Math.random() - 0.5) : [...this.globalFallbackWords];
    this.wordCursor = 0;
    this.wordsClearedInStage = new Set();
    this.wordsMasteredObjs = [];
    this.activeChallenge = null;
    this.challengeCooldown = 1.6;
    this.resonanceCharge = opts?.isDailyRun ? 50 : summary.stageNumber % 10 === 0 ? 45 : 28;
    this.dodgeCounters = 0;
    this.stageElapsed = 0;
    this.runBuffs = {};
    this.buffChoice = null;
    this.gamble = null;
    this.nextBuffKillMilestone = 6;

    this.monsters = [];
    this.projectiles = [];
    this.slashes = [];
    this.drops = [];
    this.floatingTexts = [];
    this.particles = [];
    this.delayedBombs = [];
    this.zoomScale = 1;
    this.bossIntroTimer = 0;
    this.bossIntroData = null;
    this.ultBannerTimer = 0;
    this.ultBannerData = null;
    this.towerRiskMode = false;
    this.resetBossShield();
    this.bonusPortalSpawned = false;
    this.bonusRoomEntered = false;
    this.bonusTimeLeft = 0;
    this.savedParentState = null;

    this.kills = 0;
    this.stageExpGained = 0;
    this.stageCoinsGained = 0;
    this.stageScrollsGained = 0;
    this.stageStonesGained = 0;
    this.stageRelicDropped = null;
    this.stageResonanceHits = 0;
    this.stageMaxCombo = 0;
    this.stageLeveledUp = false;
    this.combo = 0;
    this.comboTimer = 0;
    this.summary = null;

    this.stats = computePlayerStats(this.save);
    this.save.hp = Math.min(this.stats.maxHp, Math.max(Math.round(this.stats.maxHp * 0.7), this.save.hp));
    this.save.mp = Math.min(this.stats.maxMp, Math.max(Math.round(this.stats.maxMp * 0.65), this.save.mp));

    this.spawnStageToys();
    this.player = this.createPlayerState(this.map.spawnX, this.map.spawnY);
    this.petVisual = this.createPetVisual();
    this.initAmbient();
    this.spawnInitialMonsters();
    this.centerCameraImmediate();

    this.screen = 'PLAYING';
    if (this.tutorialActive && (this.tutorialStep === 'move_jump' || this.tutorialStep === 'enter_stage')) {
      this.tutorialStep = 'attack';
    }
    this.persistNow();
    rpgAudio.setBiomeBgm(this.map.biomeId);
    rpgAudio.playPortal();
    this.showToast(
      opts?.isDailyRun
        ? `🔥 每日挑战（${opts.dailyTodayKey ?? getTodayKey()}）· 通关延续连胜并享双倍奖励！`
        : this.map.isBossStage
          ? `首领战：${this.map.name} · 跳跃挥斩符文球破盾！`
          : `${this.map.name} · ↑+J挑飞 · ↓+J下砸 · 闪避取消后摇`,
      opts?.isDailyRun ? 'gold' : this.map.isBossStage ? 'amber' : 'sky',
    );
    this.emitHud();
  }

  public enterJumpQuest(): void {
    this.mapLoadSeq += 1;
    rpgAudio.unlock();
    this.map = generateJumpQuestMap();
    this.stageWords = [];
    this.activeChallenge = null;
    this.buffChoice = null;
    this.gamble = null;
    this.runBuffs = {};
    this.resonanceCharge = 0;
    this.dodgeCounters = 0;
    this.stageElapsed = 0;
    this.monsters = [];
    this.projectiles = [];
    this.slashes = [];
    this.drops = [];
    this.floatingTexts = [];
    this.particles = [];
    this.delayedBombs = [];
    this.zoomScale = 1;
    this.bossIntroTimer = 0;
    this.bossIntroData = null;
    this.ultBannerTimer = 0;
    this.ultBannerData = null;
    this.resetBossShield();
    this.bonusPortalSpawned = false;
    this.bonusRoomEntered = false;
    this.bonusTimeLeft = 45;
    this.savedParentState = null;
    this.stageExpGained = 0;
    this.stageCoinsGained = 0;
    this.stageScrollsGained = 0;
    this.stageStonesGained = 0;
    this.stageRelicDropped = null;
    this.stats = computePlayerStats(this.save);
    this.save.hp = this.stats.maxHp;
    this.save.mp = this.stats.maxMp;
    this.player = this.createPlayerState(this.map.spawnX, this.map.spawnY);
    this.petVisual = this.createPetVisual();
    this.initAmbient();
    this.centerCameraImmediate();
    this.screen = 'PLAYING';
    this.summary = null;
    rpgAudio.setBiomeBgm(this.map.biomeId);
    rpgAudio.playPortal();
    this.showToast('☁ 云端跳跳乐冲刺！45 秒内登顶刷新最快纪录！', 'sky');
    this.emitHud();
  }

  public async enterDailyRun(): Promise<void> {
    const todayKey = getTodayKey();
    let hash = 0;
    for (let i = 0; i < todayKey.length; i++) {
      hash = (hash * 31 + todayKey.charCodeAt(i)) >>> 0;
    }
    const nonTown = BUILTIN_UNIT_SUMMARIES;
    const picked = nonTown[hash % nonTown.length];
    if (!picked) return;
    await this.enterStage(picked.id, { isDailyRun: true, dailyTodayKey: todayKey });
  }

  public async enterTower(startFloor = 1, riskMode = false): Promise<void> {
    const seq = ++this.mapLoadSeq;
    rpgAudio.unlock();
    const floor = Math.max(1, Math.floor(startFloor));
    const wordUnitId = BUILTIN_UNIT_SUMMARIES[(floor - 1) % BUILTIN_UNIT_SUMMARIES.length]?.id ?? 'c1-s1';
    const unit = await loadUnitById(wordUnitId);
    if (seq !== this.mapLoadSeq) return;
    this.map = generateTowerFloorMap(floor);
    this.towerRiskMode = riskMode;
    this.map.towerRiskMode = riskMode;
    this.stageWords = unit?.words ? [...unit.words].sort(() => Math.random() - 0.5) : [...this.globalFallbackWords];
    this.wordCursor = 0;
    this.wordsClearedInStage = new Set();
    this.wordsMasteredObjs = [];
    this.activeChallenge = null;
    this.challengeCooldown = 1.6;
    this.resonanceCharge = riskMode ? 100 : 35;
    this.dodgeCounters = 0;
    this.stageElapsed = 0;
    this.runBuffs = {};
    this.buffChoice = null;
    this.gamble = null;
    this.nextBuffKillMilestone = 5;

    this.monsters = [];
    this.projectiles = [];
    this.slashes = [];
    this.drops = [];
    this.floatingTexts = [];
    this.particles = [];
    this.delayedBombs = [];
    this.zoomScale = 1;
    this.bossIntroTimer = 0;
    this.bossIntroData = null;
    this.ultBannerTimer = 0;
    this.ultBannerData = null;
    this.resetBossShield();
    this.bonusPortalSpawned = false;
    this.bonusRoomEntered = false;
    this.bonusTimeLeft = 0;
    this.savedParentState = null;

    this.kills = 0;
    this.stageExpGained = 0;
    this.stageCoinsGained = 0;
    this.stageScrollsGained = 0;
    this.stageStonesGained = 0;
    this.stageRelicDropped = null;
    this.stageResonanceHits = 0;
    this.stageMaxCombo = 0;
    this.stageLeveledUp = false;
    this.combo = 0;
    this.comboTimer = 0;
    this.summary = null;

    this.stats = computePlayerStats(this.save);
    this.save.hp = riskMode ? Math.max(1, Math.round(this.stats.maxHp * 0.7)) : this.stats.maxHp;
    this.save.mp = this.stats.maxMp;
    this.spawnStageToys();
    this.player = this.createPlayerState(this.map.spawnX, this.map.spawnY);
    this.petVisual = this.createPetVisual();
    this.initAmbient();
    this.spawnInitialMonsters();
    this.centerCameraImmediate();

    this.screen = 'PLAYING';
    this.persistNow();
    rpgAudio.setBiomeBgm(this.map.biomeId);
    rpgAudio.playPortal();
    this.showToast(
      riskMode
        ? `⚡ 赌命祭坛第 ${floor} 层！开局满能觉醒 · 通关奖励 ×2！`
        : floor % 5 === 0
          ? `🗼 无尽星象塔 · 第 ${floor} 层首领试炼！必掉强化材料与魂核机会！`
          : `🗼 无尽星象塔 · 第 ${floor} 层 · 击破 ${this.map.killGoal} 名守塔怪`,
      riskMode || floor % 5 === 0 ? 'gold' : 'sky',
    );
    this.emitHud();
  }

  public buyOrEquipTrail(id: TrailSkinId): { ok: boolean; message: string } {
    const skin = getTrailSkin(id);
    const unlocked = this.save.unlockedTrails ?? ['default'];
    if (unlocked.includes(id)) {
      this.save.activeTrailId = id;
      this.persistNow();
      rpgAudio.playClick();
      this.emitHud();
      return { ok: true, message: `已装备拖尾「${skin.name}」` };
    }
    if (this.save.coins < skin.price) {
      return { ok: false, message: `金币不足（需要 ${skin.price}）` };
    }
    this.save.coins -= skin.price;
    this.save.unlockedTrails = [...unlocked, id];
    this.save.activeTrailId = id;
    this.persistNow();
    rpgAudio.playLevelUp();
    this.emitHud();
    return { ok: true, message: `解锁并装备「${skin.name}」！` };
  }

  public selectTitle(id: PlayerTitleId): { ok: boolean; message: string } {
    const def = getPlayerTitle(id);
    const sprintBest = loadSprintBestScore();
    if (!def.check(this.save, sprintBest)) {
      return { ok: false, message: `未达成解锁条件：${def.unlockHint}` };
    }
    this.save.activeTitleId = id;
    this.persistNow();
    rpgAudio.playClick();
    this.emitHud();
    return { ok: true, message: `已佩戴称号「${def.label}」` };
  }

  private spawnStageToys(): void {
    if (this.map.isTown || this.map.isJumpQuest) return;
    const barrels: ExplosiveBarrel[] = [];
    const baseCount = this.map.isBossStage ? 2 : 3;
    const span = Math.max(400, this.map.width - 360);
    for (let i = 0; i < baseCount; i++) {
      const bx = Math.round(220 + (span / (baseCount + 1)) * (i + 1) + (Math.random() - 0.5) * 90);
      barrels.push({
        id: this.nextEntityId++,
        x: bx,
        y: this.map.groundY,
        hp: 2,
        maxHp: 2,
        exploded: false,
        hitFlash: 0,
      });
    }
    this.map.barrels = barrels;

    // Ensure every combat map has at least one spring bounce mushroom!
    if (!this.map.bouncePads || this.map.bouncePads.length === 0) {
      this.map.bouncePads = [
        {
          id: `bp-auto-${this.map.id}`,
          x: Math.round(this.map.width * 0.32),
          y: this.map.groundY,
          w: 62,
          power: 820,
          bounceAnim: 0,
        },
      ];
    }
  }

  public enhanceGear(gearId: string): { ok: boolean; success: boolean; message: string; newStar: number } {
    const item = getEquipmentById(gearId);
    if (!item || !this.save.ownedGear.includes(gearId)) {
      return { ok: false, success: false, message: '尚未拥有该装备', newStar: 0 };
    }
    const cur = this.save.gearEnhancements[gearId] ?? 0;
    if (cur >= MAX_STAR_LEVEL) {
      return { ok: false, success: false, message: '已达满级 +10 星', newStar: cur };
    }
    const cost = getStarCoinCost(cur);
    if (this.save.starScrolls < 1) {
      return { ok: false, success: false, message: '星辉强化卷不足', newStar: cur };
    }
    if (this.save.coins < cost) {
      return { ok: false, success: false, message: `金币不足（需要 ${cost}）`, newStar: cur };
    }
    const pity = this.save.starPity[gearId] ?? 0;
    const rate = getStarSuccessRate(cur, pity);
    this.save.starScrolls -= 1;
    this.save.coins -= cost;

    if (Math.random() <= rate) {
      const next = cur + 1;
      this.save.gearEnhancements[gearId] = next;
      this.save.starPity[gearId] = 0;
      this.stats = computePlayerStats(this.save);
      rpgAudio.playLevelUp();
      this.spawnBurst(this.player.x, this.player.y - 32, '#FDE047', 24, 'star');
      this.showToast(`✨ ${item.name} 强化成功！升至 +${next}★`, 'gold');
      this.persistNow();
      this.emitHud();
      return { ok: true, success: true, message: `强化成功！+${next}★`, newStar: next };
    }
    this.save.starPity[gearId] = pity + 1;
    rpgAudio.playError();
    this.showToast(`${item.name} 强化未成功（不碎不降，下次成功率 +20%）`, 'amber');
    this.persistNow();
    this.emitHud();
    return { ok: true, success: false, message: `未成功 · 保底 +${(pity + 1) * 20}%`, newStar: cur };
  }

  public reforgeGear(gearId: string): { ok: boolean; label: string } {
    const item = getEquipmentById(gearId);
    if (!item || !this.save.ownedGear.includes(gearId)) return { ok: false, label: '尚未拥有该装备' };
    if (this.save.reforgeStones < 1) return { ok: false, label: '洗练星石不足' };
    this.save.reforgeStones -= 1;
    const affix = rollRandomAffix();
    this.save.gearAffixes[gearId] = affix;
    this.stats = computePlayerStats(this.save);
    rpgAudio.playResonanceBurst();
    this.spawnBurst(this.player.x, this.player.y - 32, affix.color, 18, 'star');
    this.showToast(`洗练完成：${item.name} → ${affix.label}`, affix.rarity === 'legend' ? 'gold' : 'sky');
    this.persistNow();
    this.emitHud();
    return { ok: true, label: affix.label };
  }

  public buyMaterial(kind: 'scroll' | 'stone', qty = 1): boolean {
    const price = kind === 'scroll' ? SCROLL_SHOP_PRICE : STONE_SHOP_PRICE;
    const total = price * qty;
    if (this.save.coins < total) return false;
    this.save.coins -= total;
    if (kind === 'scroll') this.save.starScrolls += qty;
    else this.save.reforgeStones += qty;
    rpgAudio.playCoin();
    this.persistNow();
    this.emitHud();
    return true;
  }

  public equipBossRelic(relicId: string | null): boolean {
    if (relicId !== null && !this.save.unlockedBossRelics.includes(relicId)) return false;
    this.save.activeBossRelicId = relicId;
    this.stats = computePlayerStats(this.save);
    this.save.hp = Math.min(this.stats.maxHp, this.save.hp);
    this.save.mp = Math.min(this.stats.maxMp, this.save.mp);
    const relic = getBossRelicById(relicId);
    rpgAudio.playClick();
    if (relic) this.showToast(`已嵌合首领魂核：${relic.name}（${relic.effectTag}）`, 'gold');
    this.persistNow();
    this.emitHud();
    return true;
  }

  public evolvePet(petId: string): boolean {
    if (!this.save.unlockedPetIds.includes(petId)) return false;
    const curLv = this.save.petLevels[petId] ?? 1;
    if (curLv >= MAX_PET_LEVEL) return false;
    const cost = getPetEvoCost(curLv);
    if (this.save.coins < cost) return false;
    this.save.coins -= cost;
    const nextLv = curLv + 1;
    this.save.petLevels[petId] = nextLv;
    this.stats = computePlayerStats(this.save);
    if (this.save.activePetId === petId) {
      this.petVisual.level = nextLv;
    }
    const pet = getPetById(petId);
    rpgAudio.playJobAdvance();
    this.spawnBurst(this.petVisual.x, this.petVisual.y, '#FDE047', 26, 'star');
    this.showToast(`🐾 ${pet?.name ?? '灵伴'} 进化至 Lv.${nextLv}「${getPetEvoTitle(nextLv)}」！`, 'gold');
    this.persistNow();
    this.emitHud();
    return true;
  }

  public triggerPetSkill(): void {
    if (this.screen !== 'PLAYING' || this.map.isTown) return;
    if (this.player.petSkillCooldown > 0) return;
    const skill = getPetSkill(this.save.activePetId);
    const lvBonus = 1 + (this.stats.petLevel - 1) * 0.25;
    this.player.petSkillCooldown = skill.cooldown * Math.max(0.75, 1 - (this.stats.petLevel - 1) * 0.08);
    this.spawnBurst(this.petVisual.x, this.petVisual.y, skill.color, 26, 'star');
    this.spawnFloatText(this.petVisual.x, this.petVisual.y - 36, skill.name, skill.color, '#0F172A', 20, true);
    rpgAudio.playResonanceBurst();

    if (skill.id === 'ps-magnet') {
      for (const d of this.drops) {
        d.x = this.player.x;
        d.y = this.player.y - 26;
      }
      const bonusCoins = Math.round(28 * lvBonus);
      this.save.coins += bonusCoins;
      this.stageCoinsGained += bonusCoins;
      this.showToast(`${skill.name}！全屏拾取并额外获得 +${bonusCoins} 金币`, 'gold');
    } else if (skill.id === 'ps-heal') {
      const hpGain = Math.round(this.stats.maxHp * 0.3 * lvBonus);
      const mpGain = Math.round(this.stats.maxMp * 0.25 * lvBonus);
      this.save.hp = Math.min(this.stats.maxHp, this.save.hp + hpGain);
      this.save.mp = Math.min(this.stats.maxMp, this.save.mp + mpGain);
      this.spawnFloatText(this.player.x, this.player.y - 78, `+${hpGain} HP / +${mpGain} MP`, '#4ADE80', '#064E3B', 17, false);
    } else if (skill.id === 'ps-hint') {
      this.eliminateWrongChallengeOption();
    } else if (skill.id === 'ps-stun') {
      this.slashes.push({ x: this.player.x, y: this.player.y - 30, facing: this.player.facing, radius: 260, color: skill.color, accent: '#FFFFFF', kind: 'shockwave', life: 0.42, maxLife: 0.42 });
      this.hitArea(this.player.x, this.player.y - 30, 260, 140, Math.round(this.stats.atk * 1.9 * lvBonus), true, 220, 2.5);
    } else if (skill.id === 'ps-crit') {
      this.player.critBuffTimer = Math.max(this.player.critBuffTimer, 4.5 + (this.stats.petLevel - 1) * 1.2);
      this.hitArea(this.player.x, this.player.y - 30, 240, 120, Math.round(this.stats.atk * 2.1 * lvBonus), true, 200);
      this.showToast(`${skill.name}！暴击率 +35%`, 'amber');
    } else if (skill.id === 'ps-storm') {
      const targets = this.monsters.filter((m) => m.hp > 0);
      for (let i = 0; i < 5; i++) {
        const tgt = targets[i % Math.max(1, targets.length)];
        const tx = tgt ? tgt.x : this.player.x + (i - 2) * 90;
        const ty = tgt ? tgt.y : this.map.groundY;
        this.slashes.push({ x: tx, y: ty - 30, facing: 1, radius: 75, color: '#38BDF8', accent: '#FFFFFF', kind: 'pillar', life: 0.36, maxLife: 0.36 });
        if (tgt) this.damageMonster(tgt, Math.round(this.stats.atk * 1.75 * lvBonus), true, 0, 0.5);
      }
      this.eliminateWrongChallengeOption();
    }
    this.emitHud();
  }

  public claimDailyQuest(questId: string): boolean {
    this.ensureDailyStateCurrent();
    const dq = this.save.dailyState;
    if (!dq.questIds.includes(questId) || dq.claimedIds.includes(questId)) return false;
    const def = getDailyQuestById(questId);
    if (!def) return false;
    if ((dq.progress[def.metric] ?? 0) < def.target) return false;
    dq.claimedIds.push(questId);
    this.save.coins += def.rewardCoins;
    this.save.starScrolls += def.rewardScrolls;
    this.save.reforgeStones += def.rewardStones;
    this.grantExp(def.rewardExp);
    rpgAudio.playLevelUp();
    this.showToast(`每日委托完成：${def.title} · 获得 +${def.rewardCoins}金币/+${def.rewardScrolls}卷/+${def.rewardStones}石`, 'gold');
    this.persistNow();
    this.emitHud();
    return true;
  }

  public claimAchievement(achId: string): boolean {
    if (this.save.claimedAchievements.includes(achId)) return false;
    const def = ACHIEVEMENTS.find((a) => a.id === achId);
    if (!def) return false;
    const { cur, target } = def.check(this.save);
    if (cur < target) return false;
    this.save.claimedAchievements.push(achId);
    this.save.coins += def.rewardCoins;
    this.save.starScrolls += def.rewardScrolls;
    this.save.reforgeStones += def.rewardStones;
    this.stats = computePlayerStats(this.save);
    rpgAudio.playJobAdvance();
    this.showToast(`🏅 达成成就「${def.title}」！永久属性 ${def.statBonusLabel}`, 'gold');
    this.persistNow();
    this.emitHud();
    return true;
  }

  private eliminateWrongChallengeOption(): void {
    const ch = this.bossShield.active ? this.bossShield.wordChallenge : this.activeChallenge;
    if (!ch || ch.resolved) return;
    const wrong = ch.choices.find(
      (c) => !c.isCorrect && !ch.wrongPickedIndices.includes(c.index),
    );
    if (wrong) {
      ch.wrongPickedIndices.push(wrong.index);
      this.showToast(`灵伴慧眼：已排除干扰项「${wrong.meaning}」`, 'sky');
    }
  }

  private ensureDailyStateCurrent(): void {
    const today = getTodayKey();
    if (this.save.dailyState?.dateKey !== today) {
      this.save.dailyState = createDailyState(today);
      this.saveDirty = true;
    }
  }

  private bumpDailyProgress(metric: DailyQuestDef['metric'], amount = 1, isMax = false): void {
    this.ensureDailyStateCurrent();
    const cur = this.save.dailyState.progress[metric] ?? 0;
    this.save.dailyState.progress[metric] = isMax ? Math.max(cur, amount) : cur + amount;
    this.saveDirty = true;
  }

  private getClaimableCount(): number {
    this.ensureDailyStateCurrent();
    let count = 0;
    const dq = this.save.dailyState;
    for (const qid of dq.questIds) {
      if (dq.claimedIds.includes(qid)) continue;
      const def = getDailyQuestById(qid);
      if (def && (dq.progress[def.metric] ?? 0) >= def.target) count += 1;
    }
    for (const ach of ACHIEVEMENTS) {
      if (this.save.claimedAchievements.includes(ach.id)) continue;
      const { cur, target } = ach.check(this.save);
      if (cur >= target) count += 1;
    }
    return count;
  }

  public setPaused(paused: boolean): void {
    if (this.screen === 'TITLE_MENU' || this.screen === 'STAGE_CLEAR' || this.screen === 'GAME_OVER') return;
    this.screen = paused ? 'PAUSED' : 'PLAYING';
    if (paused) this.clearInputs();
    this.emitHud();
  }

  public returnToTitle(): void {
    this.clearInputs();
    this.map = generateTownMap();
    this.player = this.createPlayerState(this.map.spawnX, this.map.spawnY);
    this.petVisual = this.createPetVisual();
    this.monsters = [];
    this.projectiles = [];
    this.slashes = [];
    this.drops = [];
    this.activeChallenge = null;
    this.screen = 'TITLE_MENU';
    this.centerCameraImmediate();
    rpgAudio.stopBgm();
    this.emitHud();
  }

  public setTouchInput(key: keyof InputState, pressed: boolean): void {
    if (pressed) rpgAudio.unlock();
    this.input[key] = pressed;
  }

  public triggerInteract(): void {
    if (this.screen !== 'PLAYING') return;
    rpgAudio.unlock();
    // V2.0 Low-HP Execute! Press F near a <=22% HP regular monster to execute instantly!
    const execTarget = this.monsters.find(
      (m) =>
        !m.isBoss &&
        m.hp > 0 &&
        m.hp / m.maxHp <= 0.22 &&
        Math.hypot(m.x - this.player.x, m.y - this.player.y) < 135,
    );
    if (execTarget) {
      execTarget.hp = 0;
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.09);
      this.zoomScale = 1.075;
      this.screenFlashAlpha = Math.max(this.screenFlashAlpha, 0.34);
      this.screenFlashColor = '#FEF08A';
      this.addShake(9, 0.2);
      rpgAudio.playShieldBreak();
      this.spawnBurst(execTarget.x, execTarget.y - execTarget.h * 0.5, '#FDE047', 24, 'star');
      this.spawnFloatText(execTarget.x, execTarget.y - execTarget.h - 24, 'EXECUTE!', '#FEF08A', '#7C2D12', 26, true);
      this.resonanceCharge = Math.min(100, this.resonanceCharge + 18);
      this.combo += 2;
      this.comboTimer = 3.5;
      if (this.combo > this.stageMaxCombo) this.stageMaxCombo = this.combo;
      if (this.combo > (this.save.bestComboEver ?? 0)) this.save.bestComboEver = this.combo;
      this.onMonsterDefeated(execTarget, false);
      this.emitHud();
      return;
    }
    if (this.nearbyNpc) {
      rpgAudio.playClick();
      this.onOpenNpc(this.nearbyNpc.role);
      return;
    }
    if (this.nearbyPortal) {
      if (this.nearbyPortal.target === 'town') {
        this.enterTown();
      } else if (this.nearbyPortal.target === 'world-map') {
        this.onOpenWorldMap();
      } else if (this.nearbyPortal.target === 'next-stage' && this.nearbyPortal.stageId) {
        void this.enterStage(this.nearbyPortal.stageId);
      } else if (this.nearbyPortal.target === 'bonus-room') {
        this.enterBonusRoom();
      } else if (this.nearbyPortal.target === 'bonus-exit') {
        this.exitBonusRoom(true);
      } else if (this.nearbyPortal.target === 'jump-quest') {
        this.enterJumpQuest();
      } else if (this.nearbyPortal.target === 'jump-finish') {
        this.finishJumpQuest();
      } else if (this.nearbyPortal.target === 'tower') {
        void this.enterTower(Math.max(1, this.save.bestTowerFloor + 1));
      }
    }
  }

  private finishJumpQuest(): void {
    const clearTimeSec = Math.max(0.1, Math.round((45 - this.bonusTimeLeft) * 10) / 10);
    const prevBest = this.save.bestJumpQuestSec;
    const isNewSpeedRecord = prevBest === undefined || clearTimeSec < prevBest;
    if (isNewSpeedRecord) {
      this.save.bestJumpQuestSec = clearTimeSec;
    }
    this.bonusTimeLeft = 0;
    this.save.jumpQuestsCleared = (this.save.jumpQuestsCleared ?? 0) + 1;
    this.save.starScrolls += 3;
    this.save.reforgeStones += 2;
    this.save.coins += 220;
    this.stageScrollsGained = 3;
    this.stageStonesGained = 2;
    this.stageCoinsGained += 220;
    this.grantExp(200);
    this.bumpDailyProgress('bonus', 1);
    rpgAudio.playVictory();
    this.showToast(
      isNewSpeedRecord
        ? `⚡ 新速通纪录 ${clearTimeSec}s！奖 +3星辉卷 +2洗练石 +220金`
        : `🎉 跳跳乐登顶 ${clearTimeSec}s！奖 +3星辉卷 +2洗练石 +220金`,
      'gold',
    );
    const speedRank: StyleRank =
      clearTimeSec <= 12 ? 'SSS' : clearTimeSec <= 16 ? 'SS' : clearTimeSec <= 22 ? 'S' : clearTimeSec <= 28 ? 'A' : 'B';
    this.summary = {
      victory: true,
      stageId: 'jump-quest',
      stageName: this.map.name,
      expGained: this.stageExpGained,
      coinsGained: this.stageCoinsGained,
      kills: 0,
      maxCombo: this.stageMaxCombo,
      resonanceHits: 0,
      wordsMasteredInStage: [],
      nextStageId: null,
      leveledUp: this.stageLeveledUp,
      canAdvanceJob: canAdvanceJob(this.save.level, this.save.jobTier),
      isFirstClear: this.save.jumpQuestsCleared === 1,
      scrollsGained: 3,
      stonesGained: 2,
      clearTimeSec,
      styleRank: speedRank,
      isNewSpeedRecord,
      bestJumpQuestSec: this.save.bestJumpQuestSec,
    };
    this.screen = 'STAGE_CLEAR';
    this.persistNow();
    this.emitHud();
  }

  public upgradeSkill(skillId: string): boolean {
    if (getAvailableSkillPoints(this.save) <= 0) return false;
    const cur = getSkillLevel(this.save, skillId);
    if (cur >= 5) return false;
    this.save.skillLevels[skillId] = cur + 1;
    this.stats = computePlayerStats(this.save);
    rpgAudio.playClick();
    this.spawnBurst(this.player.x, this.player.y - 32, '#38BDF8', 12, 'star');
    this.persistNow();
    this.emitHud();
    return true;
  }

  public upgradePassive(passiveId: string): boolean {
    if (getAvailableSkillPoints(this.save) <= 0) return false;
    const cur = getPassiveLevel(this.save, passiveId);
    if (cur >= 5) return false;
    this.save.passiveLevels[passiveId] = cur + 1;
    this.stats = computePlayerStats(this.save);
    this.save.hp = Math.min(this.stats.maxHp, this.save.hp + 20);
    this.save.mp = Math.min(this.stats.maxMp, this.save.mp + 10);
    rpgAudio.playClick();
    this.spawnBurst(this.player.x, this.player.y - 32, '#FDE047', 12, 'star');
    this.persistNow();
    this.emitHud();
    return true;
  }

  public resetSkillPoints(): void {
    this.save.skillLevels = {};
    this.save.passiveLevels = {};
    this.stats = computePlayerStats(this.save);
    this.save.hp = Math.min(this.stats.maxHp, this.save.hp);
    this.save.mp = Math.min(this.stats.maxMp, this.save.mp);
    rpgAudio.playPortal();
    this.showToast('技能点已全部免费重置，可自由重配流派！', 'sky');
    this.persistNow();
    this.emitHud();
  }

  private enterBonusRoom(): void {
    if (this.map.isBonusRoom || this.bonusRoomEntered) return;
    this.bonusRoomEntered = true;
    this.savedParentState = {
      map: this.map,
      stageWords: this.stageWords,
      wordCursor: this.wordCursor,
      kills: this.kills,
      playerX: this.player.x,
      playerY: this.player.y,
      monsters: this.monsters,
      activeChallenge: this.activeChallenge,
      stageExpGained: this.stageExpGained,
      stageCoinsGained: this.stageCoinsGained,
      stageResonanceHits: this.stageResonanceHits,
      stageMaxCombo: this.stageMaxCombo,
      stageLeveledUp: this.stageLeveledUp,
    };
    this.map = generateBonusRoomMap(this.map.id, this.map.stageNumber, this.map.continentId);
    this.bonusTimeLeft = 28;
    this.monsters = [];
    this.projectiles = [];
    this.slashes = [];
    this.drops = [];
    this.delayedBombs = [];
    this.activeChallenge = null;
    this.player = this.createPlayerState(this.map.spawnX, this.map.spawnY);
    this.petVisual = this.createPetVisual();
    this.initAmbient();
    // Spawn golden slimes, sprites, and treasure chests!
    const bonusBiome = BIOMES.bonus;
    this.map.monsterSpawns.forEach((sp, idx) => {
      const arch = bonusBiome.monsters[idx % bonusBiome.monsters.length];
      const m = this.createMonsterEntity(arch, sp.x, sp.y, sp.platformIndex, false);
      m.isGolden = true;
      m.isChest = arch.id === 'b-m3';
      m.coinReward = Math.round(m.coinReward * 2.8);
      m.expReward = Math.round(m.expReward * 1.9);
      this.monsters.push(m);
    });
    this.assignResonanceTarget();
    this.centerCameraImmediate();
    rpgAudio.setBiomeBgm('bonus');
    rpgAudio.playPortal();
    rpgAudio.playResonanceBurst();
    this.showToast('✨ 进入隐藏奖励房「星穹秘境」！28 秒狂捞金币与经验！', 'gold');
    this.emitHud();
  }

  private exitBonusRoom(manual: boolean): void {
    if (!this.map.isBonusRoom || !this.savedParentState) {
      this.enterTown();
      return;
    }
    const parent = this.savedParentState;
    this.savedParentState = null;
    this.bonusTimeLeft = 0;
    this.save.bonusRoomsCleared = (this.save.bonusRoomsCleared ?? 0) + 1;
    this.bumpDailyProgress('bonus', 1);
    this.saveDirty = true;

    this.map = parent.map;
    // Remove the bonus portal so player doesn't re-enter infinitely
    this.map.portals = this.map.portals.filter((pt) => pt.target !== 'bonus-room');
    this.stageWords = parent.stageWords;
    this.wordCursor = parent.wordCursor;
    this.kills = parent.kills;
    this.monsters = parent.monsters;
    this.activeChallenge = parent.activeChallenge;
    this.stageExpGained = Math.max(this.stageExpGained, parent.stageExpGained);
    this.stageCoinsGained = Math.max(this.stageCoinsGained, parent.stageCoinsGained);
    this.stageResonanceHits = Math.max(this.stageResonanceHits, parent.stageResonanceHits);
    this.stageMaxCombo = Math.max(this.stageMaxCombo, parent.stageMaxCombo);
    this.stageLeveledUp = this.stageLeveledUp || parent.stageLeveledUp;

    this.projectiles = [];
    this.slashes = [];
    this.drops = [];
    this.delayedBombs = [];
    this.player = this.createPlayerState(parent.playerX, parent.playerY);
    this.player.invulnTimer = 1.6;
    this.petVisual = this.createPetVisual();
    this.initAmbient();
    this.centerCameraImmediate();
    rpgAudio.setBiomeBgm(this.map.biomeId);
    rpgAudio.playPortal();
    this.showToast(
      manual ? '已带着秘境宝藏返回原关卡！' : '秘境时间到！已满载宝藏返回原关卡',
      'gold',
    );
    this.persistNow();
    this.emitHud();
  }

  public usePotion(id: PotionId): boolean {
    if (this.screen !== 'PLAYING') return false;
    const count = this.save.potions[id] ?? 0;
    if (count <= 0) {
      this.showToast('药水已用尽，可回星语村补给', 'amber');
      return false;
    }
    const def = POTION_MAP[id];
    const hpGain = def.hpRestore <= 1 ? Math.round(this.stats.maxHp * def.hpRestore) : def.hpRestore;
    const mpGain = def.mpRestore <= 1 ? Math.round(this.stats.maxMp * def.mpRestore) : def.mpRestore;
    if (hpGain > 0 && mpGain === 0 && this.save.hp >= this.stats.maxHp) return false;
    if (mpGain > 0 && hpGain === 0 && this.save.mp >= this.stats.maxMp) return false;

    this.save.potions[id] = count - 1;
    this.save.hp = Math.min(this.stats.maxHp, this.save.hp + hpGain);
    this.save.mp = Math.min(this.stats.maxMp, this.save.mp + mpGain);
    rpgAudio.playPotion();

    if (hpGain > 0) this.spawnFloatText(this.player.x, this.player.y - 68, `+${hpGain} HP`, '#4ADE80', '#064E3B', 19, false);
    if (mpGain > 0) this.spawnFloatText(this.player.x + 18, this.player.y - 88, `+${mpGain} MP`, '#60A5FA', '#1E3A8A', 18, false);
    this.spawnBurst(this.player.x, this.player.y - 30, def.color, 12, 'star');
    this.persistNow();
    this.emitHud();
    return true;
  }

  public buyPotion(id: PotionId, qty = 1): boolean {
    const def = POTION_MAP[id];
    const total = def.price * qty;
    if (this.save.coins < total) return false;
    this.save.coins -= total;
    this.save.potions[id] = (this.save.potions[id] ?? 0) + qty;
    rpgAudio.playCoin();
    this.persistNow();
    this.emitHud();
    return true;
  }

  public buyGear(gearId: string): boolean {
    const item = getEquipmentById(gearId);
    if (!item || this.save.ownedGear.includes(gearId)) return false;
    if (this.save.coins < item.price) return false;
    this.save.coins -= item.price;
    this.save.ownedGear.push(gearId);
    if (!item.jobLock || item.jobLock === this.save.job) {
      this.save.equipped[item.slot] = item.id;
    }
    this.stats = computePlayerStats(this.save);
    this.save.hp = Math.min(this.stats.maxHp, this.save.hp + item.hpBonus);
    this.save.mp = Math.min(this.stats.maxMp, this.save.mp + item.mpBonus);
    rpgAudio.playLevelUp();
    this.persistNow();
    this.emitHud();
    return true;
  }

  public equipGear(gearId: string): boolean {
    const item = getEquipmentById(gearId);
    if (!item || !this.save.ownedGear.includes(gearId)) return false;
    if (item.jobLock && item.jobLock !== this.save.job) return false;
    this.save.equipped[item.slot] = item.id;
    this.stats = computePlayerStats(this.save);
    this.save.hp = Math.min(this.stats.maxHp, this.save.hp);
    this.save.mp = Math.min(this.stats.maxMp, this.save.mp);
    rpgAudio.playClick();
    this.persistNow();
    this.emitHud();
    return true;
  }

  public switchJob(jobId: JobId): void {
    if (this.save.job === jobId) return;
    this.save.job = jobId;
    const starter = EQUIPMENT_ITEMS.find((i) => i.slot === 'weapon' && i.tier === 1 && i.jobLock === jobId);
    if (starter && !this.save.ownedGear.includes(starter.id)) {
      this.save.ownedGear.push(starter.id);
    }
    const currentWeapon = getEquipmentById(this.save.equipped.weapon);
    if (currentWeapon?.jobLock && currentWeapon.jobLock !== jobId) {
      // Equip highest tier owned weapon for new job
      const owned = this.save.ownedGear
        .map((id) => getEquipmentById(id))
        .filter((i): i is NonNullable<typeof i> => !!i && i.slot === 'weapon' && (!i.jobLock || i.jobLock === jobId))
        .sort((a, b) => b.tier - a.tier);
      if (owned[0]) this.save.equipped.weapon = owned[0].id;
    }
    this.stats = computePlayerStats(this.save);
    this.save.hp = this.stats.maxHp;
    this.save.mp = this.stats.maxMp;
    rpgAudio.playClick();
    this.spawnBurst(this.player.x, this.player.y - 32, JOBS[jobId].accentColor, 20, 'star');
    this.showToast(`已切换职业：${JOBS[jobId].name}`, 'sky');
    this.persistNow();
    this.emitHud();
  }

  public advanceJob(): boolean {
    if (!canAdvanceJob(this.save.level, this.save.jobTier)) return false;
    this.save.jobTier = (this.save.jobTier + 1) as 2 | 3;
    this.stats = computePlayerStats(this.save);
    this.save.hp = this.stats.maxHp;
    this.save.mp = this.stats.maxMp;
    rpgAudio.playJobAdvance();
    this.spawnBurst(this.player.x, this.player.y - 32, '#FDE047', 36, 'star');
    this.spawnFloatText(this.player.x, this.player.y - 84, `${JOBS[this.save.job].tiers[this.save.jobTier].title}!`, '#FDE047', '#451A03', 26, true);
    this.showToast(`转职觉醒：${JOBS[this.save.job].tiers[this.save.jobTier].title}！全属性大幅提升`, 'gold');
    this.persistNow();
    this.emitHud();
    return true;
  }

  public selectOrUnlockPet(petId: string): boolean {
    const pet = getPetById(petId);
    if (!pet) return false;
    if (this.save.unlockedPetIds.includes(petId)) {
      this.save.activePetId = petId;
      this.petVisual = this.createPetVisual();
      this.stats = computePlayerStats(this.save);
      rpgAudio.playClick();
      this.showToast(`出战灵伴：${pet.name}`, 'sky');
      this.persistNow();
      this.emitHud();
      return true;
    }
    if (this.save.coins < pet.unlockCostCoins) return false;
    this.save.coins -= pet.unlockCostCoins;
    this.save.unlockedPetIds.push(petId);
    this.save.activePetId = petId;
    this.petVisual = this.createPetVisual();
    this.stats = computePlayerStats(this.save);
    rpgAudio.playLevelUp();
    this.showToast(`结伴成功！${pet.name} 加入冒险`, 'gold');
    this.persistNow();
    this.emitHud();
    return true;
  }

  public toggleAudio(key: 'bgm' | 'sfx' | 'autoSpeak'): void {
    this.save.audio[key] = !this.save.audio[key];
    rpgAudio.setPrefs(this.save.audio.bgm, this.save.audio.sfx);
    if (key === 'bgm') {
      if (this.save.audio.bgm && this.screen === 'PLAYING') {
        rpgAudio.setBiomeBgm(this.map.biomeId);
      } else {
        rpgAudio.stopBgm();
      }
    }
    this.persistNow();
    this.emitHud();
  }

  public speakCurrentWord(): void {
    const target = this.bossShield.active ? this.bossShield.wordChallenge?.word : this.activeChallenge?.word;
    if (target) this.speakWord(target.word);
  }

  public speakWord(word: string): void {
    const ok = playWordTts(word);
    if (!ok && shouldWarnMissingTts()) {
      this.showToast('当前设备暂无英文语音包，可对照音标跟读记忆', 'amber');
    }
  }

  public answerChallenge(choiceIndex: number): void {
    const challenge = this.bossShield.active ? this.bossShield.wordChallenge : this.activeChallenge;
    if (!challenge || challenge.resolved) return;

    if (choiceIndex === challenge.correctIndex) {
      challenge.resolved = true;
      challenge.flashCorrect = true;
      recordWordResult(this.save, challenge.word.id, true);
      this.save.totalResonanceHits += 1;
      this.stageResonanceHits += 1;
      this.wordStreak += 1;
      if (this.wordStreak > this.save.bestWordStreak) {
        this.save.bestWordStreak = this.wordStreak;
      }
      this.bumpDailyProgress('resonance', 1);
      if (this.wordStreak % 3 === 0) {
        this.save.starScrolls += 1;
        this.stageScrollsGained += 1;
        this.showToast(`🔥 词魂 ${this.wordStreak} 连对！额外奖励星辉强化卷 +1`, 'gold');
      }
      if (!this.wordsClearedInStage.has(challenge.word.id)) {
        this.wordsClearedInStage.add(challenge.word.id);
        this.wordsMasteredObjs.push(challenge.word);
      }
      this.saveDirty = true;

      if (this.bossShield.active) {
        this.breakBossShield(challenge.word);
      } else {
        this.triggerResonanceBurst(challenge.word);
      }
      if (this.tutorialActive && this.tutorialStep === 'word') {
        this.completeTutorial();
      }
      this.emitHud();
    } else {
      this.wordStreak = 0;
      if (!challenge.wrongPickedIndices.includes(choiceIndex)) {
        challenge.wrongPickedIndices.push(choiceIndex);
      }
      recordWordResult(this.save, challenge.word.id, false);
      recordMistake(this.save, challenge.word, this.map.id, this.map.name);
      this.saveDirty = true;
      rpgAudio.playError();
      // Keep arcade flow intact: brief clean Miss feedback, no textbook nagging!
      this.showToast(`MISS! ${shortMeaning(challenge.word.meaning)}`, 'amber', challenge.word.word);
      this.emitHud();
    }
  }

  public pickRunBuff(index: number): void {
    if (!this.buffChoice) return;
    const picked = this.buffChoice[index];
    if (!picked) return;
    this.runBuffs[picked.id] = (this.runBuffs[picked.id] ?? 0) + 1;
    if (picked.id === 'heal') {
      this.save.hp = Math.min(this.stats.maxHp, this.save.hp + Math.round(this.stats.maxHp * 0.4));
      this.save.mp = Math.min(this.stats.maxMp, this.save.mp + Math.round(this.stats.maxMp * 0.4));
    }
    if (!this.wordsClearedInStage.has(picked.word.id)) {
      this.wordsClearedInStage.add(picked.word.id);
      this.wordsMasteredObjs.push(picked.word);
    }
    recordWordResult(this.save, picked.word.id, true);
    this.buffChoice = null;
    this.clearInputs();
    this.saveDirty = true;
    rpgAudio.playLevelUp();
    this.spawnBurst(this.player.x, this.player.y - 34, picked.accent, 22, 'star');
    this.spawnFloatText(this.player.x, this.player.y - 84, `${picked.word.word} · ${picked.effectTitle}`, picked.accent, '#0F172A', 20, true);
    this.emitHud();
  }

  public resolveChestGamble(choiceIndex: number): void {
    if (!this.gamble) return;
    const g = this.gamble;
    const ok = choiceIndex === g.correctIndex;
    this.gamble = null;
    this.clearInputs();
    if (ok) {
      this.save.coins += g.jackpotCoins;
      this.save.starScrolls += g.jackpotScrolls;
      this.stageCoinsGained += g.jackpotCoins;
      this.stageScrollsGained += g.jackpotScrolls;
      recordWordResult(this.save, g.word.id, true);
      if (!this.wordsClearedInStage.has(g.word.id)) {
        this.wordsClearedInStage.add(g.word.id);
        this.wordsMasteredObjs.push(g.word);
      }
      rpgAudio.playResonanceBurst();
      this.screenFlashAlpha = Math.max(this.screenFlashAlpha, 0.3);
      this.screenFlashColor = '#FEF08A';
      this.spawnBurst(this.player.x, this.player.y - 36, '#FDE047', 34, 'star');
      this.spawnFloatText(this.player.x, this.player.y - 92, `JACKPOT! +${g.jackpotCoins}G +${g.jackpotScrolls}卷`, '#FDE047', '#451A03', 24, true);
      this.showToast(`双倍暴富！${g.word.word} = ${shortMeaning(g.word.meaning)}`, 'gold');
    } else {
      this.save.coins += g.baseCoins;
      this.stageCoinsGained += g.baseCoins;
      recordWordResult(this.save, g.word.id, false);
      recordMistake(this.save, g.word, this.map.id, this.map.name);
      rpgAudio.playCoin();
      this.spawnFloatText(this.player.x, this.player.y - 80, `保底 +${g.baseCoins}G`, '#CBD5E1', '#0F172A', 18, false);
      this.showToast(`MISS! ${shortMeaning(g.word.meaning)} · 仍获保底 +${g.baseCoins} 金币`, 'amber', g.word.word);
    }
    this.saveDirty = true;
    this.emitHud();
  }

  public skipChestGamble(): void {
    if (!this.gamble) return;
    const g = this.gamble;
    this.gamble = null;
    this.clearInputs();
    this.save.coins += g.baseCoins;
    this.stageCoinsGained += g.baseCoins;
    rpgAudio.playCoin();
    this.spawnFloatText(this.player.x, this.player.y - 76, `+${g.baseCoins}G`, '#FDE047', '#451A03', 18, false);
    this.saveDirty = true;
    this.emitHud();
  }

  public refreshSaveFromExternal(): void {
    this.save = loadSave();
    this.stats = computePlayerStats(this.save);
    this.petVisual = this.createPetVisual();
    rpgAudio.setPrefs(this.save.audio.bgm, this.save.audio.sfx);
    this.saveVersion += 1;
    this.emitHud();
  }

  public hardResetSave(): void {
    this.save = resetSave();
    this.stats = computePlayerStats(this.save);
    this.saveVersion += 1;
    this.returnToTitle();
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.saveDirty) {
      this.persistNow();
    }
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('resize', this.boundResize);
    window.removeEventListener('blur', this.boundBlur);
    if (this.renderer3d) {
      this.renderer3d.dispose();
      this.renderer3d = null;
    }
    this.threeContainer = null;
    rpgAudio.destroy();
  }

  public attach3DContainer(el: HTMLElement | null): void {
    this.threeContainer = el;
    if (!el) {
      if (this.renderer3d) {
        this.renderer3d.dispose();
        this.renderer3d = null;
      }
      return;
    }
    if (this.renderMode === '3d') {
      this.ensure3DRenderer();
    }
  }

  public getRenderMode(): '3d' | '2d' {
    return this.renderMode;
  }

  public setRenderMode(mode: '3d' | '2d'): '3d' | '2d' {
    this.renderMode = mode;
    try {
      localStorage.setItem('star-island-render-mode', mode);
    } catch {
      // ignore storage errors
    }
    if (mode === '3d') {
      const ok = this.ensure3DRenderer();
      if (!ok) {
        this.renderMode = '2d';
      }
    }
    if (this.renderer3d) {
      this.renderer3d.setVisible(this.renderMode === '3d');
    }
    this.render();
    return this.renderMode;
  }

  private ensure3DRenderer(): boolean {
    if (this.renderer3d) {
      this.renderer3d.setVisible(true);
      return true;
    }
    if (!this.threeContainer) return false;
    try {
      this.renderer3d = new Chibi3DRenderer(this.threeContainer);
      this.renderer3d.resize(this.viewW, this.viewH);
      return true;
    } catch {
      this.renderer3d = null;
      return false;
    }
  }

  // ===================== INTERNAL HELPERS =====================

  private persistNow(): void {
    persistSave(this.save);
    this.saveDirty = false;
    this.saveVersion += 1;
  }

  private clearInputs(): void {
    this.input.left = false;
    this.input.right = false;
    this.input.up = false;
    this.input.down = false;
    this.input.jump = false;
    this.input.attack = false;
    this.input.skillX = false;
    this.input.skillC = false;
    this.input.skillV = false;
    this.input.dash = false;
    this.input.petSkill = false;
  }

  private createPlayerState(x: number, y: number): PlayerState {
    return {
      x,
      y,
      vx: 0,
      vy: 0,
      w: PLAYER_W,
      h: PLAYER_H,
      facing: 1,
      grounded: true,
      coyoteTimer: COYOTE_TIME,
      jumpBufferTimer: 0,
      jumpsUsed: 0,
      dropThroughTimer: 0,
      climbing: false,
      climbLadderId: null,
      attackTimer: 0,
      attackDuration: 0.2,
      attackComboStep: 0,
      attackCooldown: 0,
      invulnTimer: 0,
      hurtTimer: 0,
      walkCycle: 0,
      skillCooldowns: { X: 0, C: 0, V: 0 },
      dashCooldown: 0,
      dashTimer: 0,
      dashCritReady: false,
      petSkillCooldown: 0,
      critBuffTimer: 0,
      feverTimer: 0,
      shieldBuffTimer: 0,
      blinkTrail: [],
    };
  }

  private createPetVisual(): PetVisualState {
    const pet = getPetById(this.save.activePetId);
    return {
      x: this.player ? this.player.x - 48 : 600,
      y: this.player ? this.player.y - 36 : 580,
      facing: 1,
      primaryColor: pet?.primaryColor ?? '#D97706',
      accentColor: pet?.accentColor ?? '#FDE047',
      name: pet?.name ?? '星栗鼠',
      kind: pet?.id ?? 'pet-squirrel',
      hopPhase: 0,
      level: this.save.petLevels?.[this.save.activePetId] ?? 1,
    };
  }

  private resetBossShield(): void {
    this.bossShield = {
      active: false,
      wordChallenge: null,
      orbs: [],
      triggeredAt60: false,
      triggeredAt30: false,
      breakStunTimer: 0,
      attackTimer: 2.2,
      patternTimer: 3.4,
      phase: 1,
      summonCount: 0,
      enraged: false,
      telegraphs: [],
    };
  }

  private initAmbient(): void {
    this.ambient = [];
    for (let i = 0; i < 34; i++) {
      this.ambient.push({
        x: Math.random() * this.map.width,
        y: Math.random() * (this.map.groundY - 40),
        vx: -12 - Math.random() * 24,
        vy: 14 + Math.random() * 26,
        size: 3 + Math.random() * 4.5,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.45 + Math.random() * 0.45,
      });
    }
  }

  private handleResize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.viewW = Math.max(320, rect.width || window.innerWidth);
    this.viewH = Math.max(240, rect.height || window.innerHeight);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.viewW * this.dpr);
    this.canvas.height = Math.round(this.viewH * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (this.renderer3d) {
      this.renderer3d.resize(this.viewW, this.viewH);
    }
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', ' '].includes(e.key)) {
      e.preventDefault();
    }
    const k = e.key.toLowerCase();
    if (this.screen === 'TITLE_MENU') {
      if (e.key === 'Enter' || e.key === ' ') {
        this.startNewOrContinue();
      }
      return;
    }
    if (e.key === 'Escape') {
      this.setPaused(this.screen !== 'PAUSED');
      return;
    }
    if (this.screen !== 'PLAYING') return;

    rpgAudio.unlock();
    if (k === 'arrowleft' || k === 'a') this.input.left = true;
    if (k === 'arrowright' || k === 'd') this.input.right = true;
    if (k === 'arrowup' || k === 'w') this.input.up = true;
    if (k === 'arrowdown' || k === 's') this.input.down = true;
    if (e.code === 'Space' || k === 'k') this.input.jump = true;
    if (k === 'z' || k === 'j') this.input.attack = true;
    if (k === 'x') this.input.skillX = true;
    if (k === 'c') this.input.skillC = true;
    if (k === 'v') this.input.skillV = true;
    if (e.key === 'Shift' || k === 'l') this.input.dash = true;
    if (k === 'g') this.input.petSkill = true;

    if (!e.repeat) {
      if (this.buffChoice) {
        if (k === '1' || k === '2' || k === '3') this.pickRunBuff(Number(k) - 1);
        return;
      }
      if (this.gamble) {
        if (k === '1' || k === '2' || k === '3') this.resolveChestGamble(Number(k) - 1);
        else if (e.key === 'Escape') this.skipChestGamble();
        return;
      }
      if (k === '1') this.answerChallenge(0);
      if (k === '2') this.answerChallenge(1);
      if (k === '3') this.answerChallenge(2);
      if (k === 'q') this.usePotion(this.save.potions['hp-sm'] > 0 ? 'hp-sm' : this.save.potions['hp-md'] > 0 ? 'hp-md' : 'hp-lg');
      if (k === 'e') this.usePotion(this.save.potions['mp-sm'] > 0 ? 'mp-sm' : 'elixir');
      if (k === 'r') this.speakCurrentWord();
      if (k === 'f' || e.key === 'Enter') this.triggerInteract();
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') this.input.left = false;
    if (k === 'arrowright' || k === 'd') this.input.right = false;
    if (k === 'arrowup' || k === 'w') this.input.up = false;
    if (k === 'arrowdown' || k === 's') this.input.down = false;
    if (e.code === 'Space' || k === 'k') this.input.jump = false;
    if (k === 'z' || k === 'j') this.input.attack = false;
    if (k === 'x') this.input.skillX = false;
    if (k === 'c') this.input.skillC = false;
    if (k === 'v') this.input.skillV = false;
    if (e.key === 'Shift' || k === 'l') this.input.dash = false;
    if (k === 'g') this.input.petSkill = false;
  }

  private nextVocabItem(): VocabItem | null {
    const pool = this.stageWords.length > 0 ? this.stageWords : this.globalFallbackWords;
    if (pool.length === 0) return null;
    const item = pool[this.wordCursor % pool.length];
    this.wordCursor += 1;
    return item;
  }

  private createWordChallenge(isBossShield: boolean): WordChallenge | null {
    const word = this.nextVocabItem();
    if (!word) return null;
    const pool = this.stageWords.length >= 4 ? this.stageWords : [...this.stageWords, ...this.globalFallbackWords];
    const distractors = pickDistractors(word, pool, 2);
    const options = [
      { meaning: shortMeaning(word.meaning), isCorrect: true },
      ...distractors.map((d) => ({ meaning: d, isCorrect: false })),
    ].sort(() => Math.random() - 0.5);
    const correctIndex = options.findIndex((o) => o.isCorrect);
    return {
      word,
      choices: options.map((o, index) => ({ ...o, index })),
      correctIndex,
      isBossShield,
      wrongPickedIndices: [],
      resolved: false,
      flashCorrect: false,
    };
  }

  private spawnInitialMonsters(): void {
    const biome = BIOMES[this.map.biomeId];
    if (this.map.isBossStage) {
      // Spawn Boss on right ground + 2 escorts
      const boss = this.createMonsterEntity(biome.boss, this.map.width * 0.66, this.map.groundY, 0, true);
      this.monsters.push(boss);
      this.spawnRegularMonster(1);
      this.spawnRegularMonster(3);
      // V2.5 Boss Title Card intro splash!
      this.bossIntroTimer = 1.25;
      this.bossIntroData = {
        name: biome.boss.name,
        title: biome.boss.bossTitle,
        englishTag: this.map.isTowerFloor ? 'TOWER WARDEN' : 'CONTINENT GUARDIAN',
      };
      this.addShake(8, 0.25);
      rpgAudio.playBossPhase();
    } else {
      const count = Math.min(8, this.map.monsterSpawns.length);
      for (let i = 0; i < count; i++) {
        this.spawnRegularMonster(i);
      }
      this.assignResonanceTarget();
    }
  }

  private spawnRegularMonster(spawnIdx: number): void {
    if (this.map.isTown || this.map.monsterSpawns.length === 0) return;
    const biome = BIOMES[this.map.biomeId];
    const anchor = this.map.monsterSpawns[spawnIdx % this.map.monsterSpawns.length];
    const plat = this.map.platforms[anchor.platformIndex] ?? this.map.platforms[0];
    const arch = biome.monsters[Math.floor(Math.random() * biome.monsters.length)];
    const x = clamp(anchor.x + (Math.random() - 0.5) * 90, plat.x + 48, plat.x + plat.w - 48);
    const m = this.createMonsterEntity(arch, x, plat.y, anchor.platformIndex, false);
    this.monsters.push(m);
  }

  private createMonsterEntity(
    archetype: MonsterEntity['archetype'],
    x: number,
    groundY: number,
    platformIndex: number,
    isBoss: boolean,
  ): MonsterEntity {
    const plat = this.map.platforms[platformIndex] ?? this.map.platforms[0];
    const towerMul = this.map.isTowerFloor ? 1 + ((this.map.towerFloor ?? 1) - 1) * 0.24 : 1;
    const stagePower = (1 + (this.map.stageNumber - 1) * 0.14 + (this.map.continentId ? (Number(this.map.continentId[1]) - 1) * 0.22 : 0)) * towerMul;
    let maxHp = Math.round((isBoss ? 120 : 48) * archetype.hpMul * stagePower);
    let atk = Math.round((isBoss ? 18 : 11) * archetype.atkMul * Math.pow(stagePower, 0.72));
    let speedMul = 1;
    let expMul = 1;
    let coinMul = 1;
    let eliteAffix: EliteAffix | undefined;
    let isBountyWord = false;
    let word = !isBoss ? this.nextVocabItem() : null;

    if (!isBoss && !this.map.isBonusRoom && !this.map.isJumpQuest) {
      // Check Mistake Bounty Monster (18% chance if player has unmastered mistakes)
      const mistakeList = Object.values(this.save.mistakes ?? {}).filter((mk) => !mk.mastered);
      if (mistakeList.length > 0 && Math.random() < 0.18) {
        const picked = mistakeList[Math.floor(Math.random() * mistakeList.length)];
        word = {
          id: picked.vocabId,
          word: picked.word,
          ukIpa: picked.ukIpa,
          usIpa: picked.usIpa,
          phonetic: picked.phonetic,
          meaning: picked.meaning,
          pos: '',
          variant: picked.variant,
          hint: picked.hint,
          exampleEn: picked.exampleEn,
          exampleZh: picked.exampleZh,
          continentId: picked.continentId,
        };
        isBountyWord = true;
        maxHp = Math.round(maxHp * 1.45);
        expMul *= 2.4;
        coinMul *= 3.2;
      } else if (Math.random() < (this.map.isTowerFloor ? 0.34 : 0.22)) {
        const pool: EliteAffix[] = ['swift', 'armored', 'vampiric', 'storm', 'rich'];
        eliteAffix = pool[Math.floor(Math.random() * pool.length)];
        if (eliteAffix === 'swift') {
          speedMul = 1.45;
          maxHp = Math.round(maxHp * 1.3);
        } else if (eliteAffix === 'armored') {
          maxHp = Math.round(maxHp * 1.85);
        } else if (eliteAffix === 'vampiric') {
          maxHp = Math.round(maxHp * 1.45);
          atk = Math.round(atk * 1.15);
        } else if (eliteAffix === 'storm') {
          maxHp = Math.round(maxHp * 1.5);
        } else if (eliteAffix === 'rich') {
          coinMul *= 2.8;
          maxHp = Math.round(maxHp * 1.25);
        }
        expMul *= 1.6;
        coinMul *= 1.6;
      }
    }

    const scaleBoost = isBountyWord ? 1.16 : eliteAffix ? 1.12 : 1;
    const w = Math.round(46 * archetype.size * scaleBoost);
    const h = Math.round(44 * archetype.size * scaleBoost);
    const baseY = archetype.flying && !isBoss ? groundY - 54 - Math.random() * 24 : groundY;

    return {
      id: this.nextEntityId++,
      archetype,
      x,
      y: baseY,
      vx: (Math.random() > 0.5 ? 1 : -1) * archetype.speed * 0.6 * speedMul,
      vy: 0,
      w,
      h,
      facing: Math.random() > 0.5 ? 1 : -1,
      hp: maxHp,
      maxHp,
      atk,
      expReward: Math.round((isBoss ? 220 : 28) * Math.pow(stagePower, 0.85) * expMul),
      coinReward: Math.round((isBoss ? 160 : 18) * Math.pow(stagePower, 0.75) * coinMul),
      patrolMinX: plat.x + 36,
      patrolMaxX: plat.x + plat.w - 36,
      groundY,
      baseY,
      stateTimer: 1 + Math.random() * 2,
      hitFlash: 0,
      knockbackTimer: 0,
      stunTimer: 0,
      hopPhase: Math.random() * Math.PI * 2,
      wordId: word?.id,
      wordText: word?.word,
      isResonanceTarget: false,
      isBoss,
      eliteAffix,
      stormTimer: eliteAffix === 'storm' ? 3.2 : undefined,
      isBountyWord,
    };
  }

  private assignResonanceTarget(): void {
    const regulars = this.monsters.filter((m) => !m.isBoss && m.hp > 0);
    for (const m of regulars) m.isResonanceTarget = false;
    const ch = this.createWordChallenge(false);
    if (!ch) return;
    if (regulars.length > 0) {
      const target = regulars[Math.floor(Math.random() * regulars.length)];
      target.isResonanceTarget = true;
      target.wordId = ch.word.id;
      target.wordText = ch.word.word;
    }
    this.activeChallenge = ch;
    this.showToast('⚡ 星落觉醒已满能！按 1/2/3 或点击释放', 'sky');
  }

  private openRogueliteBuffChoice(): void {
    if (this.buffChoice || this.gamble) return;
    const pool = [...RUN_BUFF_POOL].sort(() => Math.random() - 0.5).slice(0, 3);
    const opts: RogueliteBuffOption[] = [];
    for (const def of pool) {
      const word = this.nextVocabItem();
      if (!word) return;
      opts.push({
        id: def.id,
        word,
        effectTitle: def.title,
        effectDesc: def.desc,
        accent: def.accent,
        isMechanic: def.isMechanic,
      });
    }
    this.buffChoice = opts;
    this.clearInputs();
    rpgAudio.playPortal();
    this.emitHud();
  }

  private openChestGamble(): void {
    if (this.gamble || this.buffChoice) return;
    const word = this.nextVocabItem();
    if (!word) return;
    const pool = this.stageWords.length >= 4 ? this.stageWords : [...this.stageWords, ...this.globalFallbackWords];
    const distractors = pickDistractors(word, pool, 2);
    const raw = [
      { meaning: shortMeaning(word.meaning), isCorrect: true },
      ...distractors.map((d) => ({ meaning: d, isCorrect: false })),
    ].sort(() => Math.random() - 0.5);
    const choices = raw.map((c, index) => ({ ...c, index }));
    const correctIndex = choices.findIndex((c) => c.isCorrect);
    this.gamble = {
      word,
      choices,
      correctIndex: Math.max(0, correctIndex),
      baseCoins: 50 + this.map.stageNumber * 4,
      jackpotCoins: 140 + this.map.stageNumber * 8,
      jackpotScrolls: 2,
    };
    this.clearInputs();
    rpgAudio.playLevelUp();
    this.emitHud();
  }

  // ===================== MAIN LOOP =====================

  private loop = (now: number): void => {
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    if (this.screen === 'TITLE_MENU') {
      this.elapsed += dt;
      this.updateTitleDemo(dt);
      this.render();
    } else if (this.screen === 'PLAYING') {
      this.elapsed += dt;
      if (this.screenFlashAlpha > 0) {
        this.screenFlashAlpha = Math.max(0, this.screenFlashAlpha - dt * 2.6);
      }
      if (!this.buffChoice && !this.gamble) {
        this.stageElapsed += dt;
        if (this.hitstopTimer > 0) {
          this.hitstopTimer -= dt;
        } else {
          this.update(dt);
        }
      }
      this.render();
    } else {
      // Keep rendering static paused/clear/gameover backdrop smoothly
      this.elapsed += dt * 0.35;
      this.updateAmbient(dt * 0.3);
      this.render();
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private updateTitleDemo(dt: number): void {
    this.titleAutoTimer += dt;
    // Gentle scenic camera pan across 星语村 behind the title menu
    const targetX = 320 + (Math.sin(this.titleAutoTimer * 0.22) * 0.5 + 0.5) * 440;
    this.camX += (targetX - this.camX) * dt * 1.4;
    this.camY = Math.max(0, this.map.groundY - this.viewH * 0.78);
    this.player.walkCycle += dt * 4;
    this.player.x = 660 + Math.sin(this.titleAutoTimer * 0.6) * 58;
    this.player.facing = Math.cos(this.titleAutoTimer * 0.6) >= 0 ? 1 : -1;
    this.updatePet(dt);
    this.updateAmbient(dt);
  }

  private update(dt: number): void {
    // Update moving platforms first so player carry uses fresh dx/dy
    for (const plat of this.map.platforms) {
      if (plat.moveAxis && plat.moveRange && plat.moveSpeed) {
        const baseX = plat.baseX ?? plat.x;
        const baseY = plat.baseY ?? plat.y;
        const prevX = plat.x;
        const prevY = plat.y;
        const offset = Math.sin(this.elapsed * plat.moveSpeed + (plat.movePhase ?? 0)) * plat.moveRange;
        plat.x = plat.moveAxis === 'x' ? baseX + offset : baseX;
        plat.y = plat.moveAxis === 'y' ? baseY + offset : baseY;
        plat.dx = plat.x - prevX;
        plat.dy = plat.y - prevY;
      } else {
        plat.dx = 0;
        plat.dy = 0;
      }
    }
    // Update bounce pad animation decay
    if (this.map.bouncePads) {
      for (const pad of this.map.bouncePads) {
        if (pad.bounceAnim > 0) pad.bounceAnim = Math.max(0, pad.bounceAnim - dt * 4.5);
      }
    }

    this.updatePlayer(dt);
    this.updatePet(dt);
    this.updateMonsters(dt);
    this.updateBossShield(dt);
    this.updateProjectiles(dt);
    this.updateSlashes(dt);
    this.updateDrops(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);
    this.updateAmbient(dt);
    this.updateCamera(dt);
    this.updateNearbyInteractables();

    // Timers
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (this.toast) {
      this.toast.timer -= dt;
      if (this.toast.timer <= 0) this.toast = null;
    }
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    if (this.zoomScale > 1) this.zoomScale = Math.max(1, this.zoomScale - dt * 0.28);
    if (this.bossIntroTimer > 0) {
      this.bossIntroTimer = Math.max(0, this.bossIntroTimer - dt);
      if (this.bossIntroTimer === 0) this.bossIntroData = null;
    }
    if (this.ultBannerTimer > 0) {
      this.ultBannerTimer = Math.max(0, this.ultBannerTimer - dt);
      if (this.ultBannerTimer === 0) this.ultBannerData = null;
    }
    // Dynamic BGM intensity layer based on style rank / Fever
    rpgAudio.setIntensity(this.player.feverTimer > 0 || this.combo >= 35 ? 2 : this.combo >= 16 ? 1 : 0);

    // Barrel hit-flash decay & Delayed Bombs tick
    if (this.map.barrels) {
      for (const b of this.map.barrels) {
        if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
      }
    }
    if (this.delayedBombs.length > 0) {
      this.delayedBombs = this.delayedBombs.filter((bomb) => {
        bomb.timer -= dt;
        if (bomb.timer <= 0) {
          this.slashes.push({
            x: bomb.x,
            y: bomb.y,
            facing: 1,
            radius: bomb.radius,
            color: '#FB923C',
            accent: '#FEF08A',
            kind: 'burst',
            life: 0.34,
            maxLife: 0.34,
          });
          this.spawnBurst(bomb.x, bomb.y, '#FB923C', 20, 'star');
          this.hitArea(bomb.x, bomb.y, bomb.radius, bomb.radius * 0.72, bomb.damage, true, 320, 0.55);
          this.checkBarrelHit(bomb.x, bomb.y, bomb.radius, bomb.damage);
          this.addShake(7, 0.16);
          this.zoomScale = Math.max(this.zoomScale, 1.035);
          rpgAudio.playCrit(this.combo);
          return false;
        }
        return true;
      });
    }

    // Passive MP & HP regen (T4 set / Mage passive)
    this.save.mp = Math.min(this.stats.maxMp, this.save.mp + ((this.map.isTown ? 12 : 3.2) + this.stats.mpRegenBonus) * dt);
    if (!this.map.isTown && this.stats.hpRegenBonus > 0 && this.save.hp > 0 && this.save.hp < this.stats.maxHp) {
      this.save.hp = Math.min(this.stats.maxHp, this.save.hp + this.stats.hpRegenBonus * dt);
    }

    // Jump Quest countdown
    if (this.map.isJumpQuest) {
      this.bonusTimeLeft = Math.max(0, this.bonusTimeLeft - dt);
      if (this.bonusTimeLeft <= 0) {
        this.showToast('时间到！可再挑战云端跳跳乐秘境', 'amber');
        this.enterTown();
        return;
      }
    }

    // Bonus room countdown
    if (this.map.isBonusRoom) {
      this.bonusTimeLeft = Math.max(0, this.bonusTimeLeft - dt);
      if (this.bonusTimeLeft <= 0) {
        this.exitBonusRoom(false);
        return;
      }
      if (this.monsters.length < 4) {
        this.spawnRespawnTimer -= dt;
        if (this.spawnRespawnTimer <= 0) {
          this.spawnRespawnTimer = 1.4;
          const idx = Math.floor(Math.random() * this.map.monsterSpawns.length);
          const sp = this.map.monsterSpawns[idx];
          const arch = BIOMES.bonus.monsters[Math.floor(Math.random() * BIOMES.bonus.monsters.length)];
          const gm = this.createMonsterEntity(arch, sp.x, sp.y, sp.platformIndex, false);
          gm.isGolden = true;
          gm.isChest = arch.id === 'b-m3';
          gm.coinReward = Math.round(gm.coinReward * 2.5);
          gm.expReward = Math.round(gm.expReward * 1.8);
          this.monsters.push(gm);
        }
      }
    }

    // Trigger hidden bonus room portal in regular stages
    if (
      !this.map.isTown &&
      !this.map.isBossStage &&
      !this.map.isBonusRoom &&
      !this.map.isJumpQuest &&
      !this.map.isTowerFloor &&
      !this.bonusPortalSpawned &&
      !this.bonusRoomEntered &&
      (this.kills >= Math.min(4, Math.ceil(this.map.killGoal * 0.4)) || this.combo >= 6)
    ) {
      this.spawnBonusRoomPortal();
    }

    // Maintain healthy monster density in hunting & tower maps
    if (!this.map.isTown && !this.map.isBossStage && !this.map.isBonusRoom && !this.map.isJumpQuest && this.monsters.length < 7) {
      this.spawnRespawnTimer -= dt;
      if (this.spawnRespawnTimer <= 0) {
        this.spawnRespawnTimer = 2.0;
        const idx = Math.floor(Math.random() * this.map.monsterSpawns.length);
        this.spawnRegularMonster(idx);
      }
    }

    // Energy-gated Awakening challenge (P0: 80% action / 20% highlight vocab!)
    if (
      !this.map.isTown &&
      !this.map.isJumpQuest &&
      !this.map.isBonusRoom &&
      !this.bossShield.active &&
      !this.activeChallenge &&
      this.resonanceCharge >= 100
    ) {
      this.challengeCooldown -= dt;
      if (this.challengeCooldown <= 0) {
        this.challengeCooldown = 0.4;
        if (this.map.isBossStage) {
          const ch = this.createWordChallenge(false);
          if (ch) {
            this.activeChallenge = ch;
            this.showToast('⚡ 星落觉醒已满能！按 1/2/3 释放觉醒技', 'sky');
          }
        } else {
          this.assignResonanceTarget();
        }
      }
    }

    // Periodic save flush
    this.lastHudSavePersist += dt;
    if (this.saveDirty && this.lastHudSavePersist > 2.5) {
      this.lastHudSavePersist = 0;
      this.persistNow();
    }

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.08) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    const job = JOBS[this.save.job];

    // Cooldowns
    p.attackCooldown = Math.max(0, p.attackCooldown - dt);
    p.attackTimer = Math.max(0, p.attackTimer - dt);
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.hurtTimer = Math.max(0, p.hurtTimer - dt);
    p.dropThroughTimer = Math.max(0, p.dropThroughTimer - dt);
    p.shieldBuffTimer = Math.max(0, p.shieldBuffTimer - dt);
    if (p.feverTimer > 0) {
      p.feverTimer = Math.max(0, p.feverTimer - dt);
      if (p.feverTimer === 0) this.save.fever = 0;
      else this.save.fever = Math.round((p.feverTimer / FEVER_DURATION) * 100);
    }

    p.skillCooldowns.X = Math.max(0, p.skillCooldowns.X - dt);
    p.skillCooldowns.C = Math.max(0, p.skillCooldowns.C - dt);
    p.skillCooldowns.V = Math.max(0, p.skillCooldowns.V - dt);
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    p.dashTimer = Math.max(0, p.dashTimer - dt);
    p.petSkillCooldown = Math.max(0, p.petSkillCooldown - dt);
    p.critBuffTimer = Math.max(0, p.critBuffTimer - dt);
    p.blinkTrail = p.blinkTrail.filter((t) => {
      t.life -= dt;
      return t.life > 0;
    });

    const jumpJustPressed = this.input.jump && !this.prevJump;
    const attackPressed = this.input.attack;
    const skillXJust = this.input.skillX && !this.prevSkillX;
    const skillCJust = this.input.skillC && !this.prevSkillC;
    const skillVJust = this.input.skillV && !this.prevSkillV;
    const dashJust = this.input.dash && !this.prevDash;
    const petSkillJust = this.input.petSkill && !this.prevPetSkill;
    this.prevJump = this.input.jump;
    this.prevAttack = this.input.attack;
    this.prevSkillX = this.input.skillX;
    this.prevSkillC = this.input.skillC;
    this.prevSkillV = this.input.skillV;
    this.prevDash = this.input.dash;
    this.prevPetSkill = this.input.petSkill;

    // Ladder / rope detection
    const nearLadder = this.map.ladders.find(
      (l) => Math.abs(p.x - l.x) < 26 && p.y >= l.yTop - 8 && p.y <= l.yBottom + 14,
    );

    if (!p.climbing && nearLadder && (this.input.up || (this.input.down && p.y < nearLadder.yBottom - 10))) {
      p.climbing = true;
      p.climbLadderId = nearLadder.id;
      p.x = nearLadder.x;
      p.vx = 0;
      p.vy = 0;
      p.jumpsUsed = 0;
    }

    if (p.climbing) {
      const lad = this.map.ladders.find((l) => l.id === p.climbLadderId);
      if (!lad) {
        p.climbing = false;
      } else {
        p.x = lad.x;
        p.vx = 0;
        const climbSpeed = 240;
        if (this.input.up) p.vy = -climbSpeed;
        else if (this.input.down) p.vy = climbSpeed;
        else p.vy = 0;
        p.y += p.vy * dt;
        p.walkCycle += Math.abs(p.vy) * dt * 0.05;

        if (p.y <= lad.yTop) {
          p.y = lad.yTop;
          p.climbing = false;
          p.grounded = true;
          p.vy = 0;
        } else if (p.y >= lad.yBottom) {
          p.y = lad.yBottom;
          p.climbing = false;
          p.grounded = true;
          p.vy = 0;
        }
        if (jumpJustPressed) {
          p.climbing = false;
          p.vy = -job.jumpVel * 0.85;
          p.jumpsUsed = 1;
          if (this.input.left) p.vx = -this.stats.moveSpeed;
          if (this.input.right) p.vx = this.stats.moveSpeed;
          rpgAudio.playJump();
        }
      }
    } else {
      // Horizontal movement (boosted by Fever, Word Streak >= 3 & Run Haste buffs)
      const hasteMul = 1 + (this.runBuffs.speed ?? 0) * 0.18;
      const speedMul = (p.feverTimer > 0 ? 1.24 : 1) * (this.wordStreak >= 3 ? 1.15 : 1) * hasteMul;
      const moveDir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
      if (moveDir !== 0) {
        p.facing = moveDir as 1 | -1;
        const targetVx = moveDir * this.stats.moveSpeed * speedMul;
        const accel = p.grounded ? 18 : 11;
        p.vx += (targetVx - p.vx) * Math.min(1, accel * dt);
        if (p.grounded) p.walkCycle += Math.abs(p.vx) * dt * 0.042;
      } else {
        const friction = p.grounded ? 16 : 4;
        p.vx += (0 - p.vx) * Math.min(1, friction * dt);
        if (Math.abs(p.vx) < 8) p.vx = 0;
      }

      // Coyote time & jump buffering
      if (p.grounded) {
        p.coyoteTimer = COYOTE_TIME;
        p.jumpsUsed = 0;
      } else {
        p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
      }

      if (jumpJustPressed) {
        // Drop through one-way platform
        if (this.input.down && p.grounded && p.y < this.map.groundY - 12) {
          p.dropThroughTimer = 0.24;
          p.grounded = false;
          p.y += 4;
          p.vy = 110;
        } else {
          p.jumpBufferTimer = JUMP_BUFFER;
        }
      } else {
        p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
      }

      if (p.jumpBufferTimer > 0) {
        if (p.coyoteTimer > 0) {
          p.vy = -job.jumpVel;
          p.grounded = false;
          p.coyoteTimer = 0;
          p.jumpBufferTimer = 0;
          p.jumpsUsed = 1;
          rpgAudio.playJump();
          this.spawnBurst(p.x, p.y, '#E2E8F0', 6, 'circle');
          if (this.tutorialActive && this.tutorialStep === 'move_jump') {
            this.tutorialJumped = true;
          }
        } else if (job.doubleJump && p.jumpsUsed < job.mobility.maxJumps) {
          p.vy = -job.jumpVel * (this.save.job === 'thief' && p.jumpsUsed === 2 ? 0.88 : 0.92);
          p.jumpBufferTimer = 0;
          p.jumpsUsed += 1;
          rpgAudio.playDoubleJump();
          this.spawnBurst(p.x, p.y - 6, job.accentColor, 10, 'star');
          p.blinkTrail.push({ x: p.x, y: p.y, life: 0.24 });

          // Archer air trait: double jump fires two feather darts downward!
          if (this.save.job === 'archer' && !this.map.isTown) {
            for (const vxOff of [-120, 120]) {
              this.projectiles.push({
                id: this.nextEntityId++,
                fromPlayer: true,
                kind: 'feather',
                x: p.x,
                y: p.y - 12,
                vx: p.facing * 90 + vxOff,
                vy: 560,
                radius: 9,
                damage: Math.round(this.stats.atk * 0.72),
                isCrit: Math.random() < this.stats.critRate,
                pierce: 1 + this.stats.extraPierce,
                hitIds: new Set(),
                life: 0.55,
                maxLife: 0.55,
                color: '#86EFAC',
                rotation: Math.PI / 2,
              });
            }
          }
        }
      }

      // Gravity (Mage slow-fall while holding Jump!)
      const isMageFloat = this.save.job === 'mage' && !p.grounded && p.vy > 0 && this.input.jump;
      const gravityMul = isMageFloat ? 0.26 : 1;
      const maxFallNow = isMageFloat ? 140 : MAX_FALL;
      p.vy = Math.min(maxFallNow, p.vy + GRAVITY * gravityMul * dt);
      const prevY = p.y;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.x = clamp(p.x, 34, this.map.width - 34);
      if (this.tutorialActive && this.tutorialStep === 'move_jump') {
        if (Math.abs(p.x - this.tutorialStartX) >= 65) {
          this.tutorialMoved = true;
        }
        if (this.tutorialMoved && this.tutorialJumped) {
          if (this.map.isTown) {
            this.showToast('👉 向右走进「冒险光门」按 F，或点左侧按钮一键出发！', 'gold');
            this.setTutorialStep('enter_stage');
          } else {
            this.setTutorialStep('attack');
          }
        }
      }
      if (isMageFloat && Math.random() < 0.35) {
        this.particles.push({
          x: p.x + (Math.random() - 0.5) * 20,
          y: p.y - 6,
          vx: (Math.random() - 0.5) * 30,
          vy: 40,
          size: 3.5,
          color: '#7DD3FC',
          alpha: 0.85,
          life: 0.28,
          maxLife: 0.28,
          gravity: 0,
          shape: 'star',
        });
      }

      // Wind zones (updraft columns!)
      if (this.map.windZones) {
        for (const wz of this.map.windZones) {
          if (p.x >= wz.x && p.x <= wz.x + wz.w && p.y >= wz.y && p.y - p.h <= wz.y + wz.h) {
            p.vy = Math.max(-440, p.vy - wz.lift * dt);
            p.grounded = false;
            p.jumpsUsed = Math.min(p.jumpsUsed, 1);
          }
        }
      }

      // Platform landing (+ moving platform carry + hard landing dust puff!)
      const wasGrounded = p.grounded;
      const landingVy = p.vy;
      p.grounded = false;
      for (const plat of this.map.platforms) {
        if (p.x + p.w * 0.35 > plat.x && p.x - p.w * 0.35 < plat.x + plat.w) {
          if (plat.oneWay && p.dropThroughTimer > 0) continue;
          if (p.vy >= 0 && prevY <= plat.y + 14 && p.y >= plat.y - (plat.dy ?? 0)) {
            p.y = plat.y;
            p.x = clamp(p.x + (plat.dx ?? 0), 34, this.map.width - 34);
            p.vy = 0;
            p.grounded = true;
            break;
          }
        }
      }

      // Bounce pads (spring mushrooms!)
      if (this.map.bouncePads && p.vy >= 0) {
        for (const pad of this.map.bouncePads) {
          if (
            Math.abs(p.x - pad.x) < pad.w * 0.56 &&
            prevY <= pad.y + 12 &&
            p.y >= pad.y - 26
          ) {
            p.y = pad.y - 24;
            p.vy = -pad.power;
            p.grounded = false;
            p.jumpsUsed = 1;
            pad.bounceAnim = 1;
            rpgAudio.playDoubleJump();
            this.spawnBurst(pad.x, pad.y - 18, '#FDE047', 12, 'star');
            break;
          }
        }
      }

      if (p.y > this.map.groundY) {
        p.y = this.map.groundY;
        p.vy = 0;
        p.grounded = true;
      }

      if (!wasGrounded && p.grounded && landingVy > 260) {
        rpgAudio.playLanding();
        this.spawnBurst(p.x, p.y - 4, '#E7E5E4', landingVy > 520 ? 10 : 6, 'smoke' as 'star');
        // V2.0 Plunge Slam impact shockwave!
        if (p.plunging) {
          p.plunging = false;
          const slamDmg = Math.round(this.stats.atk * 2.0 * (1 + (this.runBuffs.atk ?? 0) * 0.2));
          this.slashes.push({
            x: p.x,
            y: p.y - 12,
            facing: p.facing,
            radius: 170,
            color: '#FACC15',
            accent: '#FFFFFF',
            kind: 'shockwave',
            life: 0.34,
            maxLife: 0.34,
          });
          this.hitArea(p.x, p.y - 24, 180, 90, slamDmg, true, 320, 0.85);
          this.checkBarrelHit(p.x, p.y - 24, 180, slamDmg);
          this.spawnFloatText(p.x, p.y - 78, 'PLUNGE SLAM!', '#FEF08A', '#78350F', 20, true);
          this.addShake(8, 0.18);
          this.zoomScale = Math.max(this.zoomScale, 1.04);
          this.hitstopTimer = Math.max(this.hitstopTimer, 0.045);
        }
      }
    }

    // Mobility Skill (Shift / L)
    if (dashJust && !p.climbing) {
      this.performMobilityDash();
    }

    // Pet Active Skill (G)
    if (petSkillJust) {
      this.triggerPetSkill();
    }

    // Basic Attack
    if ((attackPressed || this.prevAttack) && p.attackCooldown <= 0 && !p.climbing) {
      this.performBasicAttack();
    }

    // Skills
    if (!p.climbing) {
      if (skillXJust) this.performSkill('X');
      if (skillCJust) this.performSkill('C');
      if (skillVJust) this.performSkill('V');
    }
  }

  private performMobilityDash(): void {
    const p = this.player;
    const job = JOBS[this.save.job];
    if (p.dashCooldown > 0) return;

    p.dashCooldown = job.mobility.cooldown * this.stats.dashCdMul;
    p.dashTimer = 0.22;
    if (this.tutorialActive && this.tutorialStep === 'dash') {
      this.setTutorialStep('kill');
    }
    // V2.0 Dash Cancel: dashing resets basic attack recovery/cooldown!
    p.attackCooldown = 0;
    p.attackTimer = 0;
    p.plunging = false;
    if (this.stats.dashCritGuaranteed) {
      p.dashCritReady = true;
    }
    const startX = p.x;
    const startY = p.y;
    // V2.5 Dash Bomb mechanic card
    if ((this.runBuffs.bomb ?? 0) > 0 && !this.map.isTown) {
      this.delayedBombs.push({
        id: this.nextEntityId++,
        x: startX,
        y: startY - 18,
        timer: 0.9,
        maxTimer: 0.9,
        damage: Math.round(this.stats.atk * (2.2 + ((this.runBuffs.bomb ?? 1) - 1) * 0.6)),
        radius: 150,
      });
    }

    if (this.save.job === 'warrior') {
      // 重盾冲锋: bash forward, knock back enemies & gain shield!
      rpgAudio.playSlash();
      p.shieldBuffTimer = Math.max(p.shieldBuffTimer, 2.2 + this.stats.shieldDurBonus);
      p.invulnTimer = Math.max(p.invulnTimer, 0.32);
      p.x = clamp(p.x + p.facing * 150, 40, this.map.width - 40);
      p.vx = p.facing * 240;
      p.blinkTrail.push({ x: startX, y: startY, life: 0.28 }, { x: (startX + p.x) * 0.5, y: p.y, life: 0.24 });
      this.slashes.push({ x: p.x, y: p.y - 28, facing: p.facing, radius: 110, color: '#F59E0B', accent: '#FEF08A', kind: 'thrust', life: 0.24, maxLife: 0.24 });
      this.hitArea((startX + p.x) * 0.5, p.y - 30, 120, 74, Math.round(this.stats.atk * 1.4), true, 360, 0.45);
      this.spawnFloatText(p.x, p.y - 76, '重盾冲锋!', '#FDE68A', '#78350F', 16, false);
    } else if (this.save.job === 'mage') {
      // 星界瞬步: blink forward or upward if holding Up
      rpgAudio.playPortal();
      p.invulnTimer = Math.max(p.invulnTimer, 0.42);
      p.blinkTrail.push({ x: startX, y: startY, life: 0.36 });
      if (this.input.up) {
        p.y = Math.max(120, p.y - 165);
        p.vy = -120;
      } else {
        p.x = clamp(p.x + p.facing * 215, 40, this.map.width - 40);
      }
      this.spawnBurst(startX, startY - 30, '#7DD3FC', 10, 'star');
      this.spawnBurst(p.x, p.y - 30, '#A78BFA', 14, 'star');
    } else if (this.save.job === 'archer') {
      // 风翼翻滚: nimble roll forward with crit buff
      rpgAudio.playDoubleJump();
      p.invulnTimer = Math.max(p.invulnTimer, 0.38);
      p.critBuffTimer = 2.4;
      p.x = clamp(p.x + p.facing * 175, 40, this.map.width - 40);
      p.vx = p.facing * 260;
      p.blinkTrail.push({ x: startX, y: startY, life: 0.28 }, { x: (startX + p.x) * 0.5, y: p.y, life: 0.22 });
      this.spawnBurst(p.x, p.y - 20, '#34D399', 10, 'circle');
      this.spawnFloatText(p.x, p.y - 76, '暴击提升!', '#86EFAC', '#064E3B', 15, false);
    } else {
      // 暗影疾闪: ultra-fast shadow step passing through foes
      rpgAudio.playStar();
      p.invulnTimer = Math.max(p.invulnTimer, 0.4);
      p.x = clamp(p.x + p.facing * 225, 40, this.map.width - 40);
      p.blinkTrail.push(
        { x: startX, y: startY, life: 0.34 },
        { x: startX + (p.x - startX) * 0.35, y: p.y, life: 0.3 },
        { x: startX + (p.x - startX) * 0.7, y: p.y, life: 0.26 },
      );
      this.slashes.push({ x: (startX + p.x) * 0.5, y: p.y - 28, facing: p.facing, radius: 110, color: '#E879F9', accent: '#FFFFFF', kind: 'cross', life: 0.22, maxLife: 0.22 });
      this.hitArea((startX + p.x) * 0.5, p.y - 30, 125, 68, Math.round(this.stats.atk * 1.1), Math.random() < this.stats.critRate + 0.25, 160);
    }
    this.emitHud();
  }

  private spawnBonusRoomPortal(): void {
    this.bonusPortalSpawned = true;
    const upper = this.map.platforms.find((pt) => pt.y < this.map.groundY - 120) ?? this.map.platforms[1];
    const px = upper ? upper.x + upper.w * 0.5 : this.map.width * 0.5;
    const py = upper ? upper.y : this.map.groundY;
    this.map.portals.push({
      id: 'p-secret-bonus',
      x: px,
      y: py,
      label: '✨ 星穹秘境',
      sublabel: '隐藏奖励房 · 按 F 进入',
      target: 'bonus-room',
      color: '#FDE047',
    });
    rpgAudio.playResonanceBurst();
    this.spawnBurst(px, py - 40, '#FDE047', 26, 'star');
    this.showToast('✨ 隐藏奖励房「星穹秘境」光门开启！快去上方平台进入', 'gold');
  }

  private performBasicAttack(): void {
    const p = this.player;
    const job = JOBS[this.save.job];
    const feverMul = p.feverTimer > 0 ? 1.55 : 1;
    const streakDmgMul = this.wordStreak >= 5 ? 1.22 : 1;
    const streakAtkCdMul = this.wordStreak >= 3 ? 0.86 : 1;
    const streakPierce = this.wordStreak >= 5 ? 1 : 0;
    const hasteMul = 1 + (this.runBuffs.speed ?? 0) * 0.18;
    const buffAtkMul = 1 + (this.runBuffs.atk ?? 0) * 0.2;
    const buffCritBonus = (this.runBuffs.crit ?? 0) * 0.18;
    p.attackCooldown = (job.attackCooldown * (p.feverTimer > 0 ? 0.72 : 1) * streakAtkCdMul) / hasteMul;
    p.attackDuration = Math.min(0.24, p.attackCooldown * 0.9);
    p.attackTimer = p.attackDuration;
    p.attackComboStep = (p.attackComboStep + 1) % 3;
    if (this.tutorialActive && this.tutorialStep === 'attack') {
      this.setTutorialStep('dash');
    }

    const dmg = Math.round(this.stats.atk * (1 + p.attackComboStep * 0.08) * feverMul * streakDmgMul * buffAtkMul);
    let isCrit = Math.random() < this.stats.critRate + buffCritBonus + (p.feverTimer > 0 ? 0.25 : 0) + (p.critBuffTimer > 0 ? 0.28 : 0);
    if (p.dashCritReady) {
      isCrit = true;
      p.dashCritReady = false;
    }

    // V2.0 Plunge Slam (airborne ↓ + J/Z)
    if (!p.grounded && this.input.down && !p.plunging) {
      p.plunging = true;
      p.vy = 860;
      p.vx *= 0.25;
      p.attackCooldown = 0.35;
      this.slashes.push({
        x: p.x,
        y: p.y - 20,
        facing: p.facing,
        radius: 90,
        color: '#FACC15',
        accent: '#FFFFFF',
        kind: 'thrust',
        life: 0.22,
        maxLife: 0.22,
      });
      return;
    }

    // V2.0 Launcher (grounded ↑ + J/Z) launches regular monsters upward!
    if (p.grounded && this.input.up && !this.map.isTown) {
      rpgAudio.playSlash();
      this.slashes.push({
        x: p.x + p.facing * 24,
        y: p.y - 52,
        facing: p.facing,
        radius: 118,
        color: '#38BDF8',
        accent: '#FEF08A',
        kind: 'arc',
        life: 0.24,
        maxLife: 0.24,
      });
      const cx = p.x + p.facing * 52;
      const cy = p.y - 44;
      for (const m of this.monsters) {
        if (m.hp <= 0) continue;
        if (Math.abs(m.x - cx) <= 102 + m.w * 0.5 && Math.abs(m.y - m.h * 0.5 - cy) <= 92 + m.h * 0.5) {
          this.damageMonster(m, Math.round(dmg * 1.15), isCrit, p.facing * 90, 0.55);
          if (!m.isBoss) {
            m.vy = -490;
            m.y = Math.min(m.y, m.groundY - 12);
          }
        }
      }
      this.checkBarrelHit(cx, cy, 110, dmg);
      this.spawnFloatText(p.x, p.y - 84, 'LAUNCH!', '#7DD3FC', '#082F49', 16, false);
      return;
    }

    // V2.5 Mechanic Cards: Homing Feather & Mirror Echo Wave
    if ((this.runBuffs.feather ?? 0) > 0 && !this.map.isTown) {
      this.projectiles.push({
        id: this.nextEntityId++,
        fromPlayer: true,
        kind: 'feather',
        x: p.x,
        y: p.y - 44,
        vx: p.facing * 420,
        vy: -160,
        radius: 9,
        damage: Math.round(dmg * (0.55 + ((this.runBuffs.feather ?? 1) - 1) * 0.2)),
        isCrit: false,
        pierce: 1,
        hitIds: new Set(),
        life: 1.4,
        maxLife: 1.4,
        color: '#5EEAD4',
        rotation: 0,
      });
    }
    if ((this.runBuffs.echo ?? 0) > 0 && this.combo >= 24 && !this.map.isTown) {
      this.projectiles.push({
        id: this.nextEntityId++,
        fromPlayer: true,
        kind: 'wave',
        x: p.x + p.facing * 32,
        y: p.y - 32,
        vx: p.facing * 640,
        vy: 0,
        radius: 22,
        damage: Math.round(dmg * 0.9),
        isCrit: true,
        pierce: 4,
        hitIds: new Set(),
        life: 0.55,
        maxLife: 0.55,
        color: '#E879F9',
        rotation: p.facing === 1 ? 0 : Math.PI,
      });
    }

    if (this.save.job === 'warrior') {
      rpgAudio.playSlash();
      this.slashes.push({
        x: p.x + p.facing * 26,
        y: p.y - 30,
        facing: p.facing,
        radius: p.feverTimer > 0 ? 128 : 104,
        color: job.primaryColor,
        accent: job.accentColor,
        kind: p.attackComboStep === 2 ? 'thrust' : 'arc',
        life: 0.2,
        maxLife: 0.2,
      });
      this.hitArea(p.x + p.facing * 56, p.y - 30, 96, 72, dmg, isCrit, 240);
      this.checkBarrelHit(p.x + p.facing * 56, p.y - 30, 96, dmg);
      this.checkOrbSlashHit(p.x + p.facing * 56, p.y - 30, 88);
    } else if (this.save.job === 'mage') {
      rpgAudio.playMagic();
      this.projectiles.push({
        id: this.nextEntityId++,
        fromPlayer: true,
        kind: 'bolt',
        x: p.x + p.facing * 28,
        y: p.y - 32,
        vx: p.facing * 590,
        vy: 0,
        radius: p.feverTimer > 0 ? 16 : 12,
        damage: dmg,
        isCrit,
        pierce: (p.feverTimer > 0 ? 3 : 1) + this.stats.extraPierce + streakPierce,
        hitIds: new Set(),
        life: 0.72,
        maxLife: 0.72,
        color: job.accentColor,
        rotation: 0,
      });
    } else if (this.save.job === 'archer') {
      rpgAudio.playArrow();
      const count = p.feverTimer > 0 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        this.projectiles.push({
          id: this.nextEntityId++,
          fromPlayer: true,
          kind: 'arrow',
          x: p.x + p.facing * 24,
          y: p.y - 32 + (i === 1 ? -10 : 0),
          vx: p.facing * 760,
          vy: 0,
          radius: 9,
          damage: dmg,
          isCrit,
          pierce: 1 + this.stats.extraPierce + streakPierce,
          hitIds: new Set(),
          life: 0.65,
          maxLife: 0.65,
          color: job.accentColor,
          rotation: p.facing === 1 ? 0 : Math.PI,
        });
      }
    } else {
      // Thief throws spinning star
      rpgAudio.playStar();
      this.projectiles.push({
        id: this.nextEntityId++,
        fromPlayer: true,
        kind: 'star',
        x: p.x + p.facing * 24,
        y: p.y - 30,
        vx: p.facing * 680,
        vy: 0,
        radius: 10,
        damage: dmg,
        isCrit,
        pierce: (p.feverTimer > 0 ? 2 : 1) + this.stats.extraPierce + streakPierce,
        hitIds: new Set(),
        life: 0.56,
        maxLife: 0.56,
        color: job.accentColor,
        rotation: 0,
      });
    }
  }

  private performSkill(key: 'X' | 'C' | 'V'): void {
    const p = this.player;
    const job = JOBS[this.save.job];
    const skill = job.skills.find((s) => s.key === key);
    if (!skill) return;

    if (this.save.jobTier < skill.minTier) {
      this.showToast(`达到 5 级并二转后解锁「${skill.name}」`, 'amber');
      return;
    }
    const skillLv = getSkillLevel(this.save, skill.id);
    const mpCost = Math.max(6, skill.mpCost - Math.floor((skillLv - 1) / 2));
    if (p.skillCooldowns[key] > 0) return;
    if (this.save.mp < mpCost) {
      this.showToast('法力值不足，按 E 使用蓝药！', 'sky');
      return;
    }

    this.save.mp -= mpCost;
    if (this.tutorialActive && this.tutorialStep === 'attack') {
      this.setTutorialStep('dash');
    }
    const lvCdMul = Math.max(0.75, 1 - (skillLv - 1) * 0.05);
    const streakCdMul = this.wordStreak >= 8 ? 0.85 : 1;
    p.skillCooldowns[key] = skill.cooldown * this.stats.skillCdMul * lvCdMul * streakCdMul;
    p.attackTimer = 0.28;
    const feverMul = p.feverTimer > 0 ? 1.6 : 1;
    const streakDmgMul = this.wordStreak >= 5 ? 1.22 : 1;
    const lvDmgMul = 1 + (skillLv - 1) * 0.2;
    const base = this.stats.atk * feverMul * lvDmgMul * streakDmgMul;
    // V2.5 V-key Ultimate English Flash Banner!
    if (key === 'V') {
      const ultWord = this.nextVocabItem();
      this.ultBannerTimer = 0.95;
      this.ultBannerData = {
        word: ultWord ? ultWord.word.toUpperCase() : 'INEVITABLE',
        meaning: ultWord ? shortMeaning(ultWord.meaning) : '不可阻挡',
        accent: job.accentColor,
      };
      this.zoomScale = Math.max(this.zoomScale, 1.06);
      this.screenFlashAlpha = Math.max(this.screenFlashAlpha, 0.28);
      this.screenFlashColor = job.accentColor;
    }

    if (this.save.job === 'warrior') {
      if (key === 'X') {
        rpgAudio.playSlash();
        this.slashes.push({ x: p.x + p.facing * 36, y: p.y - 34, facing: p.facing, radius: 155, color: '#F59E0B', accent: '#FEF08A', kind: 'arc', life: 0.28, maxLife: 0.28 });
        this.hitArea(p.x + p.facing * 80, p.y - 34, 150, 95, Math.round(base * 2.1), Math.random() < this.stats.critRate + 0.15, 340);
        this.addShake(5, 0.12);
      } else if (key === 'C') {
        rpgAudio.playSlash();
        p.shieldBuffTimer = 3.5 + this.stats.shieldDurBonus;
        this.slashes.push({ x: p.x, y: p.y - 30, facing: p.facing, radius: 150, color: '#FB7185', accent: '#FDE68A', kind: 'shockwave', life: 0.36, maxLife: 0.36 });
        this.hitArea(p.x, p.y - 30, 165, 95, Math.round(base * 2.4), true, 360);
        this.spawnFloatText(p.x, p.y - 78, '护盾展开', '#FDE68A', '#78350F', 16, false);
        this.addShake(7, 0.18);
      } else {
        rpgAudio.playResonanceBurst();
        this.slashes.push({ x: p.x + p.facing * 90, y: p.y - 20, facing: p.facing, radius: 220, color: '#FACC15', accent: '#FFFFFF', kind: 'pillar', life: 0.45, maxLife: 0.45 });
        this.hitArea(p.x + p.facing * 90, p.y - 60, 230, 170, Math.round(base * 3.8), true, 420, 1.5);
        this.addShake(11, 0.28);
      }
    } else if (this.save.job === 'mage') {
      if (key === 'X') {
        rpgAudio.playMagic();
        this.slashes.push({ x: p.x, y: p.y - 30, facing: p.facing, radius: 185, color: '#38BDF8', accent: '#E0F2FE', kind: 'shockwave', life: 0.38, maxLife: 0.38 });
        this.hitArea(p.x, p.y - 30, 195, 110, Math.round(base * 2.0), Math.random() < this.stats.critRate + 0.15, 220, 0.9);
      } else if (key === 'C') {
        rpgAudio.playPortal();
        const originX = p.x;
        p.blinkTrail.push({ x: p.x, y: p.y, life: 0.35 });
        p.x = clamp(p.x + p.facing * 210, 44, this.map.width - 44);
        p.invulnTimer = Math.max(p.invulnTimer, 0.45);
        this.projectiles.push({
          id: this.nextEntityId++,
          fromPlayer: true,
          kind: 'nova',
          x: originX,
          y: p.y - 32,
          vx: 0,
          vy: 0,
          radius: 90,
          damage: Math.round(base * 2.2),
          isCrit: true,
          pierce: 99,
          hitIds: new Set(),
          life: 0.45,
          maxLife: 0.45,
          color: '#A78BFA',
          rotation: 0,
        });
        this.spawnBurst(p.x, p.y - 30, '#7DD3FC', 16, 'star');
      } else {
        rpgAudio.playResonanceBurst();
        for (let i = -2; i <= 2; i++) {
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: true,
            kind: 'wave',
            x: clamp(p.x + p.facing * 120 + i * 110, 40, this.map.width - 40),
            y: p.y - 260 - Math.abs(i) * 40,
            vx: p.facing * 160,
            vy: 640,
            radius: 32,
            damage: Math.round(base * 3.1),
            isCrit: true,
            pierce: 99,
            hitIds: new Set(),
            life: 0.9,
            maxLife: 0.9,
            color: '#60A5FA',
            rotation: 0,
          });
        }
        this.addShake(10, 0.25);
      }
    } else if (this.save.job === 'archer') {
      if (key === 'X') {
        rpgAudio.playArrow();
        for (const vy of [-130, 0, 130]) {
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: true,
            kind: 'arrow',
            x: p.x + p.facing * 26,
            y: p.y - 32,
            vx: p.facing * 790,
            vy,
            radius: 10,
            damage: Math.round(base * 1.45),
            isCrit: Math.random() < this.stats.critRate + 0.2,
            pierce: 2,
            hitIds: new Set(),
            life: 0.68,
            maxLife: 0.68,
            color: '#84CC16',
            rotation: Math.atan2(vy, p.facing * 790),
          });
        }
      } else if (key === 'C') {
        rpgAudio.playDoubleJump();
        p.vx = -p.facing * 390;
        p.vy = -410;
        p.grounded = false;
        this.projectiles.push({
          id: this.nextEntityId++,
          fromPlayer: true,
          kind: 'arrow',
          x: p.x + p.facing * 20,
          y: p.y - 32,
          vx: p.facing * 880,
          vy: 0,
          radius: 18,
          damage: Math.round(base * 2.5),
          isCrit: true,
          pierce: 6,
          hitIds: new Set(),
          life: 0.72,
          maxLife: 0.72,
          color: '#34D399',
          rotation: p.facing === 1 ? 0 : Math.PI,
        });
      } else {
        rpgAudio.playResonanceBurst();
        for (let i = 0; i < 9; i++) {
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: true,
            kind: 'arrow',
            x: clamp(p.x + p.facing * (70 + i * 52), 40, this.map.width - 40),
            y: p.y - 260 - (i % 3) * 55,
            vx: p.facing * 120,
            vy: 690,
            radius: 12,
            damage: Math.round(base * 1.8),
            isCrit: true,
            pierce: 2,
            hitIds: new Set(),
            life: 0.85,
            maxLife: 0.85,
            color: '#FACC15',
            rotation: Math.PI / 2 - p.facing * 0.16,
          });
        }
        this.addShake(8, 0.22);
      }
    } else {
      // Thief
      if (key === 'X') {
        rpgAudio.playStar();
        for (let i = 0; i < 2; i++) {
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: true,
            kind: 'star',
            x: p.x + p.facing * (20 + i * 18),
            y: p.y - 34 + i * 10,
            vx: p.facing * 760,
            vy: 0,
            radius: 13,
            damage: Math.round(base * 1.5),
            isCrit: true,
            pierce: 3,
            hitIds: new Set(),
            life: 0.6,
            maxLife: 0.6,
            color: '#E879F9',
            rotation: 0,
          });
        }
      } else if (key === 'C') {
        rpgAudio.playSlash();
        const startX = p.x;
        p.blinkTrail.push({ x: p.x, y: p.y, life: 0.3 });
        p.x = clamp(p.x + p.facing * 240, 40, this.map.width - 40);
        p.invulnTimer = Math.max(p.invulnTimer, 0.45);
        this.slashes.push({ x: (startX + p.x) * 0.5, y: p.y - 30, facing: p.facing, radius: 140, color: '#FB7185', accent: '#FFFFFF', kind: 'cross', life: 0.28, maxLife: 0.28 });
        this.hitArea((startX + p.x) * 0.5, p.y - 30, 165, 80, Math.round(base * 2.6), true, 260);
      } else {
        rpgAudio.playResonanceBurst();
        for (let i = 0; i < 8; i++) {
          const ang = (Math.PI * 2 * i) / 8;
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: true,
            kind: 'star',
            x: p.x,
            y: p.y - 34,
            vx: Math.cos(ang) * 580,
            vy: Math.sin(ang) * 420,
            radius: 14,
            damage: Math.round(base * 2.4),
            isCrit: true,
            pierce: 4,
            hitIds: new Set(),
            life: 0.68,
            maxLife: 0.68,
            color: '#C084FC',
            rotation: ang,
          });
        }
        this.addShake(8, 0.2);
      }
    }
    this.emitHud();
  }

  private hitArea(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    damage: number,
    isCrit: boolean,
    knockback: number,
    stun = 0,
  ): void {
    for (const m of this.monsters) {
      if (m.hp <= 0) continue;
      if (Math.abs(m.x - cx) <= rx + m.w * 0.5 && Math.abs(m.y - m.h * 0.5 - cy) <= ry + m.h * 0.5) {
        this.damageMonster(m, damage, isCrit, Math.sign(m.x - this.player.x || this.player.facing) * knockback, stun);
      }
    }
  }

  private checkBarrelHit(cx: number, cy: number, radius: number, dmg: number): void {
    if (!this.map.barrels) return;
    for (const barrel of this.map.barrels) {
      if (barrel.exploded) continue;
      if (Math.hypot(barrel.x - cx, barrel.y - 22 - cy) <= radius + 24) {
        barrel.hp -= 1;
        barrel.hitFlash = 0.16;
        if (barrel.hp <= 0) {
          barrel.exploded = true;
          const boomDmg = Math.max(dmg * 2, Math.round(this.stats.atk * 2.6));
          this.slashes.push({
            x: barrel.x,
            y: barrel.y - 22,
            facing: 1,
            radius: 210,
            color: '#F97316',
            accent: '#FEF08A',
            kind: 'burst',
            life: 0.42,
            maxLife: 0.42,
          });
          this.spawnBurst(barrel.x, barrel.y - 22, '#FB923C', 32, 'star');
          this.spawnFloatText(barrel.x, barrel.y - 72, 'BOOM!', '#FEF08A', '#7C2D12', 26, true);
          this.addShake(11, 0.24);
          this.zoomScale = Math.max(this.zoomScale, 1.055);
          this.screenFlashAlpha = Math.max(this.screenFlashAlpha, 0.26);
          this.screenFlashColor = '#FDBA74';
          rpgAudio.playShieldBreak();
          this.hitArea(barrel.x, barrel.y - 22, 220, 140, boomDmg, true, 380, 0.9);
        } else {
          this.spawnBurst(barrel.x, barrel.y - 22, '#FDE047', 6, 'star');
        }
      }
    }
  }

  private getSynergyActive(): boolean {
    let mechCount = 0;
    for (const id of MECHANIC_BUFF_IDS) {
      if ((this.runBuffs[id] ?? 0) > 0) mechCount += 1;
    }
    return mechCount >= 2;
  }

  private damageMonster(m: MonsterEntity, rawDamage: number, isCrit: boolean, knockbackVx: number, stun = 0): void {
    if (m.hp <= 0) return;
    const synergyMul = this.getSynergyActive() && isCrit ? 1.25 : 1;
    let dmg = Math.round(rawDamage * (isCrit ? this.stats.critDamageMul * synergyMul : 1) * (0.92 + Math.random() * 0.16));
    if (m.eliteAffix === 'armored') {
      dmg = Math.max(1, Math.round(dmg * 0.72));
    }
    if (m.isBoss || m.eliteAffix || m.isBountyWord) {
      dmg = Math.round(dmg * (this.stats.bossDmgMul + (this.runBuffs.bossDmg ?? 0) * 0.3));
    }
    if (m.isBoss && this.bossShield.active) {
      dmg = Math.max(1, Math.round(dmg * 0.2));
    }
    if (m.isBoss && this.bossShield.breakStunTimer > 0) {
      dmg = Math.round(dmg * 1.55);
    }

    // Lifesteal on crit (Warrior passive / Relic / Affix / 8-streak / Run Buff!)
    const totalLifesteal = this.stats.lifestealOnCrit + (this.wordStreak >= 8 ? 4 : 0) + (this.runBuffs.lifesteal ?? 0) * 6;
    if (isCrit && totalLifesteal > 0 && this.save.hp < this.stats.maxHp) {
      this.save.hp = Math.min(this.stats.maxHp, this.save.hp + totalLifesteal);
    }

    m.hp -= dmg;
    m.hitFlash = 0.14;
    if (!m.isBoss) {
      m.knockbackTimer = 0.18;
      m.vx = knockbackVx;
    }
    if (stun > 0) m.stunTimer = Math.max(m.stunTimer, stun);

    this.combo += 1;
    this.comboTimer = 3.2;
    if (this.combo > this.stageMaxCombo) this.stageMaxCombo = this.combo;
    if (this.combo > (this.save.bestComboEver ?? 0)) this.save.bestComboEver = this.combo;
    this.bumpDailyProgress('combo', this.combo, true);

    if (isCrit) {
      if (!this.map.isTown && !this.activeChallenge && !this.bossShield.active) {
        const resMul = 1 + (this.runBuffs.cdr ?? 0) * 0.35;
        this.resonanceCharge = Math.min(100, this.resonanceCharge + 2.5 * resMul);
      }
      rpgAudio.playCrit(this.combo);
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.04);
      this.addShake(5.5, 0.1);
      if (m.isBoss) {
        this.screenFlashAlpha = Math.max(this.screenFlashAlpha, 0.14);
        this.screenFlashColor = '#FEF08A';
      }
      // V2.5 Arc Lightning mechanic card: chain zap up to 2 nearby enemies on crit!
      if ((this.runBuffs.chain ?? 0) > 0) {
        const chainDmg = Math.max(6, Math.round(this.stats.atk * (0.5 + ((this.runBuffs.chain ?? 1) - 1) * 0.2)));
        let zapped = 0;
        for (const other of this.monsters) {
          if (zapped >= 2) break;
          if (other.id !== m.id && other.hp > 0 && Math.hypot(other.x - m.x, other.y - m.y) < 220) {
            zapped += 1;
            other.hp -= chainDmg;
            other.hitFlash = 0.12;
            this.spawnBurst(other.x, other.y - other.h * 0.5, '#7DD3FC', 6, 'star');
            this.spawnFloatText(other.x, other.y - other.h - 14, `ARC ${chainDmg}`, '#7DD3FC', '#082F49', 14, false);
            if (other.hp <= 0) this.onMonsterDefeated(other, false);
          }
        }
      }
      // Set bonus critSplash AoE spark to nearby enemy
      if (this.stats.critSplash) {
        const splashDmg = Math.max(4, Math.round(dmg * 0.35));
        for (const other of this.monsters) {
          if (other.id !== m.id && other.hp > 0 && Math.hypot(other.x - m.x, other.y - m.y) < 120) {
            other.hp -= splashDmg;
            other.hitFlash = 0.1;
            this.spawnFloatText(other.x, other.y - other.h - 4, `${splashDmg}`, '#38BDF8', '#082F49', 14, false);
            if (other.hp <= 0) this.onMonsterDefeated(other, false);
          }
        }
      }
    } else {
      rpgAudio.playHit(this.combo);
    }

    this.spawnFloatText(
      m.x + (Math.random() - 0.5) * 18,
      m.y - m.h - 10,
      isCrit ? `${dmg}!` : `${dmg}`,
      isCrit ? '#FDE047' : '#FFFFFF',
      isCrit ? '#7C2D12' : '#0F172A',
      isCrit ? 24 : 18,
      isCrit,
    );
    this.spawnBurst(m.x, m.y - m.h * 0.5, isCrit ? '#FDE047' : '#F8FAFC', isCrit ? 12 : 6, 'spark' as 'star');

    // Boss Multi-Phase & Shield Check (Phase 2 @ 65%, Shield @ 60%, Phase 3 Enrage @ 30%)
    if (m.isBoss && m.hp > 0) {
      const ratio = m.hp / m.maxHp;
      if (ratio <= 0.65 && this.bossShield.phase === 1) {
        this.bossShield.phase = 2;
        rpgAudio.playBossPhase();
        this.screenFlashAlpha = Math.max(this.screenFlashAlpha, 0.28);
        this.screenFlashColor = '#FB923C';
        this.showToast(`⚠ ${m.archetype.name}进入二阶段：激光与落石预警开启！`, 'amber');
        this.addShake(9, 0.24);
      }
      if (ratio <= 0.3 && this.bossShield.phase < 3) {
        this.bossShield.phase = 3;
        this.bossShield.enraged = true;
        rpgAudio.playBossPhase();
        this.screenFlashAlpha = Math.max(this.screenFlashAlpha, 0.36);
        this.screenFlashColor = '#F43F5E';
        this.showToast(`🔥 ${m.archetype.name}狂暴三阶段！跳跃躲避地面冲击波！`, 'amber');
        this.addShake(12, 0.32);
      }
      if (!this.bossShield.active) {
        if (ratio <= 0.6 && !this.bossShield.triggeredAt60) {
          this.bossShield.triggeredAt60 = true;
          this.activateBossShield(m);
        } else if (ratio <= 0.3 && !this.bossShield.triggeredAt30) {
          this.bossShield.triggeredAt30 = true;
          this.activateBossShield(m);
        }
      }
    }

    if (m.hp <= 0) {
      this.onMonsterDefeated(m, false);
    }
  }

  private onMonsterDefeated(m: MonsterEntity, fromResonance: boolean): void {
    const expMul = (fromResonance ? 3 : 1) * (1 + this.stats.expBonus) * (this.player.feverTimer > 0 ? 1.35 : 1);
    const coinMul = (fromResonance ? 2 : 1) * (1 + this.stats.coinBonus);
    const expGain = Math.round(m.expReward * expMul);
    const coinGain = Math.round(m.coinReward * coinMul);

    this.save.totalKills += 1;
    if (this.tutorialActive && this.tutorialStep === 'kill') {
      this.setTutorialStep('word');
    }
    this.save.monsterKills[m.archetype.id] = (this.save.monsterKills[m.archetype.id] ?? 0) + 1;
    this.bumpDailyProgress('kills', 1);
    if (m.eliteAffix || m.isBountyWord) {
      this.save.elitesDefeated = (this.save.elitesDefeated ?? 0) + 1;
      this.bumpDailyProgress('elites', 1);
    }
    if (m.isBoss) {
      this.bumpDailyProgress('bosses', 1);
    }
    this.saveDirty = true;
    this.grantExp(expGain);

    // Charge Fever & Awakening Resonance gauges
    if (this.player.feverTimer <= 0) {
      const feverBuffMul = 1 + (this.runBuffs.fever ?? 0) * 0.4;
      const charge = Math.round((fromResonance ? 18 : 12) * this.stats.feverChargeMul * feverBuffMul);
      this.save.fever = Math.min(100, this.save.fever + charge);
      if (this.save.fever >= 100) {
        this.activateFever();
      }
    }
    if (!this.map.isTown && !this.bossShield.active && !this.activeChallenge) {
      const resMul = 1 + (this.runBuffs.cdr ?? 0) * 0.35;
      const resGain = (m.eliteAffix || m.isBountyWord ? 24 : 13) * resMul;
      this.resonanceCharge = Math.min(100, this.resonanceCharge + resGain);
    }

    // Drop enhancement scrolls & reforge stones
    if (m.isBountyWord) {
      this.drops.push({
        id: this.nextEntityId++,
        kind: 'scroll',
        x: m.x,
        y: m.y - 32,
        vx: (Math.random() - 0.5) * 120,
        vy: -320,
        value: 1,
        word: this.nextVocabItem() ?? undefined,
        life: 16,
        grounded: false,
        bobPhase: 0,
      });
      const mk = m.wordId ? this.save.mistakes?.[m.wordId] : undefined;
      const bountyTip = mk ? `BOUNTY ×3! ${m.wordText} · ${shortMeaning(mk.meaning)}` : 'BOUNTY ×3！掉落星辉卷';
      this.spawnFloatText(m.x, m.y - m.h - 46, bountyTip, '#FEF08A', '#581C87', 17, true);
      if (mk && m.wordText) {
        this.showToast(`悬赏斩杀 +星辉卷：${m.wordText} — ${shortMeaning(mk.meaning)}`, 'gold', m.wordText);
      }
    } else if (m.eliteAffix) {
      if (Math.random() < 0.55) {
        this.drops.push({
          id: this.nextEntityId++,
          kind: 'scroll',
          x: m.x,
          y: m.y - 30,
          vx: (Math.random() - 0.5) * 120,
          vy: -300,
          value: 1,
          word: this.nextVocabItem() ?? undefined,
          life: 16,
          grounded: false,
          bobPhase: 0,
        });
      }
      if (Math.random() < 0.35) {
        this.save.reforgeStones += 1;
        this.stageStonesGained += 1;
        this.spawnFloatText(m.x + 12, m.y - m.h - 26, '+1 洗练星石', '#C084FC', '#2E1065', 16, false);
      }
    }

    // Loot drops (with occasional stealth vocab micro-tags on gems!)
    const coinCount = m.isBoss ? 10 : fromResonance ? 4 : m.eliteAffix || m.isBountyWord ? 4 : 2;
    const perCoin = Math.max(4, Math.round(coinGain / coinCount));
    for (let i = 0; i < coinCount; i++) {
      const kind = i === 0 && m.isBoss ? 'chest' : Math.random() < 0.25 ? 'gem' : 'coin';
      const stealthWord =
        kind === 'gem' && i === 0 && Math.random() < 0.45 && this.stageWords.length > 0
          ? this.stageWords[Math.floor(Math.random() * this.stageWords.length)]
          : undefined;
      this.drops.push({
        id: this.nextEntityId++,
        kind,
        x: m.x + (Math.random() - 0.5) * 24,
        y: m.y - 24,
        vx: (Math.random() - 0.5) * 240,
        vy: -280 - Math.random() * 140,
        value: perCoin,
        word: stealthWord,
        life: 14,
        grounded: false,
        bobPhase: Math.random() * Math.PI * 2,
      });
    }
    if (Math.random() < 0.26 || fromResonance) {
      this.drops.push({
        id: this.nextEntityId++,
        kind: Math.random() < 0.55 ? 'hpOrb' : 'mpOrb',
        x: m.x,
        y: m.y - 20,
        vx: (Math.random() - 0.5) * 160,
        vy: -310,
        value: 28,
        life: 12,
        grounded: false,
        bobPhase: 0,
      });
    }

    this.spawnBurst(m.x, m.y - m.h * 0.5, fromResonance ? '#FDE047' : m.archetype.capColor, m.isBoss ? 42 : 16, 'star');
    if (fromResonance) {
      this.spawnFloatText(m.x, m.y - m.h - 32, '词汇共鸣×3经验!', '#FDE047', '#78350F', 20, true);
    }

    if (m.isBoss) {
      // Guaranteed scrolls/stones + Boss Soul Relic drop!
      const sGain = this.map.isTowerFloor ? 3 : 2;
      const stGain = this.map.isTowerFloor ? 2 : 1;
      this.save.starScrolls += sGain;
      this.save.reforgeStones += stGain;
      this.stageScrollsGained += sGain;
      this.stageStonesGained += stGain;
      const relicDef = this.map.isTowerFloor
        ? BOSS_RELICS.find((r) => !this.save.unlockedBossRelics.includes(r.id))
        : getBossRelicForContinent(this.map.continentId);
      if (relicDef && !this.save.unlockedBossRelics.includes(relicDef.id)) {
        this.save.unlockedBossRelics.push(relicDef.id);
        if (!this.save.activeBossRelicId) this.save.activeBossRelicId = relicDef.id;
        this.stageRelicDropped = relicDef.name;
        this.stats = computePlayerStats(this.save);
        this.showToast(`💎 掉落首领魂核：「${relicDef.name}」！`, 'gold');
      }
      this.kills = this.map.killGoal;
      this.resetBossShield();
      this.completeStage();
    } else if (this.map.isBonusRoom) {
      this.kills += 1;
      if (m.isChest) {
        this.save.starScrolls += 1;
        this.stageScrollsGained += 1;
        // Extra coin shower from treasure chest monsters!
        for (let c = 0; c < 6; c++) {
          this.drops.push({
            id: this.nextEntityId++,
            kind: c === 0 ? 'chest' : 'gem',
            x: m.x + (Math.random() - 0.5) * 32,
            y: m.y - 26,
            vx: (Math.random() - 0.5) * 280,
            vy: -320 - Math.random() * 140,
            value: Math.round(18 + this.map.stageNumber * 4),
            life: 16,
            grounded: false,
            bobPhase: Math.random() * Math.PI * 2,
          });
        }
        this.spawnFloatText(m.x, m.y - m.h - 24, '宝箱大爆发! +1卷', '#FDE047', '#451A03', 22, true);
      }
      if (m.isChest) {
        this.openChestGamble();
      }
      if (m.isResonanceTarget) {
        this.activeChallenge = null;
        this.challengeCooldown = 0.65;
      }
    } else {
      this.kills += 1;
      if (m.isResonanceTarget) {
        this.activeChallenge = null;
        this.challengeCooldown = 0.85;
      }
      if (!this.map.isBossStage && this.kills >= this.map.killGoal) {
        this.completeStage();
      } else if (
        !this.map.isBossStage &&
        !this.map.isBonusRoom &&
        this.kills >= this.nextBuffKillMilestone
      ) {
        this.nextBuffKillMilestone += 6;
        this.openRogueliteBuffChoice();
      }
    }
  }

  private activateFever(): void {
    this.player.feverTimer = FEVER_DURATION;
    this.save.fever = 100;
    rpgAudio.playResonanceBurst();
    this.addShake(9, 0.25);
    this.spawnBurst(this.player.x, this.player.y - 34, '#FDE047', 34, 'star');
    this.showToast('无双模式激活！10 秒内攻速暴击大幅飙升', 'gold');
  }

  private triggerResonanceBurst(word: VocabItem): void {
    const isStreakNova = this.wordStreak > 0 && this.wordStreak % 3 === 0;
    rpgAudio.playResonanceBurst();
    this.hitstopTimer = Math.max(this.hitstopTimer, isStreakNova ? 0.085 : 0.06);
    this.screenFlashAlpha = Math.max(this.screenFlashAlpha, isStreakNova ? 0.42 : 0.24);
    this.screenFlashColor = isStreakNova ? '#FEF08A' : '#BAE6FD';
    this.addShake(isStreakNova ? 14 : 11, isStreakNova ? 0.32 : 0.26);
    this.player.blinkTrail.push({ x: this.player.x, y: this.player.y, life: 0.42 });
    this.slashes.push({
      x: this.player.x,
      y: this.player.y - 30,
      facing: this.player.facing,
      radius: isStreakNova ? 460 : 340,
      color: isStreakNova ? '#F59E0B' : '#FACC15',
      accent: '#FFFFFF',
      kind: 'burst',
      life: 0.52,
      maxLife: 0.52,
    });
    this.spawnFloatText(
      this.player.x,
      this.player.y - 96,
      isStreakNova ? `星轨清辉 · ${this.wordStreak}连破!` : `${word.word} · 星落共鸣!`,
      '#FDE047',
      '#78350F',
      isStreakNova ? 27 : 24,
      true
    );

    // Hit nearby monsters with a crisp tactical Awakening Burst (rebalanced so combat stays king!)
    const targets = [...this.monsters].filter((m) => m.hp > 0);
    let pillarsDropped = 0;
    const damageMul = isStreakNova ? 2.6 : 2.0;
    for (const m of targets) {
      if (Math.abs(m.x - this.player.x) < (isStreakNova ? 680 : 500)) {
        if (pillarsDropped < (isStreakNova ? 5 : 3)) {
          this.slashes.push({
            x: m.x,
            y: m.y - 10,
            facing: 1,
            radius: m.isBoss ? 110 : 72,
            color: isStreakNova ? '#F59E0B' : '#38BDF8',
            accent: '#FEF9C3',
            kind: 'pillar',
            life: 0.44,
            maxLife: 0.44,
          });
          pillarsDropped += 1;
        }
        this.damageMonster(
          m,
          Math.round(this.stats.atk * damageMul * this.stats.resonanceBonusMul),
          true,
          Math.sign(m.x - this.player.x || 1) * 320,
          1.1,
        );
      }
    }

    // Charge Fever & modest sustain; reset Awakening charge for next action cycle!
    if (this.player.feverTimer <= 0) {
      this.save.fever = Math.min(100, this.save.fever + 20);
      if (this.save.fever >= 100) this.activateFever();
    }
    this.save.mp = Math.min(this.stats.maxMp, this.save.mp + 16);
    this.save.hp = Math.min(this.stats.maxHp, this.save.hp + 12);
    if (this.save.audio.autoSpeak) rpgAudio.speakWord(word.word);
    this.resonanceCharge = 0;
    this.activeChallenge = null;
    this.challengeCooldown = 1.6;
  }

  private activateBossShield(boss: MonsterEntity): void {
    const ch = this.createWordChallenge(true);
    if (!ch) return;
    this.bossShield.active = true;
    this.bossShield.wordChallenge = ch;
    this.bossShield.attackTimer = 2.8;
    this.activeChallenge = null;
    this.bossShield.orbs = ch.choices.map((choice, idx) => {
      const offsetX = (idx - 1) * 185;
      const baseX = clamp(boss.x + offsetX, 220, this.map.width - 220);
      const baseY = boss.y - 165 - (idx === 1 ? 45 : 0);
      return {
        id: this.nextEntityId++,
        label: choice.meaning,
        choiceIndex: idx,
        x: baseX,
        y: baseY,
        baseX,
        baseY,
        radius: 42,
        phase: idx * 2.1,
        hitFlash: 0,
      };
    });
    if (this.save.audio.autoSpeak) rpgAudio.speakWord(ch.word.word);
    rpgAudio.playShieldBreak();
    this.showToast(`首领开启符文盾！跳跃挥斩正确释义的符文球破盾`, 'gold', ch.word.word);
  }

  private breakBossShield(word: VocabItem): void {
    const boss = this.monsters.find((m) => m.isBoss && m.hp > 0);
    this.bossShield.active = false;
    this.bossShield.wordChallenge = null;
    this.bossShield.orbs = [];
    this.bossShield.telegraphs = [];
    this.bossShield.breakStunTimer = 4.8;
    // Clear enemy projectiles on satisfying shield break!
    this.projectiles = this.projectiles.filter((proj) => proj.fromPlayer);
    rpgAudio.playShieldBreak();
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.13);
    this.screenFlashAlpha = Math.max(this.screenFlashAlpha, 0.52);
    this.screenFlashColor = '#FEF08A';
    this.addShake(16, 0.42);
    if (boss) {
      this.slashes.push({
        x: boss.x,
        y: boss.y - 12,
        facing: 1,
        radius: 150,
        color: '#FACC15',
        accent: '#FFFFFF',
        kind: 'pillar',
        life: 0.58,
        maxLife: 0.58,
      });
      this.slashes.push({
        x: boss.x,
        y: boss.y - boss.h * 0.5,
        facing: 1,
        radius: 320,
        color: '#F59E0B',
        accent: '#FFFFFF',
        kind: 'shockwave',
        life: 0.52,
        maxLife: 0.52,
      });
      this.spawnBurst(boss.x, boss.y - boss.h * 0.5, '#FDE047', 48, 'star');
      this.spawnFloatText(boss.x, boss.y - boss.h - 46, '破盾! 4.8s 易伤大硬直!', '#FDE047', '#451A03', 28, true);
      // Shower bonus coins on shield break
      for (let i = 0; i < 6; i++) {
        this.drops.push({
          id: this.nextEntityId++,
          kind: i % 2 === 0 ? 'gem' : 'coin',
          x: boss.x + (Math.random() - 0.5) * 40,
          y: boss.y - 40,
          vx: (Math.random() - 0.5) * 260,
          vy: -320 - Math.random() * 110,
          value: Math.round(14 + this.map.stageNumber * 3),
          life: 14,
          grounded: false,
          bobPhase: Math.random() * Math.PI * 2,
        });
      }
      this.damageMonster(boss, Math.round(boss.maxHp * 0.14), true, 0, 4.8);
    }
    this.showToast(`${word.word} · 破盾成功！趁现在狂暴输出！`, 'gold');
  }

  private checkOrbSlashHit(cx: number, cy: number, radius: number): void {
    if (!this.bossShield.active) return;
    for (const orb of this.bossShield.orbs) {
      if (Math.hypot(orb.x - cx, orb.y - cy) <= radius + orb.radius) {
        orb.hitFlash = 0.25;
        this.answerChallenge(orb.choiceIndex);
        return;
      }
    }
  }

  private updateBossShield(dt: number): void {
    if (this.bossShield.breakStunTimer > 0) {
      this.bossShield.breakStunTimer = Math.max(0, this.bossShield.breakStunTimer - dt);
    }

    // Update telegraphed Boss hazard warnings
    this.bossShield.telegraphs = this.bossShield.telegraphs.filter((tg) => {
      tg.elapsed += dt;
      if (!tg.resolved && tg.elapsed >= tg.warnTime) {
        tg.resolved = true;
        if (tg.kind === 'meteor') {
          this.spawnBurst(tg.x, tg.y - 16, tg.color, 20, 'star');
          this.slashes.push({ x: tg.x, y: tg.y - 20, facing: 1, radius: tg.w * 0.55, color: tg.color, accent: '#FEF08A', kind: 'pillar', life: 0.34, maxLife: 0.34 });
          this.addShake(6, 0.14);
          if (this.player.invulnTimer <= 0 && Math.abs(this.player.x - tg.x) < tg.w * 0.52 && Math.abs(this.player.y - tg.y) < 76) {
            this.hurtPlayer(tg.damage, Math.sign(this.player.x - tg.x || 1));
          }
        } else if (tg.kind === 'beam') {
          this.slashes.push({ x: tg.x + tg.dir * tg.w * 0.5, y: tg.y, facing: tg.dir, radius: tg.w * 0.5, color: '#F43F5E', accent: '#FFFFFF', kind: 'thrust', life: 0.3, maxLife: 0.3 });
          this.addShake(8, 0.18);
          const minX = tg.dir === 1 ? tg.x : tg.x - tg.w;
          const maxX = tg.dir === 1 ? tg.x + tg.w : tg.x;
          if (
            this.player.invulnTimer <= 0 &&
            this.player.x >= minX &&
            this.player.x <= maxX &&
            Math.abs(this.player.y - 30 - tg.y) < tg.h * 0.6
          ) {
            this.hurtPlayer(tg.damage, tg.dir);
          }
        } else if (tg.kind === 'wave') {
          // Spawn jumpable ground shockwave projectile traveling left & right!
          for (const dir of [-1, 1] as const) {
            this.projectiles.push({
              id: this.nextEntityId++,
              fromPlayer: false,
              kind: 'bossWave',
              x: tg.x + dir * 24,
              y: this.map.groundY - 22,
              vx: dir * (this.bossShield.enraged ? 430 : 350),
              vy: 0,
              radius: 24,
              damage: tg.damage,
              isCrit: false,
              pierce: 99,
              hitIds: new Set(),
              life: 2.8,
              maxLife: 2.8,
              color: '#FB923C',
              rotation: 0,
            });
          }
          this.addShake(9, 0.2);
        }
      }
      return tg.elapsed < tg.warnTime + 0.35;
    });

    if (!this.bossShield.active) return;
    for (const orb of this.bossShield.orbs) {
      orb.phase += dt * 2.6;
      orb.y = orb.baseY + Math.sin(orb.phase) * 14;
      if (orb.hitFlash > 0) orb.hitFlash = Math.max(0, orb.hitFlash - dt);
    }
  }

  private updateMonsters(dt: number): void {
    const p = this.player;
    this.monsters = this.monsters.filter((m) => m.hp > 0);
    for (const m of this.monsters) {
      m.hopPhase += dt * 5;
      if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);
      if (m.stunTimer > 0) {
        m.stunTimer = Math.max(0, m.stunTimer - dt);
        continue;
      }

      // Gravity settle for launched airborne monsters
      if (!m.archetype.flying && !m.isBoss && m.y < m.groundY) {
        m.vy = (m.vy || 0) + GRAVITY * 0.85 * dt;
        m.y += m.vy * dt;
        if (m.y >= m.groundY) {
          m.y = m.groundY;
          m.vy = 0;
        }
      }

      if (m.knockbackTimer > 0) {
        m.knockbackTimer -= dt;
        m.x = clamp(m.x + m.vx * dt, m.patrolMinX, m.patrolMaxX);
        continue;
      }

      // Multi-Phase Boss AI
      if (m.isBoss) {
        const distX = p.x - m.x;
        m.facing = distX >= 0 ? 1 : -1;
        const speedMul = this.bossShield.enraged ? 1.38 : this.bossShield.phase === 2 ? 1.15 : 1;
        if (Math.abs(distX) > 130) {
          m.vx = m.facing * m.archetype.speed * speedMul;
          m.x = clamp(m.x + m.vx * dt, 140, this.map.width - 140);
        }

        // Regular orbs / spread volley
        this.bossShield.attackTimer -= dt;
        if (this.bossShield.attackTimer <= 0) {
          this.bossShield.attackTimer = this.bossShield.enraged ? 1.85 : this.bossShield.active ? 2.4 : 2.9;
          const baseAng = Math.atan2(p.y - 30 - (m.y - m.h * 0.5), p.x - m.x);
          const spreads = this.bossShield.phase >= 3 ? [-0.26, 0, 0.26] : this.bossShield.phase === 2 ? [-0.15, 0.15] : [0];
          for (const off of spreads) {
            const ang = baseAng + off;
            this.projectiles.push({
              id: this.nextEntityId++,
              fromPlayer: false,
              kind: 'bossOrb',
              x: m.x,
              y: m.y - m.h * 0.55,
              vx: Math.cos(ang) * (this.bossShield.enraged ? 360 : 310),
              vy: Math.sin(ang) * (this.bossShield.enraged ? 360 : 310),
              radius: 15,
              damage: m.atk,
              isCrit: false,
              pierce: 1,
              hitIds: new Set(),
              life: 2.8,
              maxLife: 2.8,
              color: this.bossShield.enraged ? '#FB7185' : '#F43F5E',
              rotation: 0,
            });
          }
        }

        // Special telegraphed patterns (Meteor, Beam, Shockwave, Minion Summon)
        this.bossShield.patternTimer -= dt;
        if (!this.bossShield.active && this.bossShield.patternTimer <= 0) {
          this.bossShield.patternTimer = this.bossShield.enraged ? 2.9 : this.bossShield.phase === 2 ? 3.8 : 4.6;
          const roll = Math.random();
          if (this.bossShield.phase >= 3 && roll < 0.36) {
            // Ground Shockwave (jump to dodge!)
            this.bossShield.telegraphs.push({
              id: this.nextEntityId++,
              kind: 'wave',
              x: m.x,
              y: this.map.groundY,
              w: 110,
              h: 36,
              dir: m.facing,
              warnTime: 0.95,
              elapsed: 0,
              damage: Math.round(m.atk * 1.15),
              resolved: false,
              color: '#FB923C',
            });
            this.spawnFloatText(m.x, m.y - m.h - 30, '震地波! 快跳跃!', '#FDBA74', '#451A03', 18, false);
          } else if (this.bossShield.phase >= 2 && roll < 0.68) {
            // Horizontal warning beam laser
            this.bossShield.telegraphs.push({
              id: this.nextEntityId++,
              kind: 'beam',
              x: m.x,
              y: clamp(p.y - 34, this.map.groundY - 220, this.map.groundY - 34),
              w: 620,
              h: 46,
              dir: m.facing,
              warnTime: 1.05,
              elapsed: 0,
              damage: Math.round(m.atk * 1.25),
              resolved: false,
              color: '#F43F5E',
            });
          } else if (this.bossShield.phase >= 2 && this.monsters.length < 4 && this.bossShield.summonCount < 3) {
            // Summon escort minions
            this.bossShield.summonCount += 1;
            this.spawnRegularMonster(1);
            this.spawnRegularMonster(3);
            this.spawnFloatText(m.x, m.y - m.h - 30, '召唤护卫!', '#C4B5FD', '#2E1065', 18, false);
          } else {
            // Meteor red-circle warnings at player position + offset
            const count = this.bossShield.enraged ? 3 : this.bossShield.phase === 2 ? 2 : 1;
            for (let i = 0; i < count; i++) {
              const mx = clamp(p.x + (i === 0 ? 0 : (i % 2 === 1 ? -150 : 150)), 140, this.map.width - 140);
              this.bossShield.telegraphs.push({
                id: this.nextEntityId++,
                kind: 'meteor',
                x: mx,
                y: this.map.groundY,
                w: 96,
                h: 96,
                dir: 1,
                warnTime: 1.0 + i * 0.14,
                elapsed: 0,
                damage: Math.round(m.atk * 1.15),
                resolved: false,
                color: '#F97316',
              });
            }
          }
        }
      } else {
        // Patrol logic
        m.x += m.vx * dt;
        if (m.x <= m.patrolMinX) {
          m.x = m.patrolMinX;
          m.vx = Math.abs(m.archetype.speed * 0.72);
        } else if (m.x >= m.patrolMaxX) {
          m.x = m.patrolMaxX;
          m.vx = -Math.abs(m.archetype.speed * 0.72);
        }
        m.facing = m.vx >= 0 ? 1 : -1;
        if (m.archetype.flying) {
          m.y = m.baseY + Math.sin(m.hopPhase * 0.7) * 14;
        }
        // Elite Storm affix periodically fires a telegraphed lightning spark!
        if (m.eliteAffix === 'storm') {
          m.stormTimer = (m.stormTimer ?? 3.2) - dt;
          if (m.stormTimer <= 0 && Math.abs(p.x - m.x) < 420) {
            m.stormTimer = 3.6;
            const ang = Math.atan2(p.y - 28 - (m.y - m.h * 0.5), p.x - m.x);
            this.projectiles.push({
              id: this.nextEntityId++,
              fromPlayer: false,
              kind: 'bossOrb',
              x: m.x,
              y: m.y - m.h * 0.5,
              vx: Math.cos(ang) * 280,
              vy: Math.sin(ang) * 280,
              radius: 10,
              damage: Math.round(m.atk * 0.85),
              isCrit: false,
              pierce: 1,
              hitIds: new Set(),
              life: 2.2,
              maxLife: 2.2,
              color: '#38BDF8',
              rotation: 0,
            });
          }
        }
      }

      // Contact damage to player (chest monsters are friendly piñatas!)
      if (
        !m.isChest &&
        p.invulnTimer <= 0 &&
        Math.abs(p.x - m.x) < (p.w + m.w) * 0.38 &&
        Math.abs(p.y - p.h * 0.5 - (m.y - m.h * 0.5)) < (p.h + m.h) * 0.4
      ) {
        if (m.eliteAffix === 'vampiric') {
          m.hp = Math.min(m.maxHp, m.hp + Math.round(m.maxHp * 0.08));
          this.spawnFloatText(m.x, m.y - m.h - 14, '+吸血', '#FB7185', '#4C0519', 13, false);
        }
        this.hurtPlayer(m.atk, Math.sign(p.x - m.x || 1));
      }
    }
  }

  private hurtPlayer(rawDmg: number, dir: number): void {
    const p = this.player;
    // Perfect Dodge Counter! Dashing through an attack rewards huge juice & crit!
    if (p.dashTimer > 0) {
      p.dashTimer = 0;
      p.invulnTimer = Math.max(p.invulnTimer, 0.72);
      p.dashCritReady = true;
      p.critBuffTimer = Math.max(p.critBuffTimer, 2.4);
      p.attackCooldown = 0;
      this.dodgeCounters += 1;
      this.save.totalDodgeCounters = (this.save.totalDodgeCounters ?? 0) + 1;
      const resMul = 1 + (this.runBuffs.cdr ?? 0) * 0.35;
      this.resonanceCharge = Math.min(100, this.resonanceCharge + 22 * resMul);
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.055);
      this.screenFlashAlpha = Math.max(this.screenFlashAlpha, 0.22);
      this.screenFlashColor = '#67E8F9';
      this.addShake(5, 0.12);
      rpgAudio.playStar();
      this.spawnBurst(p.x, p.y - 30, '#67E8F9', 18, 'star');
      this.spawnFloatText(p.x, p.y - 84, 'DODGE! +CRIT', '#67E8F9', '#083344', 22, true);
      this.combo += 2;
      this.comboTimer = 3.6;
      if (this.combo > this.stageMaxCombo) this.stageMaxCombo = this.combo;
      if (this.combo > (this.save.bestComboEver ?? 0)) this.save.bestComboEver = this.combo;
      return;
    }
    if (p.invulnTimer > 0) return;
    const shieldMul = p.shieldBuffTimer > 0 ? 0.55 : 1;
    const dmg = Math.max(4, Math.round((rawDmg - this.stats.def * 0.45) * shieldMul));
    this.save.hp = Math.max(0, this.save.hp - dmg);
    p.invulnTimer = 1.05;
    p.hurtTimer = 0.25;
    p.vx = dir * 240;
    p.vy = -260;
    p.grounded = false;
    this.saveDirty = true;

    rpgAudio.playHurt();
    this.addShake(6, 0.14);
    this.spawnFloatText(p.x, p.y - 72, `-${dmg}`, '#FB7185', '#4C0519', 20, false);

    if (this.save.hp <= 0) {
      if (this.map.isBonusRoom) {
        this.save.hp = Math.max(20, Math.round(this.stats.maxHp * 0.4));
        this.exitBonusRoom(false);
        return;
      }
      this.summary = {
        victory: false,
        stageId: this.map.id,
        stageName: this.map.name,
        continentId: this.map.continentId,
        expGained: this.stageExpGained,
        coinsGained: this.stageCoinsGained,
        kills: this.kills,
        maxCombo: this.stageMaxCombo,
        resonanceHits: this.stageResonanceHits,
        wordsMasteredInStage: this.wordsMasteredObjs,
        nextStageId: null,
        leveledUp: this.stageLeveledUp,
        canAdvanceJob: canAdvanceJob(this.save.level, this.save.jobTier),
        isFirstClear: false,
      };
      this.screen = 'GAME_OVER';
      this.persistNow();
      this.emitHud();
    }
  }

  private updatePet(dt: number): void {
    const targetX = this.player.x - this.player.facing * 52;
    const targetY = this.player.y - 34 + Math.sin(this.elapsed * 4.5) * 6;
    this.petVisual.x += (targetX - this.petVisual.x) * Math.min(1, dt * 6.5);
    this.petVisual.y += (targetY - this.petVisual.y) * Math.min(1, dt * 6.5);
    this.petVisual.facing = this.player.x >= this.petVisual.x ? 1 : -1;
    this.petVisual.hopPhase += dt * 7;

    // Companion pet assists in combat!
    if (this.screen === 'PLAYING' && !this.map.isTown && this.monsters.length > 0) {
      this.petAttackTimer -= dt;
      if (this.petAttackTimer <= 0) {
        this.petAttackTimer = 2.6;
        const nearest = this.monsters
          .filter((m) => m.hp > 0 && Math.abs(m.x - this.petVisual.x) < 380)
          .sort((a, b) => Math.abs(a.x - this.petVisual.x) - Math.abs(b.x - this.petVisual.x))[0];
        if (nearest) {
          const ang = Math.atan2(nearest.y - nearest.h * 0.5 - this.petVisual.y, nearest.x - this.petVisual.x);
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: true,
            kind: 'petSpark',
            x: this.petVisual.x,
            y: this.petVisual.y,
            vx: Math.cos(ang) * 520,
            vy: Math.sin(ang) * 520,
            radius: 8,
            damage: Math.max(8, Math.round(this.stats.atk * 0.55)),
            isCrit: false,
            pierce: 1,
            hitIds: new Set(),
            life: 0.9,
            maxLife: 0.9,
            color: this.petVisual.accentColor,
            rotation: 0,
          });
        }
      }
    }
  }

  private updateProjectiles(dt: number): void {
    this.projectiles = this.projectiles.filter((proj) => {
      proj.life -= dt;
      if (proj.life <= 0) return false;
      if (proj.kind === 'feather' && proj.fromPlayer && (this.runBuffs.feather ?? 0) > 0) {
        const tgt = this.monsters
          .filter((mm) => mm.hp > 0 && !proj.hitIds.has(mm.id))
          .sort((a, b) => Math.hypot(a.x - proj.x, a.y - proj.y) - Math.hypot(b.x - proj.x, b.y - proj.y))[0];
        if (tgt) {
          const desired = Math.atan2(tgt.y - tgt.h * 0.5 - proj.y, tgt.x - proj.x);
          proj.vx += (Math.cos(desired) * 560 - proj.vx) * Math.min(1, dt * 8);
          proj.vy += (Math.sin(desired) * 560 - proj.vy) * Math.min(1, dt * 8);
          proj.rotation = Math.atan2(proj.vy, proj.vx);
        }
      }
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;
      if (proj.kind === 'star') proj.rotation += dt * 16;

      if (proj.fromPlayer) {
        // Check explosive barrels
        this.checkBarrelHit(proj.x, proj.y, proj.radius + 10, proj.damage);
        // Check boss RuneOrbs
        if (this.bossShield.active) {
          for (const orb of this.bossShield.orbs) {
            if (Math.hypot(orb.x - proj.x, orb.y - proj.y) <= orb.radius + proj.radius) {
              orb.hitFlash = 0.25;
              this.answerChallenge(orb.choiceIndex);
              return false;
            }
          }
        }
        // Check monsters
        for (const m of this.monsters) {
          if (m.hp <= 0 || proj.hitIds.has(m.id)) continue;
          if (Math.abs(proj.x - m.x) < m.w * 0.5 + proj.radius && Math.abs(proj.y - (m.y - m.h * 0.5)) < m.h * 0.5 + proj.radius) {
            proj.hitIds.add(m.id);
            this.damageMonster(m, proj.damage, proj.isCrit, Math.sign(proj.vx || this.player.facing) * 160);
            proj.pierce -= 1;
            if (proj.pierce <= 0) return false;
          }
        }
      } else {
        // Enemy projectile vs player (bossWave is jumpable with generous foot clearance!)
        const hitY = proj.kind === 'bossWave' ? 14 : 28 + proj.radius;
        const playerCheckY = proj.kind === 'bossWave' ? this.player.y - 10 : this.player.y - 30;
        if (
          this.player.invulnTimer <= 0 &&
          Math.abs(proj.x - this.player.x) < 22 + proj.radius &&
          Math.abs(proj.y - playerCheckY) < hitY
        ) {
          this.hurtPlayer(proj.damage, Math.sign(proj.vx || 1));
          return proj.kind === 'bossWave';
        }
      }
      return true;
    });
  }

  private updateSlashes(dt: number): void {
    this.slashes = this.slashes.filter((s) => {
      s.life -= dt;
      return s.life > 0;
    });
  }

  private updateDrops(dt: number): void {
    const p = this.player;
    this.drops = this.drops.filter((d) => {
      d.life -= dt;
      if (d.life <= 0) return false;
      d.bobPhase += dt * 4;
      if (!d.grounded) {
        d.vy += GRAVITY * 0.72 * dt;
        d.x = clamp(d.x + d.vx * dt, 30, this.map.width - 30);
        d.y += d.vy * dt;
        if (d.y >= this.map.groundY - 4) {
          d.y = this.map.groundY - 4;
          d.grounded = true;
          d.vx = 0;
          d.vy = 0;
        }
      }
      // Magnet pickup (full-screen magnet at 8+ word streak!)
      const dx = p.x - d.x;
      const dy = p.y - 26 - d.y;
      const dist = Math.hypot(dx, dy);
      const magnetRadius = this.wordStreak >= 8 ? 1400 : 130;
      const magnetSpeed = this.wordStreak >= 8 ? 680 : 420;
      if (dist < magnetRadius) {
        d.x += (dx / Math.max(1, dist)) * magnetSpeed * dt;
        d.y += (dy / Math.max(1, dist)) * magnetSpeed * dt;
      }
      if (dist < 38) {
        if (d.kind === 'coin' || d.kind === 'gem' || d.kind === 'chest') {
          this.save.coins += d.value;
          this.stageCoinsGained += d.value;
          rpgAudio.playCoin();
          this.spawnFloatText(d.x, d.y - 16, `+${d.value}`, '#FDE047', '#451A03', 15, false);
        } else if (d.kind === 'scroll') {
          this.save.starScrolls += d.value;
          this.stageScrollsGained += d.value;
          rpgAudio.playLevelUp();
          this.spawnFloatText(d.x, d.y - 18, `+${d.value} 星辉卷`, '#38BDF8', '#082F49', 16, true);
        } else if (d.kind === 'hpOrb') {
          const heal = Math.round(this.stats.maxHp * 0.14);
          this.save.hp = Math.min(this.stats.maxHp, this.save.hp + heal);
          rpgAudio.playPotion();
          this.spawnFloatText(d.x, d.y - 16, `+${heal} HP`, '#4ADE80', '#064E3B', 14, false);
        } else if (d.kind === 'mpOrb') {
          const heal = Math.round(this.stats.maxMp * 0.18);
          this.save.mp = Math.min(this.stats.maxMp, this.save.mp + heal);
          rpgAudio.playPotion();
          this.spawnFloatText(d.x, d.y - 16, `+${heal} MP`, '#60A5FA', '#1E3A8A', 14, false);
        }
        this.saveDirty = true;
        return false;
      }
      return true;
    });
  }

  private grantExp(amount: number): void {
    this.save.exp += amount;
    this.stageExpGained += amount;
    let needed = getExpToNextLevel(this.save.level);
    while (this.save.exp >= needed) {
      this.save.exp -= needed;
      this.save.level += 1;
      this.stageLeveledUp = true;
      this.stats = computePlayerStats(this.save);
      this.save.hp = this.stats.maxHp;
      this.save.mp = this.stats.maxMp;
      rpgAudio.playLevelUp();
      this.spawnBurst(this.player.x, this.player.y - 34, '#FDE047', 30, 'star');
      this.spawnFloatText(this.player.x, this.player.y - 86, `LEVEL UP! Lv.${this.save.level}`, '#FDE047', '#78350F', 26, true);
      const req = getJobAdvanceRequirement(this.save.jobTier);
      if (req && this.save.level === req) {
        this.showToast(`达到 ${req} 级！可回星语村找「苍兰」完成转职觉醒`, 'gold');
      }
      needed = getExpToNextLevel(this.save.level);
    }
  }

  private completeStage(): void {
    if (this.map.isTowerFloor) {
      const floor = this.map.towerFloor ?? 1;
      const isNewBest = floor > this.save.bestTowerFloor;
      if (isNewBest) this.save.bestTowerFloor = floor;
      this.bumpDailyProgress('tower', 1);
      // Guaranteed tower floor rewards (×2 on Risk Altar!)
      const riskMul = this.towerRiskMode ? 2 : 1;
      const scrollAdd = 1 * riskMul;
      this.save.starScrolls += scrollAdd;
      this.stageScrollsGained += scrollAdd;
      if (floor % 2 === 0 || this.map.isBossStage || this.towerRiskMode) {
        this.save.reforgeStones += riskMul;
        this.stageStonesGained += riskMul;
      }
      const bonusCoins = Math.round((70 + floor * 26) * riskMul);
      this.save.coins += bonusCoins;
      this.stageCoinsGained += bonusCoins;
      this.grantExp(Math.round((85 + floor * 28) * riskMul));
      const { rank } = computeStyleRank(this.stageMaxCombo);
      this.summary = {
        victory: true,
        stageId: this.map.id,
        stageName: this.map.name,
        expGained: this.stageExpGained,
        coinsGained: this.stageCoinsGained,
        kills: this.kills,
        maxCombo: this.stageMaxCombo,
        resonanceHits: this.stageResonanceHits,
        wordsMasteredInStage: this.wordsMasteredObjs,
        nextStageId: null,
        leveledUp: this.stageLeveledUp,
        canAdvanceJob: canAdvanceJob(this.save.level, this.save.jobTier),
        isFirstClear: isNewBest,
        isTowerFloor: true,
        towerFloor: floor,
        towerRiskMode: this.towerRiskMode,
        scrollsGained: this.stageScrollsGained,
        stonesGained: this.stageStonesGained,
        relicDroppedName: this.stageRelicDropped,
        clearTimeSec: Math.round(this.stageElapsed * 10) / 10,
        styleRank: rank,
        dodgeCounters: this.dodgeCounters,
      };
      this.screen = 'STAGE_CLEAR';
      rpgAudio.playVictory();
      this.persistNow();
      this.emitHud();
      return;
    }

    const isFirstClear = !this.save.clearedStageIds.includes(this.map.id);
    if (isFirstClear) {
      this.save.clearedStageIds.push(this.map.id);
      this.grantExp(this.map.isBossStage ? 180 : 90);
      this.save.coins += this.map.isBossStage ? 140 : 65;
      this.stageCoinsGained += this.map.isBossStage ? 140 : 65;
      this.save.starScrolls += this.map.isBossStage ? 2 : 1;
      this.stageScrollsGained += this.map.isBossStage ? 2 : 1;
    }
    const prevCombo = this.save.stageBestCombo[this.map.id] ?? 0;
    if (this.stageMaxCombo > prevCombo) {
      this.save.stageBestCombo[this.map.id] = this.stageMaxCombo;
    }

    const isDailyRun = Boolean(this.map.isDailyRun);
    if (isDailyRun) {
      const todayKey = getTodayKey();
      if (this.save.lastDailyClearDate !== todayKey) {
        const yesterday = new Date(Date.now() - 86400000);
        const yKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
        this.save.dailyStreak = this.save.lastDailyClearDate === yKey ? (this.save.dailyStreak ?? 0) + 1 : 1;
        this.save.lastDailyClearDate = todayKey;
        this.save.coins += 180;
        this.stageCoinsGained += 180;
        this.save.starScrolls += 2;
        this.stageScrollsGained += 2;
        this.save.reforgeStones += 1;
        this.stageStonesGained += 1;
      }
    }

    const { rank } = computeStyleRank(this.stageMaxCombo);
    this.summary = {
      victory: true,
      stageId: this.map.id,
      stageName: this.map.name,
      continentId: this.map.continentId,
      expGained: this.stageExpGained,
      coinsGained: this.stageCoinsGained,
      kills: this.kills,
      maxCombo: this.stageMaxCombo,
      resonanceHits: this.stageResonanceHits,
      wordsMasteredInStage: this.wordsMasteredObjs,
      nextStageId: isDailyRun ? null : getNextStageId(this.map.id),
      leveledUp: this.stageLeveledUp,
      canAdvanceJob: canAdvanceJob(this.save.level, this.save.jobTier),
      isFirstClear,
      isDailyRun,
      dailyStreak: this.save.dailyStreak ?? 0,
      scrollsGained: this.stageScrollsGained,
      stonesGained: this.stageStonesGained,
      relicDroppedName: this.stageRelicDropped,
      clearTimeSec: Math.round(this.stageElapsed * 10) / 10,
      styleRank: rank,
      dodgeCounters: this.dodgeCounters,
    };
    this.screen = 'STAGE_CLEAR';
    rpgAudio.playVictory();
    this.persistNow();
    this.emitHud();
  }

  private spawnFloatText(
    x: number,
    y: number,
    text: string,
    color: string,
    stroke: string,
    size: number,
    isCrit: boolean,
  ): void {
    this.floatingTexts.push({
      id: this.nextEntityId++,
      x,
      y,
      vy: isCrit ? -86 : -62,
      text,
      color,
      stroke,
      size,
      life: isCrit ? 1.05 : 0.78,
      maxLife: isCrit ? 1.05 : 0.78,
      isCrit,
    });
  }

  private spawnBurst(x: number, y: number, color: string, count: number, shape: Particle['shape'] = 'circle'): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 80 + Math.random() * 240;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        size: 3 + Math.random() * 5,
        color,
        alpha: 1,
        life: 0.35 + Math.random() * 0.38,
        maxLife: 0.73,
        gravity: 420,
        shape,
      });
    }
  }

  private updateParticles(dt: number): void {
    this.particles = this.particles.filter((pt) => {
      pt.life -= dt;
      if (pt.life <= 0) return false;
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.alpha = Math.max(0, pt.life / pt.maxLife);
      return true;
    });
  }

  private updateFloatingTexts(dt: number): void {
    this.floatingTexts = this.floatingTexts.filter((ft) => {
      ft.life -= dt;
      if (ft.life <= 0) return false;
      ft.y += ft.vy * dt;
      ft.vy *= 0.94;
      return true;
    });
  }

  private updateAmbient(dt: number): void {
    for (const a of this.ambient) {
      a.phase += dt * 1.8;
      a.x += (a.vx + Math.sin(a.phase) * 18) * dt;
      a.y += a.vy * dt;
      if (a.x < -20) a.x = this.map.width + 20;
      if (a.y > this.map.groundY + 30) {
        a.y = -20;
        a.x = Math.random() * this.map.width;
      }
    }
  }

  private updateCamera(dt: number): void {
    const lookAhead = this.player.facing * 90;
    const targetX = clamp(this.player.x + lookAhead - this.viewW * 0.5, 0, Math.max(0, this.map.width - this.viewW));
    const targetY = clamp(this.player.y - this.viewH * 0.62, 0, Math.max(0, this.map.height - this.viewH));
    this.camX += (targetX - this.camX) * Math.min(1, dt * 6.5);
    this.camY += (targetY - this.camY) * Math.min(1, dt * 6.5);
  }

  private centerCameraImmediate(): void {
    this.camX = clamp(this.player.x - this.viewW * 0.5, 0, Math.max(0, this.map.width - this.viewW));
    this.camY = clamp(this.player.y - this.viewH * 0.62, 0, Math.max(0, this.map.height - this.viewH));
  }

  private updateNearbyInteractables(): void {
    this.nearbyNpc =
      this.map.npcs.find((n) => Math.abs(n.x - this.player.x) < 76 && Math.abs(n.y - this.player.y) < 58) ?? null;
    this.nearbyPortal =
      this.map.portals.find((pt) => Math.abs(pt.x - this.player.x) < 72 && Math.abs(pt.y - this.player.y) < 64) ?? null;
  }

  private addShake(power: number, duration: number): void {
    this.shakePower = Math.max(this.shakePower, power);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  private showToast(text: string, tone: 'gold' | 'green' | 'amber' | 'sky', word?: string): void {
    this.toast = { id: this.toastSeq++, word, text, tone, timer: 2.8 };
  }

  private render(): void {
    const shakeX = this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakePower * 2 : 0;
    const shakeY = this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakePower * 2 : 0;
    const targetMon = this.monsters.find((m) => m.isResonanceTarget && m.hp > 0);

    const trailSkin = getTrailSkin(this.save.activeTrailId);
    const activeTitle = getPlayerTitle(this.save.activeTitleId);
    const renderData = {
      ctx: this.ctx,
      viewW: this.viewW,
      viewH: this.viewH,
      camX: this.camX,
      camY: this.camY,
      shakeX,
      shakeY,
      time: this.elapsed,
      biome: BIOMES[this.map.biomeId],
      map: this.map,
      player: this.player,
      job: JOBS[this.save.job],
      jobTier: this.save.jobTier,
      pet: this.petVisual,
      monsters: this.monsters,
      bossShield: this.bossShield,
      projectiles: this.projectiles,
      slashes: this.slashes,
      drops: this.drops,
      floatingTexts: this.floatingTexts,
      particles: this.particles,
      ambient: this.ambient,
      nearbyNpc: this.nearbyNpc,
      nearbyPortal: this.nearbyPortal,
      targetMonsterId: targetMon?.id ?? null,
      weaponStar: this.stats.weaponStar,
      screenFlashAlpha: this.screenFlashAlpha,
      screenFlashColor: this.screenFlashColor,
      zoomScale: this.zoomScale,
      delayedBombs: this.delayedBombs,
      trailSkinFilter: trailSkin.filter,
      trailColor: trailSkin.color,
      playerTitleLabel: activeTitle.label,
      playerTitleColor: activeTitle.color,
      hpRatio: this.stats.maxHp > 0 ? this.save.hp / this.stats.maxHp : 1,
      combo: this.combo,
    };

    if (this.renderMode === '3d' && this.renderer3d) {
      try {
        this.renderer3d.setVisible(true);
        this.renderer3d.render({
          viewW: renderData.viewW,
          viewH: renderData.viewH,
          camX: renderData.camX,
          camY: renderData.camY,
          shakeX: renderData.shakeX,
          shakeY: renderData.shakeY,
          time: renderData.time,
          biome: renderData.biome,
          map: renderData.map,
          player: renderData.player,
          job: renderData.job,
          pet: renderData.pet,
          monsters: renderData.monsters,
          bossShield: renderData.bossShield,
          projectiles: renderData.projectiles,
          slashes: renderData.slashes,
          drops: renderData.drops,
          particles: renderData.particles,
          ambient: renderData.ambient,
          delayedBombs: renderData.delayedBombs ?? [],
          zoomScale: renderData.zoomScale ?? 1,
        });
        render3DOverlay(renderData, (wx, wy, z) => this.renderer3d!.projectToScreen(wx, wy, z));
      } catch (err) {
        console.warn('[3D] Runtime render error, falling back to 2D:', err);
        this.renderMode = '2d';
        this.renderer3d.setVisible(false);
        this.showToast('3D 渲染异常，已自动切换为 2D 稳定模式', 'amber');
        this.emitHud();
        renderGameWorld(renderData);
      }
    } else {
      if (this.renderer3d) this.renderer3d.setVisible(false);
      renderGameWorld(renderData);
    }
  }

  private emitHud(): void {
    const boss = this.monsters.find((m) => m.isBoss && m.hp > 0);
    const job = JOBS[this.save.job];
    const petSkill = getPetSkill(this.save.activePetId);
    const wordStreakTierLabel =
      this.wordStreak >= 8
        ? 'Ⅲ阶·全屏磁吸+暴击吸血+CD-15%'
        : this.wordStreak >= 5
          ? 'Ⅱ阶·穿透+1·伤害+22%'
          : this.wordStreak >= 3
            ? 'Ⅰ阶·移速/攻速+15%'
            : null;
    const miniEntities: HudSnapshot['miniEntities'] = [
      ...this.map.npcs.map((n) => ({ x: n.x, y: n.y, kind: 'npc' as const })),
      ...this.map.portals.map((pt) => ({
        x: pt.x,
        y: pt.y,
        kind: pt.target === 'bonus-room' || pt.target === 'jump-finish' ? ('bonus' as const) : ('portal' as const),
      })),
      ...this.monsters.map((m) => ({
        x: m.x,
        y: m.y,
        kind: m.isBoss ? ('boss' as const) : m.isResonanceTarget || m.isBountyWord ? ('target' as const) : ('monster' as const),
      })),
    ];

    this.onHudUpdate({
      screen: this.screen,
      mapId: this.map.id,
      mapName: this.map.name,
      biomeId: this.map.biomeId,
      continentId: this.map.continentId,
      isTown: this.map.isTown,
      isBossStage: this.map.isBossStage,
      isBonusRoom: Boolean(this.map.isBonusRoom),
      isJumpQuest: Boolean(this.map.isJumpQuest),
      isTowerFloor: Boolean(this.map.isTowerFloor),
      towerFloor: this.map.towerFloor ?? 0,
      bonusTimeLeft: this.bonusTimeLeft,
      bonusPortalHint: this.bonusPortalSpawned && !this.bonusRoomEntered && !this.map.isBonusRoom && !this.map.isJumpQuest,
      wordStreak: this.wordStreak,
      wordStreakTierLabel,
      resonanceCharge: Math.round(this.resonanceCharge),
      styleRank: computeStyleRank(this.combo).rank,
      styleTag: computeStyleRank(this.combo).tag,
      dodgeCounters: this.dodgeCounters,
      runBuffTags: Object.entries(this.runBuffs)
        .filter(([, n]) => (n ?? 0) > 0)
        .map(([id, n]) => `${id.toUpperCase()}×${n}`),
      synergyActive: this.getSynergyActive(),
      bossIntro: this.bossIntroTimer > 0 ? this.bossIntroData : null,
      ultBanner: this.ultBannerTimer > 0 ? this.ultBannerData : null,
      buffChoice: this.buffChoice,
      gamble: this.gamble,
      claimableCount: this.getClaimableCount(),
      stageProgress: {
        kills: this.kills,
        goal: this.map.killGoal,
        wordsCleared: this.wordsClearedInStage.size,
        wordsTotal: this.stageWords.length,
      },
      player: {
        x: this.player.x,
        y: this.player.y,
        mapW: this.map.width,
        mapH: this.map.height,
        job: this.save.job,
        jobTier: this.save.jobTier,
        jobTitle: job.tiers[this.save.jobTier].title,
        level: this.save.level,
        hp: Math.round(this.save.hp),
        maxHp: this.stats.maxHp,
        mp: Math.round(this.save.mp),
        maxMp: this.stats.maxMp,
        exp: this.save.exp,
        expNext: getExpToNextLevel(this.save.level),
        coins: this.save.coins,
        starScrolls: this.save.starScrolls ?? 0,
        reforgeStones: this.save.reforgeStones ?? 0,
        fever: this.save.fever,
        feverActive: this.player.feverTimer > 0,
        feverTimeLeft: this.player.feverTimer,
        shieldActive: this.player.shieldBuffTimer > 0,
        combo: this.combo,
        canAdvanceJob: canAdvanceJob(this.save.level, this.save.jobTier),
        skillPoints: getAvailableSkillPoints(this.save),
        dashCooldown: this.player.dashCooldown,
        dashMaxCooldown: job.mobility.cooldown * this.stats.dashCdMul,
        petSkillCooldown: this.player.petSkillCooldown,
        petSkillMaxCooldown: petSkill.cooldown * Math.max(0.75, 1 - (this.stats.petLevel - 1) * 0.08),
        petSkillName: petSkill.name,
        petSkillColor: petSkill.color,
        skillCooldowns: { ...this.player.skillCooldowns },
      },
      boss: boss
        ? {
            name: boss.archetype.name,
            title: (boss.archetype as { bossTitle?: string }).bossTitle ?? '守护领主',
            hp: Math.max(0, Math.round(boss.hp)),
            maxHp: boss.maxHp,
            phase: this.bossShield.phase,
            enraged: this.bossShield.enraged,
            shieldActive: this.bossShield.active,
            shieldWord: this.bossShield.active ? this.bossShield.wordChallenge?.word.word : undefined,
            shieldPhonetic: this.bossShield.active ? this.bossShield.wordChallenge?.word.phonetic : undefined,
            stunned: this.bossShield.breakStunTimer > 0,
          }
        : null,
      // P0: Boss Shield is pure action slash-to-break! Hide top quiz buttons during shield phase.
      challenge: this.bossShield.active ? null : this.activeChallenge,
      nearbyNpc: this.nearbyNpc,
      nearbyPortal: this.nearbyPortal,
      toast: this.toast
        ? { id: this.toast.id, word: this.toast.word, text: this.toast.text, tone: this.toast.tone }
        : null,
      potions: { ...this.save.potions },
      audio: { ...this.save.audio },
      miniEntities,
      summary: this.summary,
      tutorial: this.getTutorialHudState(),
      saveVersion: this.saveVersion,
    });
  }
}
