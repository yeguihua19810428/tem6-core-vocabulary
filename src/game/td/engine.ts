import { loadUnitById } from '../../data';
import type { VocabItem } from '../../types';
import { rpgAudio, speakWord as playWordTts } from '../audio';
import {
  BOSS_ABILITY_LABELS,
  ENEMIES,
  ENEMY_HINTS,
  getNextOperationId,
  getOpStatsAtLevel,
  getOpUpgradeCost,
  getOperationById,
  getTechCost,
  MAP_LAYOUTS,
  OPERATIONS,
  OPERATOR_ORDER,
  OPERATORS,
  TECH_UPGRADES,
  tileCenterPx,
} from './data';
import { loadTdSave, resetTdSave, saveTdSave } from './storage';
import type {
  AmbientWordBanner,
  CipherChallenge,
  CipherMode,
  DeployedOpSnapshot,
  EnemyDef,
  EnemyKind,
  GridCoord,
  MapLayoutDef,
  OperationDef,
  OperatorId,
  QuickSkillSnapshot,
  TargetPriority,
  TdHudSnapshot,
  TdResultSummary,
  TdSave,
  TdScreen,
  TechUpgradeDef,
} from './types';

interface DeployedOperator {
  uid: number;
  id: OperatorId;
  col: number;
  row: number;
  level: 1 | 2 | 3;
  atkTimer: number;
  sp: number;
  kills: number;
  totalInvested: number;
  angle: number;
  recoil: number;
  skillFlash: number;
  blockingIds: number[];
  priority: TargetPriority;
  stunTimer: number;
}

interface ActiveEnemy {
  uid: number;
  kind: EnemyKind;
  def: EnemyDef;
  laneIndex: number;
  segmentIndex: number;
  segmentT: number;
  x: number; // grid col float
  y: number; // grid row float
  hp: number;
  maxHp: number;
  armor: number;
  speed: number;
  slowTimer: number;
  slowFactor: number;
  hitFlash: number;
  blockedByOpUid: number | null;
  cipherShield: number; // >0 = absorbs extra dmg until broken or decrypted!
  maxCipherShield: number;
  wordTag?: string;
  bossAbilityCooldown: number;
  bossThresholdsTriggered: number;
}

interface PendingSpawn {
  enemy: EnemyKind;
  laneIndex: number;
  spawnAt: number;
  hpMul: number;
}

interface BeamFx {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width: number;
  life: number;
  maxLife: number;
}

interface ProjectileFx {
  x: number;
  y: number;
  tx: number;
  ty: number;
  targetEnemyUid: number | null;
  speed: number;
  color: string;
  radius: number;
  splashRadius: number;
  damage: number;
  isTrueDmg: boolean;
  slowFactor: number;
  slowDuration: number;
  executeRatio: number;
  sourceOpUid: number;
  trail: Array<{ x: number; y: number }>;
}

interface ShockwaveFx {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

interface ParticleFx {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatTextFx {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

const MAX_DP = 99;
const CIPHER_COOLDOWN_SEC = 10;
const MAX_DEPLOY_CAP = 7;
const MAX_SAME_CLASS = 2;
const PRIORITY_ORDER: TargetPriority[] = ['first', 'low_hp', 'armored'];

function shortMeaning(meaning: string): string {
  const cleaned = meaning.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= 26) return cleaned;
  const firstClause = cleaned.split(/[；;。]/)[0]?.trim() || cleaned;
  return firstClause.length > 26 ? `${firstClause.slice(0, 25)}…` : firstClause;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildClozePrompt(word: string, exampleEn: string): string {
  const stem = word.trim();
  if (!stem) return exampleEn;
  const re = new RegExp(`\\b${escapeRegExp(stem)}\\w*\\b`, 'ig');
  const masked = exampleEn.replace(re, '______');
  if (masked !== exampleEn) return masked;
  if (stem.length >= 5) {
    const prefixRe = new RegExp(`\\b${escapeRegExp(stem.slice(0, stem.length - 2))}\\w*\\b`, 'ig');
    const pMasked = exampleEn.replace(prefixRe, '______');
    if (pMasked !== exampleEn) return pMasked;
  }
  return `______ — ${exampleEn}`;
}

function pickDistractors(target: VocabItem, pool: VocabItem[], count: number): string[] {
  const targetShort = shortMeaning(target.meaning);
  const picked: string[] = [];
  const candidates = pool
    .filter((item) => item.id !== target.id && shortMeaning(item.meaning) !== targetShort)
    .sort(() => Math.random() - 0.5);
  for (const item of candidates) {
    const label = shortMeaning(item.meaning);
    if (!picked.includes(label)) {
      picked.push(label);
      if (picked.length >= count) break;
    }
  }
  const fallbacks = ['v. 减弱；消退', 'adj. 瞬态的；短暂的', 'n. 歧义；模棱两可'];
  for (const fb of fallbacks) {
    if (picked.length >= count) break;
    if (fb !== targetShort && !picked.includes(fb)) picked.push(fb);
  }
  return picked;
}

function pickWordDistractors(target: VocabItem, pool: VocabItem[], count: number): string[] {
  const targetLower = target.word.trim().toLowerCase();
  const picked: string[] = [];
  const candidates = pool
    .filter((item) => item.id !== target.id && item.word.trim().toLowerCase() !== targetLower)
    .sort(() => Math.random() - 0.5);
  for (const item of candidates) {
    const w = item.word.trim();
    if (!picked.includes(w)) {
      picked.push(w);
      if (picked.length >= count) break;
    }
  }
  const fallbacks = ['mitigate', 'allocate', 'coherent'];
  for (const fb of fallbacks) {
    if (picked.length >= count) break;
    if (fb !== targetLower && !picked.includes(fb)) picked.push(fb);
  }
  return picked;
}

function recordWordSeen(save: TdSave, vocabId: string): void {
  const prev = save.wordMastery[vocabId] ?? {
    correct: 0,
    wrong: 0,
    seen: 0,
    lastSeenAt: 0,
  };
  save.wordMastery[vocabId] = {
    correct: prev.correct,
    wrong: prev.wrong,
    seen: (prev.seen ?? 0) + 1,
    lastSeenAt: Date.now(),
  };
}

function recordWordResult(save: TdSave, vocabId: string, correct: boolean): void {
  const prev = save.wordMastery[vocabId] ?? {
    correct: 0,
    wrong: 0,
    seen: 0,
    lastSeenAt: 0,
  };
  save.wordMastery[vocabId] = {
    correct: prev.correct + (correct ? 1 : 0),
    wrong: prev.wrong + (correct ? 0 : 1),
    seen: (prev.seen ?? 0) + 1,
    lastSeenAt: Date.now(),
  };

  const mistake = save.mistakes[vocabId];
  if (correct && mistake && !mistake.mastered) {
    mistake.streakCorrect += 1;
    if (mistake.streakCorrect >= 2) {
      mistake.mastered = true;
    }
  }
}

function recordMistake(
  save: TdSave,
  word: VocabItem,
  unitId: string,
  unitLabel: string,
): void {
  const now = Date.now();
  const prev = save.mistakes[word.id];
  save.mistakes[word.id] = {
    vocabId: word.id,
    word: word.word,
    ukIpa: word.ukIpa,
    usIpa: word.usIpa,
    phonetic: word.phonetic,
    meaning: word.meaning,
    variant: word.variant,
    hint: word.hint,
    exampleEn: word.exampleEn,
    exampleZh: word.exampleZh,
    unitId,
    unitLabel,
    continentId: word.continentId,
    errorCount: (prev?.errorCount ?? 0) + 1,
    streakCorrect: 0,
    lastWrongAt: now,
    mastered: false,
    nextReviewAt: now + 24 * 60 * 60 * 1000,
    intervalDays: 1,
  };
}

function expandWaypoints(lane: GridCoord[]): GridCoord[] {
  const pts: GridCoord[] = [];
  for (let i = 0; i < lane.length - 1; i++) {
    const a = lane[i];
    const b = lane[i + 1];
    const dc = Math.sign(b.c - a.c);
    const dr = Math.sign(b.r - a.r);
    let c = a.c;
    let r = a.r;
    while (c !== b.c || r !== b.r) {
      pts.push({ c, r });
      if (c !== b.c) c += dc;
      else if (r !== b.r) r += dr;
    }
  }
  const last = lane[lane.length - 1];
  if (last) pts.push({ c: last.c, r: last.r });
  return pts;
}

export class RiftTdEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudUpdate: (snap: TdHudSnapshot) => void;

  private rafId = 0;
  private lastTs = 0;
  private elapsed = 0;
  private hudEmitTimer = 0;
  private saveVersion = 0;
  private dpr = 1;
  private viewW = 1280;
  private viewH = 720;

  // Board layout in screen CSS px
  private tileSize = 68;
  private boardX = 0;
  private boardY = 0;

  private save: TdSave;
  private screen: TdScreen = 'TITLE';
  private op: OperationDef = OPERATIONS[0];
  private layout: MapLayoutDef = MAP_LAYOUTS.alpha;
  private expandedLanes: GridCoord[][] = [];
  private laneTileSet = new Set<string>();
  private laneTileCoords: GridCoord[] = [];
  private opLoadSeq = 0;

  // Vocabulary pool & 10-word focused battle deck for high-frequency CET-6 repetition
  private wordPool: VocabItem[] = [];
  private focusDeck: VocabItem[] = [];
  private fallbackWords: VocabItem[] = [];
  private wordCursor = 0;
  private unlockedWords: VocabItem[] = [];
  private unlockedWordIds = new Set<string>();
  private wrongWords: VocabItem[] = [];
  private wrongWordIds = new Set<string>();

  // Battle runtime state
  private dp = 34;
  private coreHp = 12;
  private maxCoreHp = 12;
  private waveIndex = 0; // 0-based active/last started wave
  private prepPhase = true;
  private waveActive = false;
  private waveElapsed = 0;
  private waveCooldown = 0;
  private pendingSpawns: PendingSpawn[] = [];
  private enemies: ActiveEnemy[] = [];
  private operators: DeployedOperator[] = [];
  private kills = 0;
  private leaks = 0;
  private battleElapsed = 0;
  private speedMul: 1 | 2 = 1;
  private continuousDeploy = false;
  private usedFirstGroundRebate = false;
  private usedFinalWaveRetry = false;
  private finalWaveSnapshot: {
    dp: number;
    coreHp: number;
    kills: number;
    leaks: number;
    battleElapsed: number;
    waveIndex: number;
    operators: Array<{
      id: OperatorId;
      col: number;
      row: number;
      level: 1 | 2 | 3;
      sp: number;
      kills: number;
      totalInvested: number;
      priority: TargetPriority;
    }>;
  } | null = null;

  // Selection & hover
  private hoverTile: GridCoord | null = null;
  private selectedCardId: OperatorId | null = 'vanguard';
  private selectedDeployedUid: number | null = null;

  // Cipher Overclock state
  private cipher: CipherChallenge | null = null;
  private cipherCooldown = 3;
  private cipherStreak = 0;
  private cipherMaxStreak = 0;
  private ciphersSolved = 0;
  private consecutiveCipherFails = 0;
  private overclockTimer = 0;
  private cipherSweepAlpha = 0;
  private nextUid = 1;

  // FX pools
  private beams: BeamFx[] = [];
  private projectiles: ProjectileFx[] = [];
  private shockwaves: ShockwaveFx[] = [];
  private particles: ParticleFx[] = [];
  private floatTexts: FloatTextFx[] = [];
  private ambientDots: Array<{ x: number; y: number; vx: number; vy: number; r: number; a: number }> = [];
  private shakeTime = 0;
  private shakePower = 0;

  // UI feedback & ambient CET-6 immersion feed
  private ambientWord: (AmbientWordBanner & { timer: number }) | null = null;
  private ambientWordCooldown = 0;
  private ambientTtsCooldown = 0;
  private toast: { id: number; text: string; tone: 'cyan' | 'amber' | 'rose' | 'emerald'; word?: string; timer: number } | null = null;
  private toastSeq = 1;
  private summary: TdResultSummary | null = null;
  private onboardingStep: 'deploy' | 'cipher' | 'done' = 'done';

  // Bound event listeners
  private boundResize: () => void;
  private boundPointerMove: (e: PointerEvent) => void;
  private boundPointerDown: (e: PointerEvent) => void;
  private boundContextMenu: (e: MouseEvent) => void;
  private boundKeyDown: (e: KeyboardEvent) => void;

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (snap: TdHudSnapshot) => void) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Unable to initialize 2D canvas');
    this.ctx = ctx;
    this.onHudUpdate = onHudUpdate;

    this.save = loadTdSave();
    rpgAudio.setPrefs(this.save.audio.bgm, this.save.audio.sfx);

    this.initAmbient();
    this.loadOperationSync(getOperationById(this.save.lastOpId));

    // Preload fallback CET-6 vocabulary from continent 1 unit 1
    void loadUnitById('c1-s1').then((unit) => {
      if (unit?.words?.length) {
        this.fallbackWords = unit.words;
        if (this.wordPool.length === 0) {
          this.wordPool = [...unit.words];
          this.focusDeck = unit.words.slice(0, 10);
        }
      }
    });

    this.boundResize = () => this.resize();
    this.boundPointerMove = (e) => this.handlePointerMove(e);
    this.boundPointerDown = (e) => this.handlePointerDown(e);
    this.boundContextMenu = (e) => {
      e.preventDefault();
      this.selectedCardId = null;
      this.selectedDeployedUid = null;
      this.emitHud();
    };
    this.boundKeyDown = (e) => this.handleKeyDown(e);

    window.addEventListener('resize', this.boundResize);
    canvas.addEventListener('pointermove', this.boundPointerMove);
    canvas.addEventListener('pointerdown', this.boundPointerDown);
    canvas.addEventListener('contextmenu', this.boundContextMenu);
    window.addEventListener('keydown', this.boundKeyDown);

    this.resize();
    this.emitHud();
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public destroy(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.boundResize);
    this.canvas.removeEventListener('pointermove', this.boundPointerMove);
    this.canvas.removeEventListener('pointerdown', this.boundPointerDown);
    this.canvas.removeEventListener('contextmenu', this.boundContextMenu);
    window.removeEventListener('keydown', this.boundKeyDown);
    rpgAudio.stopBgm();
  }

