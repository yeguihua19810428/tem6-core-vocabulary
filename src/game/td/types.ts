import type { ContinentId, MistakeRecord, VocabItem } from '../../types';
import type { GameSave, WordMasteryEntry } from '../types';

export type TdScreen = 'TITLE' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'DEFEAT';

export type TileKind = 'void' | 'ground' | 'high' | 'spawn' | 'core';

export type OperatorId = 'vanguard' | 'sniper' | 'arcanist' | 'cryo' | 'reaper';

export type PlacementKind = 'ground' | 'high';

export type EnemyKind = 'runner' | 'trooper' | 'armored' | 'swarm' | 'cipher' | 'boss';

export type TargetPriority = 'first' | 'low_hp' | 'armored';

export interface GridCoord {
  c: number;
  r: number;
}

export interface OperatorDef {
  id: OperatorId;
  code: string;
  name: string;
  roleLabel: string;
  placement: PlacementKind;
  cost: number;
  color: string;
  accent: string;
  range: number; // in tiles
  damage: number;
  attackInterval: number; // seconds
  blockMax: number;
  splashRadius: number; // in tiles (0 = single target)
  slowFactor: number; // 0..1 (e.g., 0.45 slows to 55% speed)
  slowDuration: number;
  isTrueDmg: boolean;
  dpPerAttack: number;
  executeRatio: number; // extra dmg below HP ratio
  skillName: string;
  skillDesc: string;
  skillMaxSp: number;
  priority: TargetPriority;
  summary: string;
}

export interface EnemyDef {
  kind: EnemyKind;
  name: string;
  color: string;
  accent: string;
  radius: number; // fraction of tile size
  maxHp: number;
  speed: number; // tiles per second
  armor: number; // flat physical dmg reduction ratio 0..0.75
  dpReward: number;
  coreDmg: number;
  score: number;
  hasCipherShield?: boolean;
}

export interface WaveSpawnGroup {
  enemy: EnemyKind;
  count: number;
  interval: number; // seconds between spawns
  laneIndex: number;
  startDelay: number;
  hpMul?: number;
}

export interface WaveDef {
  groups: WaveSpawnGroup[];
  dpBonus: number;
}

export interface MapLayoutDef {
  id: string;
  name: string;
  cols: number;
  rows: number;
  tiles: TileKind[][];
  lanes: GridCoord[][]; // each lane: list of waypoints from spawn -> core
}

export type BossAbility = 'shield_pulse' | 'emp_stun' | 'swarm_call';

export interface OperationDef {
  id: string; // e.g. s1-01
  code: string; // e.g. SEC-01 // 01
  continentId: ContinentId;
  sectorIndex: number; // 1..7
  opIndex: number; // 1..3
  unitId: string; // primary CET-6 unit id
  unitIds: string[]; // full rotation pool of sector units covering 2,562 words
  name: string;
  themeLabel: string;
  bossAbility: BossAbility;
  mapLayoutId: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  accentColor: string;
  bgTint: string;
  pathGlow: string;
  startingDp: number;
  startingCoreHp: number;
  shardReward: number;
  waves: WaveDef[];
}

export interface TechUpgradeDef {
  id: 'initDp' | 'atkBoost' | 'coreHp' | 'cipherBonus' | 'dpRate' | 'rangeBoost';
  code: string;
  name: string;
  desc: string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
  perLevelLabel: string;
  accent: string;
}

export interface TdSave {
  version: 2;
  shards: number;
  opStars: Record<string, number>; // opId -> 1..3
  totalKills: number;
  totalCiphersSolved: number;
  totalCiphersWrong: number;
  bestCipherStreak: number;
  lastOpId: string;
  onboardingDone: boolean;
  techLevels: Record<TechUpgradeDef['id'], number>;
  wordMastery: Record<string, WordMasteryEntry>;
  mistakes: Record<string, MistakeRecord>;
  audio: {
    bgm: boolean;
    sfx: boolean;
    autoSpeak: boolean;
  };
}

export type CipherMode = 'meaning' | 'cloze' | 'audio';

export interface CipherChallenge {
  id: number;
  mode: CipherMode;
  prompt: string;
  subHint?: string;
  word: VocabItem;
  choices: Array<{ index: number; label: string; isCorrect: boolean }>;
  correctIndex: number;
  wrongPickedIndices: number[];
  resolved: boolean;
  flashCorrect: boolean;
  expiresIn: number;
  maxTime: number;
  targetEnemyUid?: number;
  targetEnemyName?: string;
  isShieldLocked?: boolean;
  revealWord?: boolean;
}

export interface DeployedOpSnapshot {
  uid: number;
  id: OperatorId;
  code: string;
  name: string;
  level: 1 | 2 | 3;
  col: number;
  row: number;
  damage: number;
  range: number;
  attackInterval: number;
  blockCount: number;
  blockMax: number;
  sp: number;
  maxSp: number;
  skillName: string;
  skillDesc: string;
  skillReady: boolean;
  upgradeCost: number | null;
  retreatRefund: number;
  kills: number;
  color: string;
  accent: string;
  onLane: boolean;
  priority: TargetPriority;
  stunTimer: number;
  nextStats: {
    damage: number;
    range: number;
    blockMax: number;
  } | null;
}

export interface QuickSkillSnapshot {
  uid: number;
  id: OperatorId;
  code: string;
  name: string;
  skillName: string;
  sp: number;
  maxSp: number;
  skillReady: boolean;
  color: string;
  accent: string;
}

export interface TdResultSummary {
  victory: boolean;
  opId: string;
  opCode: string;
  opName: string;
  continentId: ContinentId;
  stars: number;
  prevBestStars: number;
  shardsGained: number;
  kills: number;
  leaks: number;
  maxCoreHp: number;
  coreHp: number;
  ciphersSolved: number;
  cipherStreakMax: number;
  clearTimeSec: number;
  unlockedWords: VocabItem[];
  wrongWords: VocabItem[];
  canRetryFinalWave: boolean;
  usedFinalWaveRetry: boolean;
  nextOpId: string | null;
}

export interface AmbientWordBanner {
  id: number;
  vocabId: string;
  word: string;
  phonetic?: string;
  pos?: string;
  meaning: string;
  exampleEn?: string;
  source: 'spawn' | 'kill' | 'wave' | 'prep';
}

export interface TdHudSnapshot {
  screen: TdScreen;
  opId: string;
  opCode: string;
  opName: string;
  continentId: ContinentId;
  waveIndex: number; // 1-based current wave
  totalWaves: number;
  prepPhase: boolean;
  waveCooldown: number; // >0 means player can early-call next wave for DP bonus
  waveActive: boolean;
  enemiesRemaining: number;
  kills: number;
  coreHp: number;
  maxCoreHp: number;
  dp: number;
  maxDp: number;
  dpRegenRate: number;
  speedMul: 1 | 2;
  selectedCardId: OperatorId | null;
  selectedDeployed: DeployedOpSnapshot | null;
  cipher: CipherChallenge | null;
  cipherCooldown: number; // 0 = ready to manually trigger
  cipherReady: boolean;
  canForceCipher: boolean;
  cipherStreak: number;
  overclockTimer: number; // >0 = global ATK SPD boost active
  slowMoActive: boolean; // >0 when Cipher Overclock bullet-time is active
  nextWavePreview: Array<{
    laneIndex: number;
    enemies: Array<{ kind: EnemyKind; name: string; count: number; color: string; hint: string }>;
  }>;
  waveBonusDp: number;
  bossAlert: { name: string; hp: number; maxHp: number; abilityLabel: string } | null;
  ambientWord: AmbientWordBanner | null;
  toast: { id: number; text: string; tone: 'cyan' | 'amber' | 'rose' | 'emerald'; word?: string } | null;
  onboardingStep: 'deploy' | 'cipher' | 'done';
  summary: TdResultSummary | null;
  deployedCount: number;
  maxDeployCap: number;
  quickSkills: QuickSkillSnapshot[];
  continuousDeploy: boolean;
  canRetryFinalWave: boolean;
  saveVersion: number;
}

/**
 * Adapter shape so the existing CodexModal / MistakeBook / 60s Blitz
 * consumes TdSave seamlessly without duplicating modal code.
 */
export function tdSaveToCodexSave(save: TdSave): GameSave {
  return {
    version: 1,
    hasStarted: true,
    playerName: 'COMMANDER',
    job: 'warrior',
    jobTier: 1,
    level: 1,
    exp: 0,
    hp: 100,
    mp: 100,
    coins: save.shards,
    fever: 0,
    lastMapId: save.lastOpId,
    equipped: { weapon: 'w-sword-1', armor: 'a-cloth-1', charm: 'c-star-1' },
    ownedGear: [],
    potions: { 'hp-sm': 0, 'hp-md': 0, 'hp-lg': 0, 'mp-sm': 0, elixir: 0 },
    unlockedPetIds: [],
    activePetId: 'pet-squirrel',
    clearedStageIds: Object.keys(save.opStars),
    stageBestCombo: {},
    wordMastery: save.wordMastery,
    mistakes: save.mistakes,
    totalKills: save.totalKills,
    totalResonanceHits: save.totalCiphersSolved,
    bonusRoomsCleared: 0,
    jumpQuestsCleared: 0,
    elitesDefeated: 0,
    bestWordStreak: save.bestCipherStreak,
    bestTowerFloor: 0,
    bestComboEver: 0,
    totalDodgeCounters: 0,
    dailyStreak: 0,
    unlockedTrails: ['default'],
    activeTrailId: 'default',
    activeTitleId: 'novice',
    starScrolls: 0,
    reforgeStones: 0,
    gearEnhancements: {},
    starPity: {},
    gearAffixes: {},
    unlockedBossRelics: [],
    activeBossRelicId: null,
    petLevels: {},
    monsterKills: {},
    claimedAchievements: [],
    dailyState: {
      dateKey: '',
      questIds: [],
      progress: {
        kills: 0,
        resonance: 0,
        elites: 0,
        combo: 0,
        bosses: 0,
        bonus: 0,
        tower: 0,
      },
      claimedIds: [],
    },
    skillLevels: {},
    passiveLevels: {},
    audio: save.audio,
  };
}