  private initAmbient(): void {
    this.ambientDots = Array.from({ length: 44 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.012,
      vy: -0.008 - Math.random() * 0.015,
      r: 1 + Math.random() * 2,
      a: 0.14 + Math.random() * 0.34,
    }));
  }

  public getSaveSnapshot(): TdSave {
    return this.save;
  }

  private persist(): void {
    saveTdSave(this.save);
    this.saveVersion += 1;
  }

  private loadOperationSync(opDef: OperationDef): void {
    this.op = opDef;
    this.layout = MAP_LAYOUTS[opDef.mapLayoutId] ?? MAP_LAYOUTS.alpha;
    this.expandedLanes = this.layout.lanes.map(expandWaypoints);
    this.laneTileSet = new Set<string>();
    this.laneTileCoords = [];
    for (const lane of this.expandedLanes) {
      for (const pt of lane) {
        const key = `${pt.c},${pt.r}`;
        if (!this.laneTileSet.has(key)) {
          this.laneTileSet.add(key);
          this.laneTileCoords.push(pt);
        }
      }
    }
    this.recomputeBoardMetrics();
  }

  public async startOperation(opId?: string): Promise<void> {
    const seq = ++this.opLoadSeq;
    rpgAudio.unlock();
    const target = getOperationById(opId ?? this.save.lastOpId);
    this.loadOperationSync(target);
    this.save.lastOpId = target.id;
    this.persist();

    const units = await Promise.all(target.unitIds.map((uid) => loadUnitById(uid)));
    if (seq !== this.opLoadSeq) return;
    const dedup = new Map<string, VocabItem>();
    for (const u of units) {
      if (!u?.words?.length) continue;
      for (const w of u.words) {
        if (!dedup.has(w.id)) dedup.set(w.id, w);
      }
    }
    const mergedWords = dedup.size > 0 ? Array.from(dedup.values()) : [...this.fallbackWords];
    // Prioritize unmastered mistakes -> unseen -> low-exposure -> practiced words; lock 10 focus words per run for 2-3x repetition!
    this.wordPool = mergedWords
      .map((w) => {
        const mistake = this.save.mistakes[w.id];
        const mastery = this.save.wordMastery[w.id];
        const seen = mastery?.seen ?? 0;
        const correct = mastery?.correct ?? 0;
        const tier =
          mistake && !mistake.mastered
            ? 0
            : correct === 0 && seen === 0
              ? 1
              : correct === 0 && seen < 3
                ? 2
                : correct === 0
                  ? 3
                  : 4 + Math.min(5, correct);
        return { w, tier, rnd: Math.random() };
      })
      .sort((a, b) => a.tier - b.tier || a.rnd - b.rnd)
      .map((entry) => entry.w);

    this.focusDeck = this.wordPool.slice(0, Math.min(10, this.wordPool.length));
    this.wordCursor = 0;
    this.unlockedWords = [];
    this.unlockedWordIds = new Set();
    this.wrongWords = [];
    this.wrongWordIds = new Set();
    this.usedFinalWaveRetry = false;
    this.finalWaveSnapshot = null;

    const initDpBonus = (this.save.techLevels.initDp ?? 0) * 3;
    const coreHpBonus = (this.save.techLevels.coreHp ?? 0) * 1;
    this.dp = target.startingDp + initDpBonus;
    this.maxCoreHp = target.startingCoreHp + coreHpBonus;
    this.coreHp = this.maxCoreHp;

    this.waveIndex = 0;
    this.prepPhase = true;
    this.waveActive = false;
    this.waveElapsed = 0;
    this.waveCooldown = 0;
    this.pendingSpawns = [];
    this.enemies = [];
    this.operators = [];
    this.kills = 0;
    this.leaks = 0;
    this.battleElapsed = 0;
    this.usedFirstGroundRebate = false;
    this.selectedCardId = 'vanguard';
    this.selectedDeployedUid = null;
    this.cipher = null;
    this.cipherCooldown = 2.5;
    this.cipherStreak = 0;
    this.cipherMaxStreak = 0;
    this.ciphersSolved = 0;
    this.consecutiveCipherFails = 0;
    this.overclockTimer = 0;
    this.cipherSweepAlpha = 0;
    this.beams = [];
    this.projectiles = [];
    this.shockwaves = [];
    this.particles = [];
    this.floatTexts = [];
    this.ambientWord = null;
    this.ambientWordCooldown = 0;
    this.ambientTtsCooldown = 0;
    this.summary = null;
    this.onboardingStep = this.save.onboardingDone ? 'done' : 'deploy';
    this.screen = 'PLAYING';
    this.recomputeBoardMetrics();

    const firstWord = this.nextVocab();
    if (firstWord) this.pushAmbientWord(firstWord, 'prep', false);

    rpgAudio.setBiomeBgm(target.continentId);
    rpgAudio.playPortal();
    this.showToast(`${target.code} 战前整备 · 可无限时布阵（100%全额撤离），点击「开始作战」出怪`, 'cyan');
    this.emitHud();
  }

  public returnToTitle(): void {
    this.opLoadSeq += 1;
    this.screen = 'TITLE';
    this.summary = null;
    this.cipher = null;
    this.selectedDeployedUid = null;
    rpgAudio.stopBgm();
    this.emitHud();
  }

  public setPaused(paused: boolean): void {
    if (paused && this.screen === 'PLAYING') {
      this.screen = 'PAUSED';
      this.emitHud();
    } else if (!paused && this.screen === 'PAUSED') {
      this.screen = 'PLAYING';
      this.lastTs = performance.now();
      this.emitHud();
    }
  }

  public toggleSpeed(): void {
    this.speedMul = this.speedMul === 1 ? 2 : 1;
    rpgAudio.playClick();
    this.emitHud();
  }

  public toggleContinuousDeploy(): void {
    this.continuousDeploy = !this.continuousDeploy;
    rpgAudio.playClick();
    this.showToast(
      this.continuousDeploy ? '连放模式已开启 · 放置后保留干员选卡' : '单次布阵模式 · 放置后自动取消选中',
      'cyan',
    );
    this.emitHud();
  }

  public selectOperatorCard(id: OperatorId | null): void {
    this.selectedCardId = this.selectedCardId === id ? null : id;
    if (this.selectedCardId) this.selectedDeployedUid = null;
    rpgAudio.playClick();
    this.emitHud();
  }

  public deselectAll(): void {
    this.selectedCardId = null;
    this.selectedDeployedUid = null;
    rpgAudio.playClick();
    this.emitHud();
  }

  public cycleSelectedOperatorPriority(): void {
    if (this.selectedDeployedUid === null) return;
    const op = this.operators.find((o) => o.uid === this.selectedDeployedUid);
    if (!op) return;
    const idx = PRIORITY_ORDER.indexOf(op.priority);
    op.priority = PRIORITY_ORDER[(idx + 1) % PRIORITY_ORDER.length];
    rpgAudio.playClick();
    this.emitHud();
  }

  public toggleAudio(key: 'bgm' | 'sfx' | 'autoSpeak'): void {
    this.save.audio[key] = !this.save.audio[key];
    rpgAudio.setPrefs(this.save.audio.bgm, this.save.audio.sfx);
    if (key === 'bgm' && this.save.audio.bgm && this.screen === 'PLAYING') {
      rpgAudio.setBiomeBgm(this.op.continentId);
    }
    this.persist();
    this.emitHud();
  }

  public upgradeTech(id: TechUpgradeDef['id']): boolean {
    const def = TECH_UPGRADES.find((t) => t.id === id);
    if (!def) return false;
    const lv = this.save.techLevels[id] ?? 0;
    if (lv >= def.maxLevel) return false;
    const cost = getTechCost(def, lv);
    if (this.save.shards < cost) return false;
    this.save.shards -= cost;
    this.save.techLevels[id] = lv + 1;
    rpgAudio.playLevelUp();
    this.persist();
    this.emitHud();
    return true;
  }

  public hardReset(): void {
    this.save = resetTdSave();
    this.saveVersion += 1;
    this.returnToTitle();
  }

  private getRetreatRefundRatio(): number {
    if (this.prepPhase) return 1;
    return Math.min(0.95, 0.7 + (this.save.techLevels.dpRate ?? 0) * 0.05);
  }

  private canForceCipherNow(): boolean {
    return (
      !this.prepPhase &&
      !this.cipher &&
      this.cipherCooldown > 0 &&
      this.dp >= 2 &&
      this.enemies.some((e) => e.cipherShield > 0)
    );
  }

  public callNextWaveEarly(): void {
    if (this.screen !== 'PLAYING') return;
    if (this.waveActive || this.waveIndex >= this.op.waves.length) return;
    if (this.prepPhase) {
      this.prepPhase = false;
      this.waveCooldown = 0;
      this.startNextWave();
      this.emitHud();
      return;
    }
    const bonus = Math.max(4, Math.round(this.waveCooldown * 2));
    this.dp = Math.min(MAX_DP, this.dp + bonus);
    this.spawnFloatTextPx(this.boardX + this.tileSize * 1.2, this.boardY + this.tileSize * 1.2, `+${bonus} DP 提前开波`, '#22d3ee', 15);
    this.startNextWave();
    this.emitHud();
  }

  public triggerCipherManual(): void {
    if (this.screen !== 'PLAYING') return;
    if (this.cipher && !this.cipher.resolved) return;
    if (this.prepPhase) {
      this.showToast('战前整备阶段暂不出怪，点击「开始作战」后可随时破译超频', 'amber');
      return;
    }
    if (this.cipherCooldown > 0) {
      if (this.canForceCipherNow()) {
        this.dp = Math.max(0, this.dp - 2);
        this.cipherCooldown = 0;
        this.spawnFloatTextPx(
          this.boardX + this.tileSize * 1.8,
          this.boardY + this.tileSize * 0.7,
          '-2 DP 强行破译',
          '#22d3ee',
          14,
        );
        this.spawnCipherChallenge();
        return;
      }
      if (this.enemies.some((e) => e.cipherShield > 0)) {
        this.showToast(`强行破译需消耗 2 DP（自然冷却剩余 ${Math.ceil(this.cipherCooldown)}s）`, 'amber');
      } else {
        this.showToast(`破译冷却中 (${Math.ceil(this.cipherCooldown)}s)`, 'amber');
      }
      return;
    }
    this.spawnCipherChallenge();
  }

  public revealCipherWord(): void {
    if (!this.cipher || this.cipher.resolved) return;
    if (this.cipher.mode === 'audio' && !this.cipher.revealWord) {
      this.cipher.revealWord = true;
      playWordTts(this.cipher.word.word);
      this.emitHud();
    }
  }

  public answerCipher(choiceIndex: number): void {
    if (!this.cipher || this.cipher.resolved) return;
    const ch = this.cipher;
    if (choiceIndex === ch.correctIndex) {
      ch.resolved = true;
      ch.flashCorrect = true;
      ch.expiresIn = 0.55;
      this.consecutiveCipherFails = 0;
      this.ciphersSolved += 1;
      this.save.totalCiphersSolved += 1;
      this.cipherStreak += 1;
      this.cipherMaxStreak = Math.max(this.cipherMaxStreak, this.cipherStreak);
      this.save.bestCipherStreak = Math.max(this.save.bestCipherStreak, this.cipherStreak);
      recordWordResult(this.save, ch.word.id, true);
      if (!this.unlockedWordIds.has(ch.word.id)) {
        this.unlockedWordIds.add(ch.word.id);
        this.unlockedWords.push(ch.word);
      }

      const cipherLv = this.save.techLevels.cipherBonus ?? 0;
      const dpGain = 12 + cipherLv * 2 + Math.min(6, (this.cipherStreak - 1) * 2);
      const overclockDur = 7.5 + cipherLv * 0.7;
      this.dp = Math.min(MAX_DP, this.dp + dpGain);
      this.overclockTimer = Math.max(this.overclockTimer, overclockDur);
      this.cipherSweepAlpha = 1;
      this.cipherCooldown = CIPHER_COOLDOWN_SEC;

      // Boost all deployed operators SP & shatter active enemy cipher shields with orbital beams!
      let shattered = 0;
      const coreCoord = this.expandedLanes[0]?.[this.expandedLanes[0].length - 1];
      const corePx = coreCoord
        ? tileCenterPx(coreCoord, this.tileSize, this.boardX, this.boardY)
        : { x: this.viewW * 0.5, y: this.viewH * 0.5 };
      for (const op of this.operators) {
        const def = OPERATORS[op.id];
        op.sp = Math.min(def.skillMaxSp, op.sp + def.skillMaxSp * 0.4);
      }
      const enemySnapshot = [...this.enemies];
      for (const enemy of enemySnapshot) {
        if (enemy.cipherShield > 0) {
          const isPrimaryLock = enemy.uid === ch.targetEnemyUid;
          enemy.cipherShield = 0;
          shattered += 1;
          enemy.hitFlash = 0.35;
          const p = this.gridToPx(enemy.x, enemy.y);
          this.beams.push({
            x1: corePx.x,
            y1: corePx.y,
            x2: p.x,
            y2: p.y,
            color: '#22d3ee',
            width: isPrimaryLock ? 8.5 : 4.5,
            life: 0.45,
            maxLife: 0.45,
          });
          this.spawnShockwave(p.x, p.y, this.tileSize * (isPrimaryLock ? 1.75 : 1.25), '#22d3ee');
          this.spawnBurst(p.x, p.y, '#cffafe', isPrimaryLock ? 18 : 10);
          this.spawnFloatTextPx(
            p.x,
            p.y - 28,
            isPrimaryLock ? 'ORBITAL SHATTER!' : 'SHIELD BREAK!',
            '#22d3ee',
            isPrimaryLock ? 16 : 13,
          );
          if (isPrimaryLock) {
            const shatterDmg = Math.max(45, Math.round(enemy.maxHp * 0.18));
            this.applyDamage(enemy, shatterDmg, true, -1, true);
          }
        }
        // CHIP-04: Global true shockwave + 0.8s stun pulse on cipher solve
        if (cipherLv > 0 && enemy.hp > 0) {
          enemy.slowFactor = 1;
          enemy.slowTimer = Math.max(enemy.slowTimer, 0.8);
          const pulseDmg = Math.max(12, Math.round(enemy.maxHp * cipherLv * 0.03));
          this.applyDamage(enemy, pulseDmg, true, -1, false);
        }
      }

      if (shattered > 0) {
        rpgAudio.playShieldBreak();
      } else {
        rpgAudio.playOverclockActivate();
      }
      this.addShake(shattered > 0 ? 7 : 4, 0.24);
      if (this.save.audio.autoSpeak) playWordTts(ch.word.word);
      if (this.onboardingStep === 'cipher') {
        this.onboardingStep = 'done';
        this.save.onboardingDone = true;
      }
      this.persist();
      this.showToast(
        shattered > 0
          ? `破译成功 · +${dpGain} DP · 击碎 ${shattered} 面密盾 & 重创锁定目标`
          : `破译成功 · +${dpGain} DP · 全员攻速 +35% 超频激活`,
        'cyan',
        ch.word.word,
      );
      this.emitHud();
    } else {
      // Anti-cheat: immediate penalty + rotate to a fresh word (or lock out on 2nd consecutive fail)
      this.cipherStreak = 0;
      this.save.totalCiphersWrong += 1;
      recordWordResult(this.save, ch.word.id, false);
      recordMistake(this.save, ch.word, this.op.unitId, this.op.name);
      if (!this.wrongWordIds.has(ch.word.id)) {
        this.wrongWordIds.add(ch.word.id);
        this.wrongWords.push(ch.word);
      }
      const lostDp = Math.min(Math.floor(this.dp), 3);
      this.dp = Math.max(0, this.dp - lostDp);
      this.consecutiveCipherFails += 1;
      this.persist();
      rpgAudio.playError();

      if (this.consecutiveCipherFails >= 2) {
        this.consecutiveCipherFails = 0;
        this.cipher = null;
        this.cipherCooldown = 5;
        this.showToast(
          `连续误译 2 次（-${lostDp} DP）· 正确：${shortMeaning(ch.word.meaning)} · 终端冷却 5s`,
          'rose',
          ch.word.word,
        );
      } else {
        this.showToast(
          `误译 -${lostDp} DP · 正解：${shortMeaning(ch.word.meaning)} · 已换新词`,
          'rose',
          ch.word.word,
        );
        this.spawnCipherChallenge(ch.targetEnemyUid, ch.word.id);
      }
      this.emitHud();
    }
  }

  public speakWord(word?: string): void {
    const target = word ?? this.cipher?.word.word ?? this.ambientWord?.word;
    if (target) playWordTts(target);
  }

  public bookmarkWordAsMistake(vocabId: string): void {
    const w =
      this.unlockedWords.find((v) => v.id === vocabId) ??
      this.wordPool.find((v) => v.id === vocabId) ??
      this.fallbackWords.find((v) => v.id === vocabId);
    if (!w) return;
    recordMistake(this.save, w, this.op.unitId, this.op.name);
    if (!this.wrongWordIds.has(w.id)) {
      this.wrongWordIds.add(w.id);
      this.wrongWords.push(w);
    }
    this.persist();
    rpgAudio.playClick();
    this.showToast('已标为生词并记入错题档案', 'amber', w.word);
    this.emitHud();
  }

  public bookmarkVocabItem(w: VocabItem, unitLabel = '词库标注'): void {
    recordMistake(this.save, w, `${w.continentId}-codex`, unitLabel);
    this.persist();
    rpgAudio.playClick();
    this.emitHud();
  }

  public toggleMistakeMastered(vocabId: string): void {
    const rec = this.save.mistakes[vocabId];
    if (!rec) return;
    rec.mastered = !rec.mastered;
    if (rec.mastered) {
      recordWordResult(this.save, vocabId, true);
    }
    this.persist();
    rpgAudio.playClick();
    this.emitHud();
  }

  public removeMistake(vocabId: string): void {
    if (!this.save.mistakes[vocabId]) return;
    delete this.save.mistakes[vocabId];
    this.persist();
    rpgAudio.playClick();
    this.emitHud();
  }

  public clearMasteredMistakes(): void {
    let changed = false;
    for (const [id, rec] of Object.entries(this.save.mistakes)) {
      if (rec.mastered) {
        delete this.save.mistakes[id];
        changed = true;
      }
    }
    if (!changed) return;
    this.persist();
    rpgAudio.playClick();
    this.emitHud();
  }

  public dismissOnboarding(): void {
    this.onboardingStep = 'done';
    this.save.onboardingDone = true;
    this.persist();
    this.emitHud();
  }

  public upgradeSelectedOperator(): void {
    if (this.selectedDeployedUid === null) return;
    const op = this.operators.find((o) => o.uid === this.selectedDeployedUid);
    if (!op) return;
    const def = OPERATORS[op.id];
    const cost = getOpUpgradeCost(def, op.level);
    if (cost === null || this.dp < cost) {
      this.showToast('DP 不足，暂无法升阶', 'amber');
      return;
    }
    this.dp -= cost;
    op.totalInvested += cost;
    op.level = (op.level + 1) as 2 | 3;
    op.skillFlash = 0.55;
    const center = tileCenterPx({ c: op.col, r: op.row }, this.tileSize, this.boardX, this.boardY);
    this.spawnShockwave(center.x, center.y, this.tileSize * 1.15, def.accent);
    this.spawnBurst(center.x, center.y, def.color, 14);
    this.spawnFloatTextPx(center.x, center.y - 26, `RANK ${op.level}`, def.accent, 14);
    rpgAudio.playLevelUp();
    this.emitHud();
  }

  public retreatSelectedOperator(): void {
    if (this.selectedDeployedUid === null) return;
    const idx = this.operators.findIndex((o) => o.uid === this.selectedDeployedUid);
    if (idx < 0) return;
    const op = this.operators[idx];
    const refund = Math.floor(op.totalInvested * this.getRetreatRefundRatio());
    this.dp = Math.min(MAX_DP, this.dp + refund);
    for (const enemy of this.enemies) {
      if (enemy.blockedByOpUid === op.uid) enemy.blockedByOpUid = null;
    }
    const center = tileCenterPx({ c: op.col, r: op.row }, this.tileSize, this.boardX, this.boardY);
    this.spawnBurst(center.x, center.y, '#94a3b8', 10);
    this.spawnFloatTextPx(center.x, center.y - 16, `撤离 +${refund} DP`, '#cbd5e1', 12);
    this.operators.splice(idx, 1);
    this.selectedDeployedUid = null;
    rpgAudio.playClick();
    this.emitHud();
  }

  public triggerSelectedOperatorSkill(): void {
    if (this.selectedDeployedUid === null) return;
    this.triggerOperatorSkillByUid(this.selectedDeployedUid);
  }

  public triggerOperatorSkillByUid(uid: number): void {
    const op = this.operators.find((o) => o.uid === uid);
    if (!op) return;
    if (op.stunTimer > 0) {
      this.showToast(`${OPERATORS[op.id].name} 处于电磁瘫痪状态，暂无法释放技能`, 'amber');
      return;
    }
    const def = OPERATORS[op.id];
    if (op.sp < def.skillMaxSp) return;

    op.sp = 0;
    op.skillFlash = 0.75;
    const stats = getOpStatsAtLevel(def, op.level, this.save);
    const center = tileCenterPx({ c: op.col, r: op.row }, this.tileSize, this.boardX, this.boardY);
    this.addShake(7, 0.25);

    if (op.id === 'vanguard') {
      this.dp = Math.min(MAX_DP, this.dp + 12);
      this.spawnShockwave(center.x, center.y, this.tileSize * 2.1, '#f59e0b');
      this.spawnFloatTextPx(center.x, center.y - 34, '+12 DP OVERDRIVE', '#fef08a', 15);
      rpgAudio.playResonanceBurst();
      this.damageEnemiesInRadius(op.col + 0.5, op.row + 0.5, 2.0, Math.round(stats.damage * 2.4), false, op.uid);
    } else if (op.id === 'sniper') {
      const targets = this.findTargetsInRange(op, stats.range, op.priority).slice(0, 4);
      const pool = targets.length > 0 ? targets : [];
      for (let i = 0; i < 4; i++) {
        const tgt = pool[i % Math.max(1, pool.length)];
        if (!tgt) break;
        const tp = this.gridToPx(tgt.x, tgt.y);
        this.beams.push({ x1: center.x, y1: center.y, x2: tp.x, y2: tp.y, color: '#38bdf8', width: 4.5, life: 0.28, maxLife: 0.28 });
        this.applyDamage(tgt, Math.round(stats.damage * 1.9), false, op.uid, true);
      }
      this.spawnFloatTextPx(center.x, center.y - 30, 'VOLLEY BURST', '#bae6fd', 14);
      rpgAudio.playSniperShot(true);
    } else if (op.id === 'arcanist') {
      const tgt = this.findTargetsInRange(op, stats.range, op.priority)[0];
      const cx = tgt ? tgt.x : op.col + 0.5;
      const cy = tgt ? tgt.y : op.row + 0.5;
      const cp = this.gridToPx(cx, cy);
      this.beams.push({ x1: cp.x, y1: this.boardY - 40, x2: cp.x, y2: cp.y, color: '#c084fc', width: 14, life: 0.42, maxLife: 0.42 });
      this.spawnShockwave(cp.x, cp.y, this.tileSize * 2.3, '#a855f7');
      this.spawnBurst(cp.x, cp.y, '#e9d5ff', 22);
      this.damageEnemiesInRadius(cx, cy, 2.25, Math.round(stats.damage * 3.8), true, op.uid);
      this.spawnFloatTextPx(cp.x, cp.y - 32, 'ORBITAL BREAK', '#e9d5ff', 15);
      rpgAudio.playArcanistPulse();
      rpgAudio.playResonanceBurst();
    } else if (op.id === 'cryo') {
      for (const e of this.enemies) {
        e.slowFactor = 0.75;
        e.slowTimer = Math.max(e.slowTimer, 4.0);
        const ep = this.gridToPx(e.x, e.y);
        this.spawnShockwave(ep.x, ep.y, this.tileSize * 0.9, '#22d3ee');
        this.applyDamage(e, Math.round(stats.damage * 2.4), true, op.uid, false);
      }
      this.spawnShockwave(center.x, center.y, this.tileSize * 5.2, '#22d3ee');
      this.spawnFloatTextPx(center.x, center.y - 32, 'ABSOLUTE ZERO', '#cffafe', 15);
      rpgAudio.playCryoChime();
      rpgAudio.playMagic();
    } else if (op.id === 'reaper') {
      this.spawnShockwave(center.x, center.y, this.tileSize * 2.6, '#f43f5e');
      this.spawnBurst(center.x, center.y, '#fda4af', 22);
      this.damageEnemiesInRadius(op.col + 0.5, op.row + 0.5, 2.5, Math.round(stats.damage * 2.2), true, op.uid, 0.45, 3.2);
      this.spawnFloatTextPx(center.x, center.y - 34, 'EXECUTION ZONE', '#fecdd3', 15);
      rpgAudio.playShieldBreak();
    }

    this.emitHud();
  }

  public retryFinalWave(): void {
    const snap = this.finalWaveSnapshot;
    if (!snap) return;
    rpgAudio.unlock();
    this.dp = snap.dp;
    this.coreHp = Math.max(snap.coreHp, Math.ceil(this.maxCoreHp * 0.5));
    this.kills = snap.kills;
    this.leaks = snap.leaks;
    this.battleElapsed = snap.battleElapsed;
    this.waveIndex = snap.waveIndex;
    this.prepPhase = false;
    this.waveActive = false;
    this.waveElapsed = 0;
    this.waveCooldown = 4.0;
    this.pendingSpawns = [];
    this.enemies = [];
    this.operators = snap.operators.map((op) => ({
      uid: this.nextUid++,
      id: op.id,
      col: op.col,
      row: op.row,
      level: op.level,
      atkTimer: 0.12,
      sp: op.sp,
      kills: op.kills,
      totalInvested: op.totalInvested,
      angle: 0,
      recoil: 0,
      skillFlash: 0.4,
      blockingIds: [],
      priority: op.priority,
      stunTimer: 0,
    }));
    this.beams = [];
    this.projectiles = [];
    this.shockwaves = [];
    this.particles = [];
    this.floatTexts = [];
    this.cipher = null;
    this.overclockTimer = 0;
    this.selectedCardId = null;
    this.selectedDeployedUid = null;
    this.summary = null;
    this.usedFinalWaveRetry = true;
    this.screen = 'PLAYING';
    this.lastTs = performance.now();
    rpgAudio.playPortal();
    this.showToast('终波战线已回溯 · 核心耐久紧急恢复，可微调布阵再战（上限 2★）', 'amber');
    this.emitHud();
  }

  private resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewW = window.innerWidth;
    this.viewH = window.innerHeight;
    this.canvas.width = Math.round(this.viewW * this.dpr);
    this.canvas.height = Math.round(this.viewH * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.recomputeBoardMetrics();
  }

  private recomputeBoardMetrics(): void {
    const padX = this.viewW < 640 ? 12 : 40;
    const topSafe = this.viewW < 640 ? 98 : 88;
    const bottomSafe = this.viewW < 640 ? 182 : 176;
    const availW = Math.max(280, this.viewW - padX * 2);
    const availH = Math.max(220, this.viewH - topSafe - bottomSafe);
    this.tileSize = Math.floor(Math.min(availW / this.layout.cols, availH / this.layout.rows));
    const boardW = this.tileSize * this.layout.cols;
    const boardH = this.tileSize * this.layout.rows;
    this.boardX = Math.floor((this.viewW - boardW) * 0.5);
    this.boardY = Math.floor(topSafe + (availH - boardH) * 0.45);
  }

  private pxToTile(px: number, py: number): GridCoord | null {
    const c = Math.floor((px - this.boardX) / this.tileSize);
    const r = Math.floor((py - this.boardY) / this.tileSize);
    if (c < 0 || c >= this.layout.cols || r < 0 || r >= this.layout.rows) return null;
    return { c, r };
  }

  private gridToPx(gx: number, gy: number): { x: number; y: number } {
    return {
      x: this.boardX + gx * this.tileSize,
      y: this.boardY + gy * this.tileSize,
    };
  }

  private handlePointerMove(e: PointerEvent): void {
    if (this.screen !== 'PLAYING') {
      this.hoverTile = null;
      return;
    }
    const rect = this.canvas.getBoundingClientRect();
    this.hoverTile = this.pxToTile(e.clientX - rect.left, e.clientY - rect.top);
  }

  private handlePointerDown(e: PointerEvent): void {
    if (e.button !== 0 || this.screen !== 'PLAYING') return;
    rpgAudio.unlock();
    const rect = this.canvas.getBoundingClientRect();
    const tile = this.pxToTile(e.clientX - rect.left, e.clientY - rect.top);
    if (!tile) {
      this.selectedDeployedUid = null;
      this.emitHud();
      return;
    }

    // Clicking an already-deployed operator selects it (for upgrade/skill/retreat)
    const existing = this.operators.find((o) => o.col === tile.c && o.row === tile.r);
    if (existing) {
      this.selectedDeployedUid = this.selectedDeployedUid === existing.uid ? null : existing.uid;
      this.selectedCardId = null;
      rpgAudio.playClick();
      this.emitHud();
      return;
    }

    // Attempt to deploy selected operator card onto valid tile
    if (this.selectedCardId) {
      if (this.operators.length >= MAX_DEPLOY_CAP) {
        this.showToast(`战场编制已满（${MAX_DEPLOY_CAP}/${MAX_DEPLOY_CAP}）· 可撤离干员腾出位置`, 'amber');
        return;
      }
      const sameClassCount = this.operators.filter((o) => o.id === this.selectedCardId).length;
      if (sameClassCount >= MAX_SAME_CLASS) {
        this.showToast(`同职业干员最多同时上场 ${MAX_SAME_CLASS} 名`, 'amber');
        return;
      }
      const def = OPERATORS[this.selectedCardId];
      const tileKind = this.layout.tiles[tile.r]?.[tile.c];
      const canPlace =
        (def.placement === 'ground' && tileKind === 'ground') ||
        (def.placement === 'high' && tileKind === 'high');
      if (!canPlace) {
        this.showToast(
          def.placement === 'ground'
            ? `${def.name} 需部署在【地面航道】上`
            : `${def.name} 需部署在【高台基座】上`,
          'amber',
        );
        return;
      }
      if (this.dp < def.cost) {
        this.showToast(`DP 不足，需要 ${def.cost} DP`, 'amber');
        return;
      }

      this.dp -= def.cost;
      const cp = tileCenterPx(tile, this.tileSize, this.boardX, this.boardY);
      const spInit = Math.min(def.skillMaxSp, 20 + (this.save.techLevels.rangeBoost ?? 0) * 8);
      if (!this.usedFirstGroundRebate && def.placement === 'ground' && (this.save.techLevels.initDp ?? 0) >= 3) {
        this.usedFirstGroundRebate = true;
        this.dp = Math.min(MAX_DP, this.dp + 4);
        this.spawnFloatTextPx(cp.x, cp.y - 24, '先遣空降 +4 DP', '#fde047', 13);
      }
      const newOp: DeployedOperator = {
        uid: this.nextUid++,
        id: def.id,
        col: tile.c,
        row: tile.r,
        level: 1,
        atkTimer: 0.12,
        sp: spInit,
        kills: 0,
        totalInvested: def.cost,
        angle: 0,
        recoil: 0,
        skillFlash: 0.4,
        blockingIds: [],
        priority: def.priority,
        stunTimer: 0,
      };
      this.operators.push(newOp);
      if (!this.continuousDeploy && !e.shiftKey) {
        this.selectedCardId = null;
        this.selectedDeployedUid = newOp.uid;
      } else {
        this.selectedDeployedUid = null;
      }
      this.spawnShockwave(cp.x, cp.y, this.tileSize * 0.95, def.color);
      this.spawnBurst(cp.x, cp.y, def.accent, 12);
      rpgAudio.playDeployOp();

      if (this.onboardingStep === 'deploy') {
        this.onboardingStep = 'cipher';
        this.cipherCooldown = Math.min(this.cipherCooldown, 0.4);
        this.showToast('部署成功！点击「开始作战」后，需要回费或破盾时可按 [C] 主动破译', 'cyan');
      }
      this.emitHud();
    } else {
      this.selectedDeployedUid = null;
      this.emitHud();
    }
  }

  private handleKeyDown(e: KeyboardEvent): void {
    const k = e.key.toLowerCase();
    if (this.screen === 'TITLE') {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        void this.startOperation();
      }
      return;
    }
    if (e.key === 'Escape') {
      if (this.selectedCardId || this.selectedDeployedUid !== null) {
        this.selectedCardId = null;
        this.selectedDeployedUid = null;
        this.emitHud();
      } else {
        this.setPaused(this.screen !== 'PAUSED');
      }
      return;
    }
    if (this.screen !== 'PLAYING') return;

    if (k === 'p') {
      this.setPaused(true);
      return;
    }
    if (k === 'f') {
      this.toggleSpeed();
      return;
    }
    if (k === 'r') {
      this.speakWord();
      return;
    }
    if (k === 'b') {
      const targetId =
        this.cipher && !this.cipher.resolved
          ? this.cipher.word.id
          : this.ambientWord?.vocabId;
      if (targetId) this.bookmarkWordAsMistake(targetId);
      return;
    }
    if (k === 'c') {
      this.triggerCipherManual();
      return;
    }
    if (k === 'u' && this.selectedDeployedUid !== null) {
      this.upgradeSelectedOperator();
      return;
    }
    if ((e.key === 'Backspace' || e.key === 'Delete') && this.selectedDeployedUid !== null) {
      e.preventDefault();
      this.retreatSelectedOperator();
      return;
    }
    if (this.cipher && !this.cipher.resolved) {
      if (k === 'q') {
        this.answerCipher(0);
        return;
      }
      if (k === 'w') {
        this.answerCipher(1);
        return;
      }
      if (k === 'e') {
        this.answerCipher(2);
        return;
      }
    }
    if (k >= '1' && k <= '5') {
      const id = OPERATOR_ORDER[Number(k) - 1];
      if (id) this.selectOperatorCard(id);
      return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      if (this.prepPhase && !this.waveActive && this.waveIndex < this.op.waves.length) {
        this.callNextWaveEarly();
      } else if (this.selectedDeployedUid !== null) {
        this.triggerSelectedOperatorSkill();
      } else if (!this.waveActive && this.waveIndex < this.op.waves.length) {
        this.callNextWaveEarly();
      }
    }
  }

  private startNextWave(): void {
    const waveDef = this.op.waves[this.waveIndex];
    if (!waveDef) return;
    if (this.waveIndex === this.op.waves.length - 1) {
      this.finalWaveSnapshot = {
        dp: this.dp,
        coreHp: this.coreHp,
        kills: this.kills,
        leaks: this.leaks,
        battleElapsed: this.battleElapsed,
        waveIndex: this.waveIndex,
        operators: this.operators.map((op) => ({
          id: op.id,
          col: op.col,
          row: op.row,
          level: op.level,
          sp: op.sp,
          kills: op.kills,
          totalInvested: op.totalInvested,
          priority: op.priority,
        })),
      };
    }
    this.waveActive = true;
    this.waveElapsed = 0;
    this.pendingSpawns = [];
    for (const grp of waveDef.groups) {
      const laneIdx = Math.min(grp.laneIndex, this.expandedLanes.length - 1);
      for (let i = 0; i < grp.count; i++) {
        this.pendingSpawns.push({
          enemy: grp.enemy,
          laneIndex: laneIdx,
          spawnAt: grp.startDelay + i * grp.interval,
          hpMul: grp.hpMul ?? 1,
        });
      }
    }
    this.pendingSpawns.sort((a, b) => a.spawnAt - b.spawnAt);
    this.waveIndex += 1;
    const isFinal = this.waveIndex === this.op.waves.length;
    this.showToast(
      isFinal
        ? `FINAL WAVE ${this.waveIndex}/${this.op.waves.length} · ${BOSS_ABILITY_LABELS[this.op.bossAbility]}`
        : `WAVE ${this.waveIndex}/${this.op.waves.length} 敌群突破裂隙`,
      isFinal ? 'rose' : 'amber',
    );
    if (isFinal && !this.cipher) {
      this.cipherCooldown = Math.min(this.cipherCooldown, 1.5);
    }
  }

  private nextVocab(): VocabItem | null {
    const active =
      this.focusDeck.length > 0
        ? this.focusDeck
        : this.wordPool.length > 0
          ? this.wordPool
          : this.fallbackWords;
    if (active.length === 0) return null;
    const idx = this.wordCursor % active.length;
    if (idx === 0 && this.wordCursor > 0 && active.length > 2) {
      // Gently re-order the 10-word battle deck on each pass so repetition feels organic
      active.sort(() => Math.random() - 0.5);
    }
    const item = active[idx];
    this.wordCursor += 1;
    return item;
  }

  private spawnCipherChallenge(preferredEnemyUid?: number, excludeWordId?: string): void {
    // Prioritize locking onto an active enemy carrying a Cipher Shield wordTag!
    const shieldedEnemy =
      (preferredEnemyUid !== undefined
        ? this.enemies.find((e) => e.uid === preferredEnemyUid && e.cipherShield > 0)
        : undefined) ?? this.enemies.find((e) => e.cipherShield > 0 && Boolean(e.wordTag));
    let word: VocabItem | null = null;
    if (!excludeWordId && shieldedEnemy?.wordTag) {
      word =
        this.wordPool.find((v) => v.word === shieldedEnemy.wordTag) ??
        this.fallbackWords.find((v) => v.word === shieldedEnemy.wordTag) ??
        null;
    }
    if (!word) {
      for (let i = 0; i < 6; i++) {
        const cand = this.nextVocab();
        if (cand && cand.id !== excludeWordId) {
          word = cand;
          break;
        }
      }
      if (!word) word = this.nextVocab();
    }
    if (!word) return;

    const pool = this.wordPool.length >= 4 ? this.wordPool : [...this.wordPool, ...this.fallbackWords];
    const audioReady = this.save.audio.sfx && this.save.audio.autoSpeak;
    const canCloze = Boolean(word.exampleEn && word.exampleEn.trim().length > 10);

    let mode: CipherMode = 'meaning';
    const roll = Math.random();
    if (audioReady && this.op.sectorIndex >= 2 && roll < 0.2) {
      mode = 'audio';
    } else if (canCloze && roll < 0.42) {
      mode = 'cloze';
    }

    let prompt = word.word;
    let subHint = word.phonetic || '';
    let opts: Array<{ label: string; isCorrect: boolean }>;

    if (mode === 'cloze') {
      prompt = buildClozePrompt(word.word, word.exampleEn!);
      subHint = `${word.pos ? `[${word.pos}] ` : ''}${shortMeaning(word.meaning)}`;
      const distractors = pickWordDistractors(word, pool, 2);
      opts = [
        { label: word.word, isCorrect: true },
        ...distractors.map((d) => ({ label: d, isCorrect: false })),
      ].sort(() => Math.random() - 0.5);
    } else if (mode === 'audio') {
      prompt = '听音辨义（按 [R] 重听）';
      subHint = word.phonetic ? `音标 ${word.phonetic}` : '纯听音识别破译';
      const distractors = pickDistractors(word, pool, 2);
      opts = [
        { label: shortMeaning(word.meaning), isCorrect: true },
        ...distractors.map((d) => ({ label: d, isCorrect: false })),
      ].sort(() => Math.random() - 0.5);
    } else {
      const distractors = pickDistractors(word, pool, 2);
      opts = [
        { label: shortMeaning(word.meaning), isCorrect: true },
        ...distractors.map((d) => ({ label: d, isCorrect: false })),
      ].sort(() => Math.random() - 0.5);
    }

    const correctIndex = opts.findIndex((o) => o.isCorrect);
    this.cipher = {
      id: this.nextUid++,
      mode,
      prompt,
      subHint,
      word,
      choices: opts.map((o, index) => ({ index, label: o.label, isCorrect: o.isCorrect })),
      correctIndex,
      wrongPickedIndices: [],
      resolved: false,
      flashCorrect: false,
      expiresIn: 16,
      maxTime: 16,
      targetEnemyUid: shieldedEnemy?.uid,
      targetEnemyName: shieldedEnemy?.def.name,
      isShieldLocked: Boolean(shieldedEnemy),
      revealWord: false,
    };
    if (this.save.audio.autoSpeak || mode === 'audio') playWordTts(word.word);
    this.emitHud();
  }

  private loop = (ts: number): void => {
    const rawDt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    this.elapsed += rawDt;

    if (this.screen === 'PLAYING') {
      // Tactical bullet-time (0.35x) while reading an active unresolved Cipher Overclock challenge!
      const bulletTimeMul = this.cipher && !this.cipher.resolved ? 0.35 : 1;
      const simDt = rawDt * this.speedMul * bulletTimeMul;
      this.update(simDt, rawDt);
    } else {
      // Gentle ambient motion on title / pause / result screens
      this.updateAmbient(rawDt);
    }

    this.render();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private updateAmbient(dt: number): void {
    for (const d of this.ambientDots) {
      d.x = (d.x + d.vx * dt + 1) % 1;
      d.y = (d.y + d.vy * dt + 1) % 1;
    }
  }

  private pushAmbientWord(
    item: VocabItem | undefined | null,
    source: AmbientWordBanner['source'],
    allowSpeak = false,
  ): void {
    if (!item) return;
    this.ambientWord = {
      id: this.nextUid++,
      vocabId: item.id,
      word: item.word,
      phonetic: item.phonetic,
      pos: item.pos,
      meaning: shortMeaning(item.meaning),
      exampleEn: item.exampleEn,
      source,
      timer: source === 'prep' ? 5.5 : 5.8,
    };
    if (!this.unlockedWordIds.has(item.id)) {
      this.unlockedWordIds.add(item.id);
      this.unlockedWords.push(item);
    }
    recordWordSeen(this.save, item.id);
    this.persist();
    if (
      allowSpeak &&
      this.save.audio.autoSpeak &&
      this.save.audio.sfx &&
      (!this.cipher || this.cipher.resolved) &&
      this.ambientTtsCooldown <= 0
    ) {
      playWordTts(item.word);
      this.ambientTtsCooldown = 7.5;
    }
  }

  private update(dt: number, realDt: number): void {
    this.updateAmbient(realDt);

    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - realDt);
    if (this.cipherSweepAlpha > 0) this.cipherSweepAlpha = Math.max(0, this.cipherSweepAlpha - realDt * 2.2);
    if (this.ambientTtsCooldown > 0) this.ambientTtsCooldown = Math.max(0, this.ambientTtsCooldown - realDt);

    if (this.toast) {
      this.toast.timer -= realDt;
      if (this.toast.timer <= 0) this.toast = null;
    }

    // During unlimited Pre-Battle Prep Phase, freeze waves/DP regen/timers and quietly cycle CET-6 ambient words
    if (this.prepPhase) {
      if (this.ambientWord) {
        this.ambientWord.timer -= realDt;
        if (this.ambientWord.timer <= 0) {
          this.pushAmbientWord(this.nextVocab(), 'prep', false);
        }
      }
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.life -= realDt;
        sw.radius = sw.maxRadius * (1 - Math.max(0, sw.life / sw.maxLife));
        if (sw.life <= 0) this.shockwaves.splice(i, 1);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= realDt;
        pt.x += pt.vx * realDt;
        pt.y += pt.vy * realDt;
        pt.vx *= 0.94;
        pt.vy *= 0.94;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.floatTexts.length - 1; i >= 0; i--) {
        const ft = this.floatTexts[i];
        ft.life -= realDt;
        ft.y += ft.vy * realDt;
        if (ft.life <= 0) this.floatTexts.splice(i, 1);
      }
      this.hudEmitTimer += realDt;
      if (this.hudEmitTimer >= 0.08) {
        this.hudEmitTimer = 0;
        this.emitHud();
      }
      return;
    }

    this.battleElapsed += dt;
    if (this.overclockTimer > 0) this.overclockTimer = Math.max(0, this.overclockTimer - dt);

    if (this.ambientWord) {
      this.ambientWord.timer -= realDt;
      if (this.ambientWord.timer <= 0) this.ambientWord = null;
    }
    if (this.ambientWordCooldown > 0) {
      this.ambientWordCooldown = Math.max(0, this.ambientWordCooldown - realDt);
    }

    // DP natural regeneration
    const dpRate = 1.1 + (this.save.techLevels.dpRate ?? 0) * 0.12;
    this.dp = Math.min(MAX_DP, this.dp + dpRate * dt);

    // Purely player-initiated Cipher Overclock (zero forced popups!) + passive ambient word stream
    if (this.cipher) {
      this.cipher.expiresIn -= realDt;
      if (this.cipher.expiresIn <= 0) {
        if (!this.cipher.resolved) {
          this.cipherCooldown = 6;
        }
        this.cipher = null;
      }
    } else {
      this.cipherCooldown = Math.max(0, this.cipherCooldown - realDt);
      if (this.waveActive && !this.ambientWord && this.ambientWordCooldown <= 0) {
        const w = this.nextVocab();
        if (w) {
          this.pushAmbientWord(w, 'wave', true);
          this.ambientWordCooldown = 5.8;
        }
      }
    }

    // Wave progression
    if (!this.waveActive) {
      if (this.waveIndex < this.op.waves.length) {
        this.waveCooldown -= dt;
        if (this.waveCooldown <= 0) {
          this.startNextWave();
        }
      }
    } else {
      this.waveElapsed += dt;
      while (this.pendingSpawns.length > 0 && this.pendingSpawns[0].spawnAt <= this.waveElapsed) {
        const sp = this.pendingSpawns.shift()!;
        this.spawnEnemy(sp.enemy, sp.laneIndex, sp.hpMul);
      }
      if (this.pendingSpawns.length === 0 && this.enemies.length === 0) {
        const finishedWave = this.op.waves[this.waveIndex - 1];
        if (finishedWave && finishedWave.dpBonus > 0) {
          this.dp = Math.min(MAX_DP, this.dp + finishedWave.dpBonus);
        }
        this.waveActive = false;
        if (this.waveIndex >= this.op.waves.length) {
          this.finishBattle(true);
          return;
        }
        let repairedMsg = '';
        if ((this.save.techLevels.coreHp ?? 0) >= 3 && this.coreHp < this.maxCoreHp) {
          this.coreHp = Math.min(this.maxCoreHp, this.coreHp + 1);
          repairedMsg = ' · 核心修复 +1 HP';
          const coreCoord = this.expandedLanes[0]?.[this.expandedLanes[0].length - 1];
          if (coreCoord) {
            const cp = tileCenterPx(coreCoord, this.tileSize, this.boardX, this.boardY);
            this.spawnFloatTextPx(cp.x, cp.y - 24, '+1 CORE REPAIR', '#34d399', 13);
          }
        }
        this.waveCooldown = 6.0;
        this.pushAmbientWord(this.nextVocab(), 'wave', false);
        this.ambientWordCooldown = 4.8;
        this.showToast(`WAVE ${this.waveIndex} 清除 · +${finishedWave?.dpBonus ?? 0} DP${repairedMsg} · 整备中`, 'emerald');
      }
    }

    // Tick operator stun timers before assigning blocking
    for (const op of this.operators) {
      if (op.stunTimer > 0) op.stunTimer = Math.max(0, op.stunTimer - dt);
      op.blockingIds = [];
    }
    for (const enemy of this.enemies) enemy.blockedByOpUid = null;

    for (const enemy of this.enemies) {
      for (const op of this.operators) {
        if (op.stunTimer > 0) continue;
        const def = OPERATORS[op.id];
        const stats = getOpStatsAtLevel(def, op.level, this.save);
        if (stats.blockMax <= 0 || op.blockingIds.length >= stats.blockMax) continue;
        const dist = Math.hypot(enemy.x - (op.col + 0.5), enemy.y - (op.row + 0.5));
        if (dist <= 0.62) {
          op.blockingIds.push(enemy.uid);
          enemy.blockedByOpUid = op.uid;
          break;
        }
      }
    }

    // Update enemies (including Boss abilities)
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - realDt);
      if (e.slowTimer > 0) {
        e.slowTimer -= dt;
        if (e.slowTimer <= 0) e.slowFactor = 0;
      }

      if (e.kind === 'boss') {
        const bp = this.gridToPx(e.x, e.y);
        if (this.op.bossAbility === 'shield_pulse') {
          if (e.cipherShield <= 0) {
            e.bossAbilityCooldown -= dt;
            if (e.bossAbilityCooldown <= 0) {
              e.cipherShield = Math.round(e.maxHp * 0.22);
              e.maxCipherShield = Math.max(e.maxCipherShield, e.cipherShield);
              e.wordTag = this.nextVocab()?.word ?? e.wordTag;
              e.bossAbilityCooldown = 20;
              this.spawnShockwave(bp.x, bp.y, this.tileSize * 1.9, '#22d3ee');
              this.spawnFloatTextPx(bp.x, bp.y - 32, 'SHIELD REBUILD', '#22d3ee', 14);
              rpgAudio.playOverclockActivate();
              this.showToast('BOSS 触发密盾再构！法伤可快速消融，或按 [C] 破译瞬间击碎', 'cyan');
            }
          }
        } else if (this.op.bossAbility === 'emp_stun') {
          e.bossAbilityCooldown -= dt;
          if (e.bossAbilityCooldown <= 0) {
            e.bossAbilityCooldown = 11;
            const victims = this.operators
              .filter((op) => Math.hypot(op.col + 0.5 - e.x, op.row + 0.5 - e.y) <= 3.35)
              .sort((a, b) => {
                const aGround = OPERATORS[a.id].placement === 'ground' ? 0 : 1;
                const bGround = OPERATORS[b.id].placement === 'ground' ? 0 : 1;
                return aGround - bGround;
              })
              .slice(0, 2);
            if (victims.length > 0) {
              for (const v of victims) {
                v.stunTimer = 2.2;
                v.blockingIds = [];
                const vp = tileCenterPx({ c: v.col, r: v.row }, this.tileSize, this.boardX, this.boardY);
                this.beams.push({ x1: bp.x, y1: bp.y, x2: vp.x, y2: vp.y, color: '#fbbf24', width: 5, life: 0.35, maxLife: 0.35 });
                this.spawnShockwave(vp.x, vp.y, this.tileSize * 1.0, '#fbbf24');
                this.spawnFloatTextPx(vp.x, vp.y - 24, 'EMP STUN', '#fbbf24', 13);
              }
              this.addShake(5, 0.2);
              rpgAudio.playError();
              this.showToast('BOSS 释放电磁震荡 · 邻近干员瘫痪 2.2s', 'rose');
            }
          }
        } else if (this.op.bossAbility === 'swarm_call') {
          const hpRatio = e.hp / Math.max(1, e.maxHp);
          if ((hpRatio <= 0.65 && e.bossThresholdsTriggered < 1) || (hpRatio <= 0.3 && e.bossThresholdsTriggered < 2)) {
            e.bossThresholdsTriggered += 1;
            const hpMul = Math.max(0.85, e.maxHp / ENEMIES.boss.maxHp);
            const lane = this.expandedLanes[e.laneIndex];
            const baseSeg = Math.max(0, e.segmentIndex - 1);
            for (let k = 0; k < 3; k++) {
              const sDef = ENEMIES.swarm;
              const seg = Math.max(0, Math.min(lane.length - 2, baseSeg + (k === 2 ? 1 : 0)));
              const pt = lane[seg];
              const sMaxHp = Math.round(sDef.maxHp * hpMul);
              this.enemies.push({
                uid: this.nextUid++,
                kind: 'swarm',
                def: sDef,
                laneIndex: e.laneIndex,
                segmentIndex: seg,
                segmentT: k * 0.22,
                x: pt.c + 0.5,
                y: pt.r + 0.5,
                hp: sMaxHp,
                maxHp: sMaxHp,
                armor: sDef.armor,
                speed: sDef.speed,
                slowTimer: 0,
                slowFactor: 0,
                hitFlash: 0,
                blockedByOpUid: null,
                cipherShield: 0,
                maxCipherShield: 0,
                bossAbilityCooldown: 0,
                bossThresholdsTriggered: 0,
              });
            }
            this.spawnShockwave(bp.x, bp.y, this.tileSize * 2.0, '#ec4899');
            this.spawnBurst(bp.x, bp.y, '#fbcfe8', 16);
            this.spawnFloatTextPx(bp.x, bp.y - 32, 'SWARM CALL!', '#fbcfe8', 14);
            rpgAudio.playPortal();
            this.showToast('BOSS 触发母体裂变 · 涌潮蜂群增援！', 'rose');
          }
        }
      }

      if (e.blockedByOpUid === null) {
        const lane = this.expandedLanes[e.laneIndex];
        const curSpeed = e.speed * Math.max(0, 1 - e.slowFactor);
        e.segmentT += curSpeed * dt;
        while (e.segmentT >= 1 && e.segmentIndex < lane.length - 1) {
          e.segmentT -= 1;
          e.segmentIndex += 1;
        }
        if (e.segmentIndex >= lane.length - 1) {
          // Reached Core!
          this.coreHp = Math.max(0, this.coreHp - e.def.coreDmg);
          this.leaks += 1;
          this.addShake(9, 0.25);
          rpgAudio.playError();
          const cp = this.gridToPx(e.x, e.y);
          this.spawnShockwave(cp.x, cp.y, this.tileSize * 1.4, '#f43f5e');
          this.spawnFloatTextPx(cp.x, cp.y - 22, `-${e.def.coreDmg} CORE`, '#fda4af', 15);
          this.enemies.splice(i, 1);
          if (this.coreHp <= 0) {
            this.finishBattle(false);
            return;
          }
          continue;
        }
        const a = lane[e.segmentIndex];
        const b = lane[Math.min(lane.length - 1, e.segmentIndex + 1)];
        e.x = a.c + 0.5 + (b.c - a.c) * e.segmentT;
        e.y = a.r + 0.5 + (b.r - a.r) * e.segmentT;
      }
    }

    // Update operators
    const speedBoost = this.overclockTimer > 0 ? 1.35 : 1;
    const spRegenMul = 1 + (this.save.techLevels.rangeBoost ?? 0) * 0.06;
    for (const op of this.operators) {
      const def = OPERATORS[op.id];
      const stats = getOpStatsAtLevel(def, op.level, this.save);
      if (op.recoil > 0) op.recoil = Math.max(0, op.recoil - realDt * 4.5);
      if (op.skillFlash > 0) op.skillFlash = Math.max(0, op.skillFlash - realDt * 1.6);
      if (op.stunTimer > 0) continue;

      op.sp = Math.min(def.skillMaxSp, op.sp + 4.8 * spRegenMul * dt);

      op.atkTimer -= dt * speedBoost;
      if (op.atkTimer > 0) continue;

      const targets = this.findTargetsInRange(op, stats.range, op.priority);
      if (targets.length === 0) continue;

      const tgt = targets[0];
      op.atkTimer = stats.attackInterval;
      op.recoil = 1;
      op.sp = Math.min(def.skillMaxSp, op.sp + 7);
      op.angle = Math.atan2(tgt.y - (op.row + 0.5), tgt.x - (op.col + 0.5));

      const opPx = tileCenterPx({ c: op.col, r: op.row }, this.tileSize, this.boardX, this.boardY);
      const tgtPx = this.gridToPx(tgt.x, tgt.y);

      if (def.dpPerAttack > 0) {
        this.dp = Math.min(MAX_DP, this.dp + def.dpPerAttack);
      }

      if (op.id === 'vanguard' || op.id === 'reaper') {
        // Melee instant slash + optional cleave
        this.beams.push({ x1: opPx.x, y1: opPx.y, x2: tgtPx.x, y2: tgtPx.y, color: def.accent, width: op.id === 'reaper' ? 7 : 4, life: 0.16, maxLife: 0.16 });
        if (def.splashRadius > 0) {
          this.damageEnemiesInRadius(tgt.x, tgt.y, def.splashRadius, stats.damage, def.isTrueDmg, op.uid, def.executeRatio, 2.2);
          this.spawnShockwave(tgtPx.x, tgtPx.y, this.tileSize * 0.72, def.color);
        } else {
          this.applyDamage(tgt, stats.damage, def.isTrueDmg, op.uid, false);
        }
        rpgAudio.playSlash();
      } else if (op.id === 'sniper') {
        this.beams.push({ x1: opPx.x, y1: opPx.y, x2: tgtPx.x, y2: tgtPx.y, color: def.color, width: 3.2, life: 0.18, maxLife: 0.18 });
        const crit = Math.random() < 0.24;
        this.applyDamage(tgt, Math.round(stats.damage * (crit ? 1.65 : 1)), false, op.uid, crit);
        this.spawnBurst(opPx.x + Math.cos(op.angle) * 18, opPx.y + Math.sin(op.angle) * 18, '#fef08a', 3);
        this.spawnBurst(tgtPx.x, tgtPx.y, '#bae6fd', crit ? 9 : 4);
        rpgAudio.playSniperShot(crit);
      } else {
        // Projectile (arcanist splash or cryo slow)
        if (op.id === 'arcanist') rpgAudio.playArcanistPulse();
        else rpgAudio.playCryoChime();
        this.spawnBurst(opPx.x + Math.cos(op.angle) * 14, opPx.y + Math.sin(op.angle) * 14, def.accent, 3);
        this.projectiles.push({
          x: opPx.x,
          y: opPx.y,
          tx: tgtPx.x,
          ty: tgtPx.y,
          targetEnemyUid: tgt.uid,
          speed: op.id === 'cryo' ? 440 : 380,
          color: def.color,
          radius: op.id === 'arcanist' ? 6.5 : 5,
          splashRadius: def.splashRadius,
          damage: stats.damage,
          isTrueDmg: def.isTrueDmg,
          slowFactor: def.slowFactor,
          slowDuration: def.slowDuration,
          executeRatio: def.executeRatio,
          sourceOpUid: op.uid,
          trail: [{ x: opPx.x, y: opPx.y }],
        });
      }
    }

    // Update projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (p.targetEnemyUid !== null) {
        const tgt = this.enemies.find((e) => e.uid === p.targetEnemyUid);
        if (tgt) {
          const tp = this.gridToPx(tgt.x, tgt.y);
          p.tx = tp.x;
          p.ty = tp.y;
        }
      }
      const dx = p.tx - p.x;
      const dy = p.ty - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= p.speed * dt + 8) {
        const gx = (p.tx - this.boardX) / this.tileSize;
        const gy = (p.ty - this.boardY) / this.tileSize;
        this.spawnShockwave(p.tx, p.ty, this.tileSize * Math.max(0.55, p.splashRadius * 0.85), p.color);
        this.spawnBurst(p.tx, p.ty, p.color, 7);
        this.damageEnemiesInRadius(gx, gy, Math.max(0.45, p.splashRadius), p.damage, p.isTrueDmg, p.sourceOpUid, p.executeRatio, 2.2, p.slowFactor, p.slowDuration);
        this.projectiles.splice(i, 1);
      } else {
        p.x += (dx / dist) * p.speed * dt;
        p.y += (dy / dist) * p.speed * dt;
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 7) p.trail.shift();
      }
    }

    // Update FX
    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].life -= realDt;
      if (this.beams[i].life <= 0) this.beams.splice(i, 1);
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= realDt;
      sw.radius = sw.maxRadius * (1 - Math.max(0, sw.life / sw.maxLife));
      if (sw.life <= 0) this.shockwaves.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= realDt;
      pt.x += pt.vx * realDt;
      pt.y += pt.vy * realDt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      const ft = this.floatTexts[i];
      ft.life -= realDt;
      ft.y += ft.vy * realDt;
      if (ft.life <= 0) this.floatTexts.splice(i, 1);
    }

    this.hudEmitTimer += realDt;
    if (this.hudEmitTimer >= 0.08) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private spawnEnemy(kind: EnemyKind, laneIndex: number, hpMul: number): void {
    const def = ENEMIES[kind];
    const start = this.expandedLanes[laneIndex][0];
    const maxHp = Math.round(def.maxHp * hpMul);
    const taggedItem = def.hasCipherShield ? this.nextVocab() : null;
    const wordTag = taggedItem?.word;
    if (taggedItem && (!this.ambientWord || this.ambientWordCooldown <= 0)) {
      this.pushAmbientWord(taggedItem, 'spawn', true);
      this.ambientWordCooldown = 4.5;
    }
    const shieldMax = def.hasCipherShield ? Math.round(maxHp * 0.45) : 0;
    const initBossCd =
      kind === 'boss'
        ? this.op.bossAbility === 'shield_pulse'
          ? 16
          : this.op.bossAbility === 'emp_stun'
            ? 7
            : 0
        : 0;
    this.enemies.push({
      uid: this.nextUid++,
      kind,
      def,
      laneIndex,
      segmentIndex: 0,
      segmentT: 0,
      x: start.c + 0.5,
      y: start.r + 0.5,
      hp: maxHp,
      maxHp,
      armor: def.armor,
      speed: def.speed,
      slowTimer: 0,
      slowFactor: 0,
      hitFlash: 0,
      blockedByOpUid: null,
      cipherShield: shieldMax,
      maxCipherShield: shieldMax,
      wordTag,
      bossAbilityCooldown: initBossCd,
      bossThresholdsTriggered: 0,
    });
  }

  private findTargetsInRange(op: DeployedOperator, range: number, priority: 'first' | 'low_hp' | 'armored'): ActiveEnemy[] {
    const ox = op.col + 0.5;
    const oy = op.row + 0.5;
    const inRange = this.enemies.filter((e) => Math.hypot(e.x - ox, e.y - oy) <= range);
    inRange.sort((a, b) => {
      // Blocked enemies by this operator are always priority #1
      const aBlk = a.blockedByOpUid === op.uid ? 1 : 0;
      const bBlk = b.blockedByOpUid === op.uid ? 1 : 0;
      if (aBlk !== bBlk) return bBlk - aBlk;
      if (priority === 'low_hp') return a.hp / a.maxHp - b.hp / b.maxHp;
      if (priority === 'armored') return b.armor - a.armor || b.segmentIndex - a.segmentIndex;
      return b.segmentIndex + b.segmentT - (a.segmentIndex + a.segmentT);
    });
    return inRange;
  }

  private damageEnemiesInRadius(
    gx: number,
    gy: number,
    radius: number,
    dmg: number,
    isTrueDmg: boolean,
    sourceOpUid: number,
    executeRatio = 0,
    executeMul = 2.2,
    slowFactor = 0,
    slowDuration = 0,
  ): void {
    const targets = this.enemies.filter((e) => Math.hypot(e.x - gx, e.y - gy) <= radius + e.def.radius);
    for (const t of targets) {
      if (slowFactor > 0 && slowDuration > 0) {
        t.slowFactor = Math.max(t.slowFactor, slowFactor);
        t.slowTimer = Math.max(t.slowTimer, slowDuration);
      }
      const isExec = executeRatio > 0 && t.hp / t.maxHp <= executeRatio;
      this.applyDamage(t, Math.round(dmg * (isExec ? executeMul : 1)), isTrueDmg, sourceOpUid, isExec);
    }
  }

  private applyDamage(enemy: ActiveEnemy, rawDmg: number, isTrueDmg: boolean, sourceOpUid: number, highlight: boolean): void {
    if (enemy.hp <= 0) return;
    // CHIP-02: Bonus damage against blocked enemies
    const atkTechLv = this.save.techLevels.atkBoost ?? 0;
    const adjustedRaw =
      enemy.blockedByOpUid !== null && atkTechLv > 0
        ? Math.round(rawDmg * (1 + atkTechLv * 0.05))
        : rawDmg;
    let finalDmg = isTrueDmg ? adjustedRaw : Math.max(4, Math.round(adjustedRaw * (1 - enemy.armor)));
    const hadShield = enemy.cipherShield > 0;
    if (hadShield) {
      if (isTrueDmg) {
        const burn = Math.min(enemy.cipherShield, finalDmg * 2);
        enemy.cipherShield -= burn;
        finalDmg = Math.max(2, finalDmg - Math.round(burn * 0.28));
      } else {
        const absorbed = Math.min(enemy.cipherShield, finalDmg);
        enemy.cipherShield -= absorbed;
        finalDmg = Math.max(1, finalDmg - Math.round(absorbed * 0.55));
      }
    }
    enemy.hp -= finalDmg;
    enemy.hitFlash = 0.12;
    const ep = this.gridToPx(enemy.x, enemy.y);
    if (hadShield && enemy.cipherShield <= 0) {
      this.spawnShockwave(ep.x, ep.y, this.tileSize * 1.15, '#22d3ee');
      this.spawnBurst(ep.x, ep.y, '#cffafe', 12);
      this.spawnFloatTextPx(ep.x, ep.y - enemy.def.radius * this.tileSize - 22, 'SHIELD BREAK!', '#22d3ee', 13);
      rpgAudio.playShieldBreak();
    }
    this.spawnFloatTextPx(
      ep.x + (Math.random() - 0.5) * 14,
      ep.y - enemy.def.radius * this.tileSize - 8,
      `${highlight ? '★' : ''}${finalDmg}`,
      isTrueDmg ? '#e9d5ff' : highlight ? '#fde047' : '#f8fafc',
      highlight ? 14 : 11,
    );

    if (enemy.hp <= 0) {
      const idx = this.enemies.indexOf(enemy);
      if (idx >= 0) this.enemies.splice(idx, 1);
      this.kills += 1;
      this.save.totalKills += 1;
      this.dp = Math.min(MAX_DP, this.dp + enemy.def.dpReward);
      if (sourceOpUid > 0) {
        const src = this.operators.find((o) => o.uid === sourceOpUid);
        if (src) src.kills += 1;
      }
      this.spawnBurst(ep.x, ep.y, enemy.def.color, enemy.kind === 'boss' ? 28 : 10);
      this.spawnShockwave(ep.x, ep.y, this.tileSize * (enemy.kind === 'boss' ? 2.1 : 0.75), enemy.def.accent);
      if (enemy.kind === 'boss') {
        this.addShake(11, 0.35);
        rpgAudio.playShieldBreak();
      }
      if (enemy.wordTag) {
        const w = this.wordPool.find((v) => v.word === enemy.wordTag) ?? this.fallbackWords.find((v) => v.word === enemy.wordTag);
        if (w) {
          this.pushAmbientWord(w, 'kill', true);
          this.ambientWordCooldown = 4.5;
          if (!this.unlockedWordIds.has(w.id)) {
            this.unlockedWordIds.add(w.id);
            this.unlockedWords.push(w);
          }
        }
      }
    }
  }

  private finishBattle(victory: boolean): void {
    const prevBest = this.save.opStars[this.op.id] ?? 0;
    const rawStars = !victory ? 0 : this.leaks === 0 ? 3 : this.leaks <= 3 ? 2 : 1;
    const stars = !victory ? 0 : this.usedFinalWaveRetry ? Math.min(2, rawStars) : rawStars;
    let shardsGained = 0;
    if (victory) {
      const firstClear = prevBest === 0;
      const newStarGain = Math.max(0, stars - prevBest);
      shardsGained = Math.round(
        (firstClear ? this.op.shardReward : this.op.shardReward * 0.4) +
          newStarGain * 20 +
          this.ciphersSolved * 6,
      );
      this.save.shards += shardsGained;
      if (stars > prevBest) this.save.opStars[this.op.id] = stars;
      rpgAudio.playVictory();
    } else {
      shardsGained = Math.max(8, Math.round(this.kills * 0.6 + this.ciphersSolved * 5));
      this.save.shards += shardsGained;
      rpgAudio.playError();
    }

    this.save.onboardingDone = true;
    this.persist();
    this.summary = {
      victory,
      opId: this.op.id,
      opCode: this.op.code,
      opName: this.op.name,
      continentId: this.op.continentId,
      stars,
      prevBestStars: prevBest,
      shardsGained,
      kills: this.kills,
      leaks: this.leaks,
      maxCoreHp: this.maxCoreHp,
      coreHp: this.coreHp,
      ciphersSolved: this.ciphersSolved,
      cipherStreakMax: this.cipherMaxStreak,
      clearTimeSec: Math.round(this.battleElapsed * 10) / 10,
      unlockedWords: this.unlockedWords.slice(0, 32),
      wrongWords: this.wrongWords.slice(0, 12),
      canRetryFinalWave: !victory && this.finalWaveSnapshot !== null,
      usedFinalWaveRetry: this.usedFinalWaveRetry,
      nextOpId: victory ? getNextOperationId(this.op.id) : null,
    };
    this.screen = victory ? 'VICTORY' : 'DEFEAT';
    this.emitHud();
  }

  private addShake(power: number, duration: number): void {
    this.shakePower = Math.max(this.shakePower, power);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  private spawnShockwave(x: number, y: number, maxRadius: number, color: string): void {
    this.shockwaves.push({ x, y, radius: 6, maxRadius, color, life: 0.34, maxLife: 0.34 });
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 145;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2 + Math.random() * 3,
        color,
        life: 0.28 + Math.random() * 0.26,
        maxLife: 0.54,
      });
    }
  }

  private spawnFloatTextPx(x: number, y: number, text: string, color: string, size: number): void {
    this.floatTexts.push({ x, y, vy: -34, text, color, size, life: 0.78, maxLife: 0.78 });
  }

  private showToast(text: string, tone: 'cyan' | 'amber' | 'rose' | 'emerald', word?: string): void {
    this.toast = { id: this.toastSeq++, text, tone, word, timer: 3.1 };
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.save();

    // 1. Deep obsidian backdrop tinted by active sector
    const bgGrad = ctx.createRadialGradient(
      this.viewW * 0.5,
      this.viewH * 0.42,
      60,
      this.viewW * 0.5,
      this.viewH * 0.5,
      Math.max(this.viewW, this.viewH) * 0.72,
    );
    bgGrad.addColorStop(0, this.op.bgTint);
    bgGrad.addColorStop(1, '#04060b');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    // Subtle tactical grid lines across full viewport
    ctx.strokeStyle = 'rgba(148,163,184,0.04)';
    ctx.lineWidth = 1;
    const step = 48;
    ctx.beginPath();
    for (let x = 0; x < this.viewW; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.viewH);
    }
    for (let y = 0; y < this.viewH; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(this.viewW, y);
    }
    ctx.stroke();

    // Ambient embers
    for (const d of this.ambientDots) {
      ctx.fillStyle = this.op.accentColor;
      ctx.globalAlpha = d.a;
      ctx.beginPath();
      ctx.arc(d.x * this.viewW, d.y * this.viewH, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (this.screen === 'TITLE') {
      ctx.restore();
      return;
    }

    // Apply micro camera shake
    if (this.shakeTime > 0) {
      ctx.translate(
        (Math.random() - 0.5) * this.shakePower * 2,
        (Math.random() - 0.5) * this.shakePower * 2,
      );
    }

    // 2. Render 14x8 Tactical Board Tiles (with elevation bevels)
    const ts = this.tileSize;
    for (let r = 0; r < this.layout.rows; r++) {
      for (let c = 0; c < this.layout.cols; c++) {
        const kind = this.layout.tiles[r][c];
        const x = this.boardX + c * ts;
        const y = this.boardY + r * ts;
        const pad = 2;

        if (kind === 'void') {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
          ctx.fillRect(x + pad, y + pad, ts - pad * 2, ts - pad * 2);
          continue;
        }

        if (kind === 'ground' || kind === 'spawn' || kind === 'core') {
          const onLane = this.laneTileSet.has(`${c},${r}`);
          // Steel trench plate for enemy routes vs recessed dark-slate off-lane floor
          ctx.fillStyle = kind === 'ground' && !onLane ? '#080c17' : '#10192d';
          ctx.fillRect(x + pad, y + pad, ts - pad * 2, ts - pad * 2);

          if (onLane && kind === 'ground') {
            ctx.fillStyle = 'rgba(148,163,184,0.06)';
            ctx.fillRect(x + pad + 4, y + pad + 4, ts - pad * 2 - 8, 2);
            ctx.fillRect(x + pad + 4, y + ts - pad - 6, ts - pad * 2 - 8, 2);
          }

          ctx.strokeStyle = onLane ? 'rgba(148,163,184,0.3)' : 'rgba(148,163,184,0.1)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x + pad + 0.5, y + pad + 0.5, ts - pad * 2 - 1, ts - pad * 2 - 1);

          // Tiny corner brackets on deployable ground tile (brighter on true blocking lanes)
          const occupied = this.operators.some((o) => o.col === c && o.row === r);
          if (kind === 'ground' && !occupied) {
            const groundSelected =
              this.selectedCardId && OPERATORS[this.selectedCardId].placement === 'ground';
            ctx.strokeStyle = groundSelected
              ? onLane
                ? 'rgba(245,158,11,0.82)'
                : 'rgba(148,163,184,0.25)'
              : onLane
                ? 'rgba(148,163,184,0.22)'
                : 'rgba(148,163,184,0.08)';
            const b = onLane ? 8 : 5;
            ctx.beginPath();
            ctx.moveTo(x + 5, y + 5 + b); ctx.lineTo(x + 5, y + 5); ctx.lineTo(x + 5 + b, y + 5);
            ctx.moveTo(x + ts - 5 - b, y + ts - 5); ctx.lineTo(x + ts - 5, y + ts - 5); ctx.lineTo(x + ts - 5, y + ts - 5 - b);
            ctx.stroke();
          }
        } else if (kind === 'high') {
          // Drop shadow + raised obsidian monolith block with metallic bevel & corner power nodes
          ctx.fillStyle = 'rgba(0,0,0,0.52)';
          ctx.fillRect(x + 5, y + 8, ts - 6, ts - 6);
          ctx.fillStyle = '#18243a';
          ctx.fillRect(x + pad, y + pad - 5, ts - pad * 2, ts - pad * 2);
          ctx.fillStyle = 'rgba(255,255,255,0.04)';
          ctx.fillRect(x + pad + 3, y + pad - 2, ts - pad * 2 - 6, 4);
          // Beveled side wall
          ctx.fillStyle = '#0a101d';
          ctx.fillRect(x + pad, y + ts - pad - 5, ts - pad * 2, 5);
          // Highlight rim
          const isValidHighlight = this.selectedCardId && OPERATORS[this.selectedCardId].placement === 'high';
          const occupied = this.operators.some((o) => o.col === c && o.row === r);
          ctx.strokeStyle = isValidHighlight && !occupied ? 'rgba(56,189,248,0.75)' : 'rgba(148,163,184,0.32)';
          ctx.lineWidth = isValidHighlight && !occupied ? 1.6 : 1;
          ctx.strokeRect(x + pad + 0.5, y + pad - 4.5, ts - pad * 2 - 1, ts - pad * 2 - 1);

          // Center crosshair reticle + tiny corner conduits on empty high-ground slot
          if (!occupied) {
            ctx.fillStyle = isValidHighlight ? 'rgba(56,189,248,0.72)' : 'rgba(148,163,184,0.22)';
            ctx.fillRect(x + 6, y + 1, 3, 3);
            ctx.fillRect(x + ts - 9, y + 1, 3, 3);
            ctx.strokeStyle = isValidHighlight ? 'rgba(56,189,248,0.68)' : 'rgba(148,163,184,0.16)';
            ctx.beginPath();
            ctx.moveTo(x + ts * 0.5 - 5, y + ts * 0.5 - 5);
            ctx.lineTo(x + ts * 0.5 + 5, y + ts * 0.5 - 5);
            ctx.moveTo(x + ts * 0.5, y + ts * 0.5 - 10);
            ctx.lineTo(x + ts * 0.5, y + ts * 0.5);
            ctx.stroke();
          }
        }
      }
    }

    // 3. Flowing tactical lane ribbons (SPAWN -> CORE)
    for (const lane of this.layout.lanes) {
      ctx.save();
      ctx.strokeStyle = this.op.pathGlow;
      ctx.lineWidth = Math.max(4, ts * 0.14);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      lane.forEach((pt, idx) => {
        const p = tileCenterPx(pt, ts, this.boardX, this.boardY);
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();

      // Animated marching chevron pulses along the lane
      ctx.strokeStyle = this.op.accentColor;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 18]);
      ctx.lineDashOffset = -this.elapsed * 38;
      ctx.stroke();
      ctx.restore();
    }

    // 4. Spawn rift vortex portals & Dual-hex reactor Core nexus
    for (let r = 0; r < this.layout.rows; r++) {
      for (let c = 0; c < this.layout.cols; c++) {
        const kind = this.layout.tiles[r][c];
        const cp = tileCenterPx({ c, r }, ts, this.boardX, this.boardY);
        if (kind === 'spawn') {
          const pulse = 0.85 + Math.sin(this.elapsed * 4) * 0.12;
          ctx.save();
          ctx.strokeStyle = 'rgba(244,63,94,0.6)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(cp.x, cp.y, ts * 0.4 * pulse, this.elapsed * 1.5, this.elapsed * 1.5 + Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.strokeStyle = '#f43f5e';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(cp.x, cp.y, ts * 0.28 * pulse, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = 'rgba(244,63,94,0.24)';
          ctx.fill();
          ctx.fillStyle = '#fda4af';
          ctx.font = `800 ${Math.max(9, Math.floor(ts * 0.14))}px ui-monospace, monospace`;
          ctx.textAlign = 'center';
          ctx.fillText('RIFT', cp.x, cp.y + 4);
          ctx.restore();
        } else if (kind === 'core') {
          const rot = this.elapsed * 0.9;
          const hpRatio = this.coreHp / Math.max(1, this.maxCoreHp);
          const col = hpRatio < 0.35 ? '#f43f5e' : '#22d3ee';
          ctx.save();
          ctx.translate(cp.x, cp.y);
          // Outer hex ring
          ctx.save();
          ctx.rotate(rot);
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.4;
          ctx.fillStyle = hpRatio < 0.35 ? 'rgba(244,63,94,0.2)' : 'rgba(34,211,238,0.16)';
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const ang = (i * Math.PI) / 3;
            const px = Math.cos(ang) * ts * 0.36;
            const py = Math.sin(ang) * ts * 0.36;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
          // Counter-rotating inner hex shield
          ctx.save();
          ctx.rotate(-rot * 1.4);
          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const ang = (i * Math.PI) / 3;
            const px = Math.cos(ang) * ts * 0.24;
            const py = Math.sin(ang) * ts * 0.24;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
          ctx.restore();
          ctx.restore();

          ctx.fillStyle = '#cffafe';
          ctx.font = `900 ${Math.max(10, Math.floor(ts * 0.2))}px ui-monospace, monospace`;
          ctx.textAlign = 'center';
          ctx.fillText(`${this.coreHp}`, cp.x, cp.y + 5);
        }
      }
    }

    // 4.5. Upcoming Wave Spawn Alert tags directly at Rift portals
    if (!this.waveActive && this.waveIndex < this.op.waves.length) {
      const upcoming = this.computeNextWavePreview();
      for (const laneInfo of upcoming) {
        const startPt = this.expandedLanes[laneInfo.laneIndex]?.[0];
        if (!startPt) continue;
        const sp = tileCenterPx(startPt, ts, this.boardX, this.boardY);
        const label = laneInfo.enemies
          .slice(0, 2)
          .map((e) => `${e.name.slice(0, 2)}×${e.count}`)
          .join(' ');
        if (!label) continue;
        ctx.save();
        ctx.font = '800 10px ui-monospace, system-ui, sans-serif';
        const tw = ctx.measureText(`▶ ${label}`).width + 14;
        const bx = Math.max(this.boardX + 4, sp.x - 10);
        const by = sp.y - ts * 0.56;
        ctx.fillStyle = 'rgba(15, 7, 16, 0.92)';
        ctx.fillRect(bx, by - 14, tw, 18);
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.72)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(bx, by - 14, tw, 18);
        ctx.fillStyle = '#fda4af';
        ctx.textAlign = 'left';
        ctx.fillText(`▶ ${label}`, bx + 6, by - 1);
        ctx.restore();
      }
    }

    // 5. Range circle preview + lane coverage highlight
    if (this.selectedDeployedUid !== null) {
      const op = this.operators.find((o) => o.uid === this.selectedDeployedUid);
      if (op) {
        const def = OPERATORS[op.id];
        const stats = getOpStatsAtLevel(def, op.level, this.save);
        const cp = tileCenterPx({ c: op.col, r: op.row }, ts, this.boardX, this.boardY);
        this.drawRangeRing(cp.x, cp.y, stats.range * ts, def.color, 0.14);
      }
    } else if (this.hoverTile && this.selectedCardId) {
      const def = OPERATORS[this.selectedCardId];
      const kind = this.layout.tiles[this.hoverTile.r]?.[this.hoverTile.c];
      const onLane = this.laneTileSet.has(`${this.hoverTile.c},${this.hoverTile.r}`);
      const occupied = this.operators.some((o) => o.col === this.hoverTile!.c && o.row === this.hoverTile!.r);
      const valid =
        !occupied &&
        this.dp >= def.cost &&
        ((def.placement === 'ground' && kind === 'ground') || (def.placement === 'high' && kind === 'high'));
      const stats = getOpStatsAtLevel(def, 1, this.save);
      const cp = tileCenterPx(this.hoverTile, ts, this.boardX, this.boardY);

      // Highlight walkable lane tiles inside hovered range ring
      let coveredCount = 0;
      for (const lt of this.laneTileCoords) {
        if (Math.hypot(lt.c + 0.5 - (this.hoverTile.c + 0.5), lt.r + 0.5 - (this.hoverTile.r + 0.5)) <= stats.range) {
          coveredCount += 1;
          ctx.fillStyle = valid ? 'rgba(34,211,238,0.14)' : 'rgba(244,63,94,0.08)';
          ctx.fillRect(this.boardX + lt.c * ts + 3, this.boardY + lt.r * ts + 3, ts - 6, ts - 6);
        }
      }

      this.drawRangeRing(cp.x, cp.y, stats.range * ts, valid ? def.color : '#f43f5e', valid ? 0.12 : 0.08);
      ctx.strokeStyle = valid ? (def.placement === 'ground' && !onLane ? '#f59e0b' : '#22d3ee') : '#f43f5e';
      ctx.lineWidth = 2;
      ctx.strokeRect(
        this.boardX + this.hoverTile.c * ts + 2,
        this.boardY + this.hoverTile.r * ts + (kind === 'high' ? -3 : 2),
        ts - 4,
        ts - 4,
      );

      // Crisp micro placement readout right above hovered tile
      const tagText = !valid
        ? occupied
          ? '已占位'
          : this.dp < def.cost
            ? `DP 不足 (${def.cost})`
            : def.placement === 'high'
              ? '需高台'
              : '需地面'
        : def.placement === 'ground'
          ? onLane
            ? `可阻挡 · 覆盖 ${coveredCount} 格`
            : `非主路 · 覆盖 ${coveredCount} 格`
          : `覆盖 ${coveredCount} 格`;
      ctx.save();
      ctx.font = '800 10px ui-monospace, system-ui, sans-serif';
      const tw = ctx.measureText(tagText).width + 12;
      const ty = this.boardY + this.hoverTile.r * ts - 12;
      ctx.fillStyle = 'rgba(6, 9, 17, 0.92)';
      ctx.fillRect(cp.x - tw * 0.5, ty - 12, tw, 16);
      ctx.strokeStyle = !valid
        ? 'rgba(244,63,94,0.7)'
        : def.placement === 'ground' && !onLane
          ? 'rgba(245,158,11,0.7)'
          : 'rgba(34,211,238,0.7)';
      ctx.lineWidth = 1;
      ctx.strokeRect(cp.x - tw * 0.5, ty - 12, tw, 16);
      ctx.fillStyle = !valid
        ? '#fda4af'
        : def.placement === 'ground' && !onLane
          ? '#fde68a'
          : '#cffafe';
      ctx.textAlign = 'center';
      ctx.fillText(tagText, cp.x, ty);
      ctx.restore();
    } else if (this.hoverTile) {
      const hoveredOp = this.operators.find(
        (o) => o.col === this.hoverTile!.c && o.row === this.hoverTile!.r,
      );
      if (hoveredOp) {
        const def = OPERATORS[hoveredOp.id];
        const stats = getOpStatsAtLevel(def, hoveredOp.level, this.save);
        const cp = tileCenterPx({ c: hoveredOp.col, r: hoveredOp.row }, ts, this.boardX, this.boardY);
        this.drawRangeRing(cp.x, cp.y, stats.range * ts, def.color, 0.06);
      }
    }

    // 5.5. Tactical blocking lock-on tether lines
    for (const op of this.operators) {
      if (op.blockingIds.length === 0) continue;
      const opCp = tileCenterPx({ c: op.col, r: op.row }, ts, this.boardX, this.boardY);
      ctx.save();
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.72)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      for (const eid of op.blockingIds) {
        const enemy = this.enemies.find((e) => e.uid === eid);
        if (!enemy) continue;
        const ep = this.gridToPx(enemy.x, enemy.y);
        ctx.beginPath();
        ctx.moveTo(opCp.x, opCp.y);
        ctx.lineTo(ep.x, ep.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 5.6. Cipher Overclock target lock reticle (shows exact enemy tethered to current word!)
    if (this.cipher?.targetEnemyUid && !this.cipher.resolved) {
      const locked = this.enemies.find((e) => e.uid === this.cipher!.targetEnemyUid);
      if (locked) {
        const lp = this.gridToPx(locked.x, locked.y);
        const corePt = this.expandedLanes[0]?.[this.expandedLanes[0].length - 1];
        if (corePt) {
          const cp = tileCenterPx(corePt, ts, this.boardX, this.boardY);
          ctx.save();
          ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([6, 6]);
          ctx.lineDashOffset = -this.elapsed * 42;
          ctx.beginPath();
          ctx.moveTo(cp.x, cp.y);
          ctx.lineTo(lp.x, lp.y);
          ctx.stroke();
          ctx.restore();
        }
        ctx.save();
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2;
        const rr = locked.def.radius * ts + 11 + Math.sin(this.elapsed * 9) * 2.5;
        ctx.beginPath();
        ctx.arc(lp.x, lp.y, rr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 6. Deployed Operators
    for (const op of this.operators) {
      this.drawOperator(ctx, op, ts);
    }

    // 7. Enemies
    for (const e of this.enemies) {
      this.drawEnemy(ctx, e, ts);
    }

    // 8. Dual-layer glowing Beams, Ribbon-trail Projectiles, Shockwaves, Particles
    for (const b of this.beams) {
      const alpha = Math.max(0, b.life / b.maxLife);
      ctx.save();
      ctx.lineCap = 'round';
      // Outer bloom
      ctx.globalAlpha = alpha * 0.55;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width * 2.1;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      // Bright inner core
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.2, b.width * 0.55);
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.restore();
    }

    for (const p of this.projectiles) {
      if (p.trail.length >= 2) {
        ctx.save();
        ctx.strokeStyle = p.color;
        ctx.lineCap = 'round';
        for (let i = 1; i < p.trail.length; i++) {
          const frac = i / p.trail.length;
          ctx.globalAlpha = frac * 0.65;
          ctx.lineWidth = p.radius * frac * 1.45;
          ctx.beginPath();
          ctx.moveTo(p.trail[i - 1].x, p.trail[i - 1].y);
          ctx.lineTo(p.trail[i].x, p.trail[i].y);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.save();
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const sw of this.shockwaves) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife) * 0.85;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const pt of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size);
      ctx.restore();
    }

    // 9. Floating combat numbers
    ctx.textAlign = 'center';
    for (const ft of this.floatTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = `900 ${ft.size}px ui-monospace, system-ui, sans-serif`;
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(2,6,23,0.9)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    // 10. Bullet-time slow-mo subtle cyan frame vignette
    if (this.cipher && !this.cipher.resolved) {
      ctx.save();
      const vGrad = ctx.createRadialGradient(
        this.viewW * 0.5,
        this.viewH * 0.45,
        Math.min(this.viewW, this.viewH) * 0.3,
        this.viewW * 0.5,
        this.viewH * 0.5,
        Math.max(this.viewW, this.viewH) * 0.72,
      );
      vGrad.addColorStop(0, 'rgba(34, 211, 238, 0)');
      vGrad.addColorStop(1, 'rgba(8, 145, 178, 0.28)');
      ctx.fillStyle = vGrad;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
      ctx.restore();
    }

    // 11. Global Cipher Overclock sweep flash
    if (this.cipherSweepAlpha > 0.01) {
      ctx.save();
      ctx.fillStyle = `rgba(34, 211, 238, ${(this.cipherSweepAlpha * 0.22).toFixed(3)})`;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawRangeRing(cx: number, cy: number, r: number, color: string, fillAlpha: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = color;
    ctx.globalAlpha = fillAlpha;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.72;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 6]);
    ctx.stroke();
    ctx.restore();
  }

  private drawOperator(ctx: CanvasRenderingContext2D, op: DeployedOperator, ts: number): void {
    const def = OPERATORS[op.id];
    const isHigh = def.placement === 'high';
    const cp = tileCenterPx({ c: op.col, r: op.row }, ts, this.boardX, this.boardY);
    const cy = isHigh ? cp.y - 5 : cp.y;
    const isSel = this.selectedDeployedUid === op.uid;
    const rad = ts * 0.31;

    ctx.save();
    ctx.translate(cp.x, cy);

    // Overclock aura
    if (this.overclockTimer > 0) {
      ctx.strokeStyle = 'rgba(34,211,238,0.65)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, rad + 7 + Math.sin(this.elapsed * 8) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Selection reticle
    if (isSel) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(-ts * 0.43, -ts * 0.43, ts * 0.86, ts * 0.86);
    }

    // Base pedestal + metallic rim
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.arc(0, 0, rad + 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // SP charge arc (gold pulse when ready!)
    const spRatio = Math.max(0, Math.min(1, op.sp / def.skillMaxSp));
    ctx.strokeStyle = spRatio >= 1 ? '#fde047' : 'rgba(148,163,184,0.45)';
    ctx.lineWidth = spRatio >= 1 ? 3 : 2;
    ctx.beginPath();
    ctx.arc(0, 0, rad + 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * spRatio);
    ctx.stroke();

    // Operator class icon rotated toward target (multi-part tactical silhouette)
    ctx.save();
    ctx.rotate(op.angle);
    const recoilOff = -op.recoil * 4;
    ctx.translate(recoilOff, 0);
    ctx.fillStyle = op.skillFlash > 0.2 ? '#ffffff' : def.color;
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 1.6;

    if (op.id === 'vanguard') {
      // Tactical diamond shield + rib plate + forward lance
      ctx.beginPath();
      ctx.moveTo(rad * 0.98, 0);
      ctx.lineTo(-rad * 0.08, rad * 0.72);
      ctx.lineTo(-rad * 0.75, 0);
      ctx.lineTo(-rad * 0.08, -rad * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#060911';
      ctx.beginPath();
      ctx.moveTo(rad * 0.35, -rad * 0.34);
      ctx.lineTo(rad * 0.35, rad * 0.34);
      ctx.stroke();
    } else if (op.id === 'sniper') {
      // Twin-rail precision turret + muzzle sight
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.52, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(0, -4.5, rad * 1.18, 3);
      ctx.fillRect(0, 1.5, rad * 1.18, 3);
      ctx.fillStyle = def.accent;
      ctx.fillRect(rad * 0.95, -2, rad * 0.25, 4);
    } else if (op.id === 'arcanist') {
      // Floating prism + orbiting energy ring
      ctx.beginPath();
      ctx.moveTo(rad * 0.92, 0);
      ctx.lineTo(-rad * 0.65, rad * 0.7);
      ctx.lineTo(-rad * 0.45, 0);
      ctx.lineTo(-rad * 0.65, -rad * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(233,213,255,0.65)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.88, -0.8, 0.8);
      ctx.stroke();
    } else if (op.id === 'cryo') {
      // Dual counter-rotating hexagonal cryo crystal
      ctx.rotate(this.elapsed * 0.85);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const px = Math.cos(a) * rad * 0.8;
        const py = Math.sin(a) * rad * 0.8;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ecfeff';
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.26, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Reaper twin crescent blades
      ctx.beginPath();
      ctx.moveTo(rad * 0.98, 0);
      ctx.lineTo(-rad * 0.15, rad * 0.9);
      ctx.lineTo(-rad * 0.55, 0);
      ctx.lineTo(-rad * 0.15, -rad * 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#fecdd3';
      ctx.beginPath();
      ctx.moveTo(rad * 0.2, 0);
      ctx.lineTo(-rad * 0.35, 0);
      ctx.stroke();
    }
    ctx.restore();

    // Rank chevrons bottom
    ctx.fillStyle = op.level === 3 ? '#fde047' : '#e2e8f0';
    ctx.font = `900 ${Math.max(8, Math.floor(ts * 0.14))}px ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('▲'.repeat(op.level), 0, rad + 10);

    // Active stun / blocking / ready badge
    if (op.stunTimer > 0) {
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(0, 0, rad + 6, this.elapsed * 6, this.elapsed * 6 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(24, 14, 4, 0.94)';
      ctx.fillRect(-18, -rad - 15, 36, 12);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1;
      ctx.strokeRect(-18, -rad - 15, 36, 12);
      ctx.fillStyle = '#fde68a';
      ctx.font = '900 8px ui-monospace, monospace';
      ctx.fillText('STUN', 0, -rad - 6);
    } else if (op.blockingIds.length > 0) {
      const defStats = getOpStatsAtLevel(def, op.level, this.save);
      ctx.fillStyle = 'rgba(24, 16, 4, 0.92)';
      ctx.fillRect(-16, -rad - 15, 32, 12);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1;
      ctx.strokeRect(-16, -rad - 15, 32, 12);
      ctx.fillStyle = '#fde68a';
      ctx.font = '800 8px ui-monospace, monospace';
      ctx.fillText(`B ${op.blockingIds.length}/${defStats.blockMax}`, 0, -rad - 6);
    } else if (spRatio >= 1) {
      ctx.fillStyle = '#fde047';
      ctx.font = '900 9px ui-monospace, monospace';
      ctx.fillText('RDY', 0, -rad - 5);
    }

    ctx.restore();
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, e: ActiveEnemy, ts: number): void {
    const p = this.gridToPx(e.x, e.y);
    const r = e.def.radius * ts;

    ctx.save();
    ctx.translate(p.x, p.y);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.65, r * 0.85, r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body silhouette with directional speed/armor accents
    ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : e.slowTimer > 0 ? '#38bdf8' : e.def.color;
    ctx.strokeStyle = e.def.accent;
    ctx.lineWidth = e.kind === 'boss' ? 3 : 1.6;
    if (e.kind === 'runner' || e.kind === 'swarm') {
      if (e.kind === 'runner' && e.blockedByOpUid === null) {
        ctx.strokeStyle = 'rgba(249,115,22,0.45)';
        ctx.beginPath();
        ctx.moveTo(-r * 1.4, -r * 0.25); ctx.lineTo(-r * 0.8, -r * 0.25);
        ctx.moveTo(-r * 1.5, r * 0.25); ctx.lineTo(-r * 0.8, r * 0.25);
        ctx.stroke();
        ctx.strokeStyle = e.def.accent;
      }
      ctx.beginPath();
      ctx.moveTo(r, 0);
      ctx.lineTo(0, r * 0.82);
      ctx.lineTo(-r, 0);
      ctx.lineTo(0, -r * 0.82);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (e.kind === 'armored' || e.kind === 'boss') {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + (e.kind === 'boss' ? this.elapsed * 0.4 : 0);
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Inner armored plate hexagon
      ctx.strokeStyle = e.kind === 'boss' ? '#fde68a' : 'rgba(226,232,240,0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + (e.kind === 'boss' ? -this.elapsed * 0.6 : 0);
        const px = Math.cos(a) * r * 0.55;
        const py = Math.sin(a) * r * 0.55;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (e.kind === 'cipher') {
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Orbiting Cipher Shield ring
    if (e.cipherShield > 0) {
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, r + 5, this.elapsed * 2, this.elapsed * 2 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Crisp micro HP bar + real-time Cipher Shield bar
    const bw = Math.max(24, r * 2.1);
    const by = -r - 9;
    ctx.fillStyle = 'rgba(2,6,23,0.86)';
    ctx.fillRect(-bw * 0.5, by, bw, 4);
    ctx.fillStyle = e.kind === 'boss' ? '#fbbf24' : '#f43f5e';
    ctx.fillRect(-bw * 0.5, by, bw * Math.max(0, e.hp / e.maxHp), 4);

    if (e.cipherShield > 0 && e.maxCipherShield > 0) {
      const sby = by - 5;
      ctx.fillStyle = 'rgba(2,6,23,0.88)';
      ctx.fillRect(-bw * 0.5, sby, bw, 3.5);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(-bw * 0.5, sby, bw * Math.max(0, Math.min(1, e.cipherShield / e.maxCipherShield)), 3.5);
    }

    // Floating stealth CET-6 word tag above Cipher elites & Bosses (highlights in gold when paired with active WORD STREAM)
    if (e.wordTag && e.cipherShield > 0) {
      const tagBaseY = e.maxCipherShield > 0 ? by - 20 : by - 16;
      const isResonating = this.ambientWord?.word === e.wordTag;
      ctx.font = '800 10px ui-monospace, system-ui, sans-serif';
      const tw = ctx.measureText(e.wordTag).width + 10;
      const minX = 8 - p.x;
      const maxX = this.viewW - tw - 8 - p.x;
      const boxX = Math.max(minX, Math.min(maxX, -tw * 0.5));
      ctx.fillStyle = isResonating ? 'rgba(24,18,6,0.94)' : 'rgba(2,6,23,0.88)';
      ctx.fillRect(boxX, tagBaseY, tw, 13);
      ctx.strokeStyle = isResonating ? 'rgba(251,191,36,0.9)' : 'rgba(34,211,238,0.65)';
      ctx.lineWidth = isResonating ? 1.4 : 1;
      ctx.strokeRect(boxX, tagBaseY, tw, 13);
      ctx.fillStyle = isResonating ? '#fde68a' : '#cffafe';
      ctx.textAlign = 'center';
      ctx.fillText(e.wordTag, boxX + tw * 0.5, tagBaseY + 10);
    }

    ctx.restore();
  }

  private computeNextWavePreview(): Array<{
    laneIndex: number;
    enemies: Array<{ kind: EnemyKind; name: string; count: number; color: string; hint: string }>;
  }> {
    const waveDef = this.op.waves[this.waveIndex];
    if (!waveDef) return [];
    const byLane = new Map<number, Map<EnemyKind, number>>();
    for (const grp of waveDef.groups) {
      const laneIdx = Math.min(grp.laneIndex, Math.max(0, this.expandedLanes.length - 1));
      let laneMap = byLane.get(laneIdx);
      if (!laneMap) {
        laneMap = new Map();
        byLane.set(laneIdx, laneMap);
      }
      laneMap.set(grp.enemy, (laneMap.get(grp.enemy) ?? 0) + grp.count);
    }
    return Array.from(byLane.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([laneIndex, counts]) => ({
        laneIndex,
        enemies: Array.from(counts.entries()).map(([kind, count]) => ({
          kind,
          name: ENEMIES[kind].name,
          count,
          color: ENEMIES[kind].color,
          hint: ENEMY_HINTS[kind],
        })),
      }));
  }

  private emitHud(): void {
    const selOp = this.operators.find((o) => o.uid === this.selectedDeployedUid);
    let selectedDeployed: DeployedOpSnapshot | null = null;
    if (selOp) {
      const def = OPERATORS[selOp.id];
      const stats = getOpStatsAtLevel(def, selOp.level, this.save);
      const nextLv = selOp.level < 3 ? ((selOp.level + 1) as 2 | 3) : null;
      const nextComputed = nextLv ? getOpStatsAtLevel(def, nextLv, this.save) : null;
      selectedDeployed = {
        uid: selOp.uid,
        id: selOp.id,
        code: def.code,
        name: def.name,
        level: selOp.level,
        col: selOp.col,
        row: selOp.row,
        damage: stats.damage,
        range: stats.range,
        attackInterval: stats.attackInterval,
        blockCount: selOp.blockingIds.length,
        blockMax: stats.blockMax,
        sp: selOp.sp,
        maxSp: def.skillMaxSp,
        skillName: def.skillName,
        skillDesc: def.skillDesc,
        skillReady: selOp.sp >= def.skillMaxSp && selOp.stunTimer <= 0,
        upgradeCost: getOpUpgradeCost(def, selOp.level),
        retreatRefund: Math.floor(selOp.totalInvested * this.getRetreatRefundRatio()),
        kills: selOp.kills,
        color: def.color,
        accent: def.accent,
        onLane: this.laneTileSet.has(`${selOp.col},${selOp.row}`),
        priority: selOp.priority,
        stunTimer: selOp.stunTimer,
        nextStats: nextComputed
          ? {
              damage: nextComputed.damage,
              range: nextComputed.range,
              blockMax: nextComputed.blockMax,
            }
          : null,
      };
    }
    const quickSkills: QuickSkillSnapshot[] = this.operators
      .map((op) => {
        const def = OPERATORS[op.id];
        return {
          uid: op.uid,
          id: op.id,
          code: def.code,
          name: def.name,
          skillName: def.skillName,
          sp: op.sp,
          maxSp: def.skillMaxSp,
          skillReady: op.sp >= def.skillMaxSp && op.stunTimer <= 0,
          color: def.color,
          accent: def.accent,
        };
      })
      .sort((a, b) => Number(b.skillReady) - Number(a.skillReady) || b.sp / b.maxSp - a.sp / a.maxSp);

    const boss = this.enemies.find((e) => e.kind === 'boss');
    const nextWavePreview =
      !this.waveActive && this.waveIndex < this.op.waves.length ? this.computeNextWavePreview() : [];
    const waveBonusDp =
      !this.prepPhase && !this.waveActive && this.waveIndex < this.op.waves.length
        ? Math.max(4, Math.round(this.waveCooldown * 2))
        : 0;
    this.onHudUpdate({
      screen: this.screen,
      opId: this.op.id,
      opCode: this.op.code,
      opName: this.op.name,
      continentId: this.op.continentId,
      waveIndex: this.waveIndex,
      totalWaves: this.op.waves.length,
      prepPhase: this.prepPhase,
      waveCooldown: this.waveCooldown,
      waveActive: this.waveActive,
      enemiesRemaining: this.enemies.length + this.pendingSpawns.length,
      kills: this.kills,
      coreHp: this.coreHp,
      maxCoreHp: this.maxCoreHp,
      dp: this.dp,
      maxDp: MAX_DP,
      dpRegenRate: 1.1 + (this.save.techLevels.dpRate ?? 0) * 0.12,
      speedMul: this.speedMul,
      selectedCardId: this.selectedCardId,
      selectedDeployed,
      cipher: this.cipher ? { ...this.cipher } : null,
      cipherCooldown: this.cipherCooldown,
      cipherReady: !this.prepPhase && !this.cipher && this.cipherCooldown <= 0,
      canForceCipher: this.canForceCipherNow(),
      cipherStreak: this.cipherStreak,
      overclockTimer: this.overclockTimer,
      slowMoActive: Boolean(this.cipher && !this.cipher.resolved),
      nextWavePreview,
      waveBonusDp,
      bossAlert: boss
        ? {
            name: boss.def.name,
            hp: Math.max(0, Math.round(boss.hp)),
            maxHp: boss.maxHp,
            abilityLabel: BOSS_ABILITY_LABELS[this.op.bossAbility],
          }
        : null,
      ambientWord: this.ambientWord
        ? {
            id: this.ambientWord.id,
            vocabId: this.ambientWord.vocabId,
            word: this.ambientWord.word,
            phonetic: this.ambientWord.phonetic,
            pos: this.ambientWord.pos,
            meaning: this.ambientWord.meaning,
            exampleEn: this.ambientWord.exampleEn,
            source: this.ambientWord.source,
          }
        : null,
      toast: this.toast
        ? { id: this.toast.id, text: this.toast.text, tone: this.toast.tone, word: this.toast.word }
        : null,
      onboardingStep: this.onboardingStep,
      summary: this.summary,
      deployedCount: this.operators.length,
      maxDeployCap: MAX_DEPLOY_CAP,
      quickSkills,
      continuousDeploy: this.continuousDeploy,
      canRetryFinalWave: this.finalWaveSnapshot !== null,
      saveVersion: this.saveVersion,
    });
  }
}
