import type { ContinentId, MistakeRecord, VocabItem } from '../types';

export type GameScreenState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'STAGE_CLEAR' | 'GAME_OVER';

export type JobId = 'warrior' | 'mage' | 'archer' | 'thief';
export type JobTier = 1 | 2 | 3;

export type GearSlot = 'weapon' | 'armor' | 'charm';
export type PotionId = 'hp-sm' | 'hp-md' | 'hp-lg' | 'mp-sm' | 'elixir';

export type BiomeId = 'town' | 'bonus' | 'jump' | 'tower' | ContinentId;
export type NpcModalType = 'shop' | 'mentor' | 'codex' | null;

export type AffixId = 'atk' | 'crit' | 'critDmg' | 'bossDmg' | 'speed' | 'lifesteal' | 'coin' | 'resonance' | 'mpRegen' | 'hp';
export type EliteAffix = 'swift' | 'armored' | 'vampiric' | 'storm' | 'rich';

export interface GearAffix {
  id: AffixId;
  rarity: 'common' | 'rare' | 'epic' | 'legend';
  label: string;
  value: number;
  color: string;
}

export interface BossRelicDef {
  id: string;
  continentId: ContinentId;
  name: string;
  sourceBoss: string;
  color: string;
  desc: string;
  effectTag: string;
}

export interface PetSkillDef {
  id: string;
  name: string;
  cooldown: number;
  desc: string;
  color: string;
}

export interface BouncePad {
  id: string;
  x: number;
  y: number; // ground/platform foot y
  w: number;
  power: number;
  bounceAnim: number;
}

export interface WindZone {
  id: string;
  x: number;
  y: number; // top y
  w: number;
  h: number;
  lift: number;
}

export interface ExplosiveBarrel {
  id: number;
  x: number;
  y: number; // ground foot y
  hp: number;
  maxHp: number;
  hitFlash: number;
  exploded: boolean;
}

export interface DelayedBomb {
  id: number;
  x: number;
  y: number;
  timer: number;
  maxTimer: number;
  damage: number;
  radius: number;
}

export type TrailSkinId = 'default' | 'flame' | 'thunder' | 'aurora';
export type PlayerTitleId = 'novice' | 'dodger' | 'skyrunner' | 'abyss' | 'sss';

export interface DailyQuestDef {
  id: string;
  title: string;
  desc: string;
  metric: 'kills' | 'resonance' | 'elites' | 'combo' | 'bosses' | 'bonus' | 'tower';
  target: number;
  rewardCoins: number;
  rewardScrolls: number;
  rewardStones: number;
  rewardExp: number;
}

export interface DailyQuestState {
  dateKey: string;
  questIds: string[];
  progress: Record<DailyQuestDef['metric'], number>;
  claimedIds: string[];
}

export interface MonsterCodexEntry {
  id: string;
  name: string;
  biomeName: string;
  color: string;
  isBoss: boolean;
  thresholds: [number, number, number];
  bonusLabel: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  desc: string;
  color: string;
  rewardCoins: number;
  rewardScrolls: number;
  rewardStones: number;
  statBonusLabel: string;
  check: (save: GameSave) => { cur: number; target: number };
}

export interface SkillDef {
  key: 'X' | 'C' | 'V';
  id: string;
  name: string;
  mpCost: number;
  cooldown: number; // seconds
  desc: string;
  accent: string;
  minTier: JobTier;
}

export interface PassiveDef {
  id: string;
  name: string;
  desc: string;
  maxLevel: number;
  accent: string;
  perLevelLabel: string;
}

export interface MobilityDef {
  id: string;
  name: string;
  cooldown: number;
  desc: string;
  accent: string;
  airTrait: string;
  maxJumps: number;
}

export interface JobDef {
  id: JobId;
  name: string;
  tiers: Record<JobTier, { title: string; badge: string }>;
  englishTag: string;
  tagline: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  weaponKind: 'sword' | 'staff' | 'bow' | 'dagger';
  baseHp: number;
  baseMp: number;
  baseAtk: number;
  baseDef: number;
  speed: number;
  jumpVel: number;
  critBase: number; // 0..1
  attackCooldown: number;
  attackRange: number;
  doubleJump: boolean;
  mobility: MobilityDef;
  passives: [PassiveDef, PassiveDef, PassiveDef];
  skills: [SkillDef, SkillDef, SkillDef];
}

export interface EquipmentItem {
  id: string;
  name: string;
  slot: GearSlot;
  tier: 1 | 2 | 3 | 4;
  jobLock?: JobId;
  price: number;
  atkBonus: number;
  defBonus: number;
  hpBonus: number;
  mpBonus: number;
  critBonus: number;
  speedBonus: number;
  color: string;
  desc: string;
}

export interface PotionDef {
  id: PotionId;
  name: string;
  shortLabel: string;
  price: number;
  hpRestore: number; // 0..1 fraction if <= 1 else flat
  mpRestore: number;
  color: string;
  desc: string;
}

export interface MonsterArchetype {
  id: string;
  name: string;
  shape: 'slime' | 'mushroom' | 'beetle' | 'ghost' | 'sprite' | 'crab' | 'owl' | 'golem' | 'bat' | 'fox';
  bodyColor: string;
  capColor: string;
  eyeColor: string;
  size: number; // base radius/scale
  hpMul: number;
  atkMul: number;
  speed: number;
  jumpChance: number;
  flying?: boolean;
}

export interface BiomeTheme {
  id: BiomeId;
  name: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  sunColor: string;
  farHillColor: string;
  midHillColor: string;
  nearPropColor: string;
  groundFill: string;
  groundCap: string;
  groundAccent: string;
  platformFill: string;
  platformCap: string;
  ropeColor: string;
  ambientKind: 'leaf' | 'petal' | 'spark' | 'dust' | 'bubble' | 'snow' | 'star' | 'feather';
  ambientColor: string;
  landmarkStyle: 'village' | 'meadow' | 'forest' | 'harbor' | 'library' | 'tower' | 'mirror' | 'citadel';
  monsters: [MonsterArchetype, MonsterArchetype, MonsterArchetype];
  boss: MonsterArchetype & { bossTitle: string };
}

export interface Platform {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  oneWay: boolean;
  style?: 'ground' | 'float' | 'bridge' | 'ledge';
  baseX?: number;
  baseY?: number;
  moveAxis?: 'x' | 'y';
  moveRange?: number;
  moveSpeed?: number;
  movePhase?: number;
  dx?: number;
  dy?: number;
}

export interface Ladder {
  id: string;
  x: number;
  yTop: number;
  yBottom: number;
  kind: 'ladder' | 'rope';
}

export interface Portal {
  id: string;
  x: number;
  y: number; // foot y
  label: string;
  sublabel?: string;
  target: 'town' | 'world-map' | 'next-stage' | 'prev-stage' | 'bonus-room' | 'bonus-exit' | 'jump-quest' | 'jump-finish' | 'tower';
  stageId?: string;
  color: string;
}

export interface NpcEntity {
  id: string;
  name: string;
  title: string;
  x: number;
  y: number; // foot y
  role: 'shop' | 'mentor' | 'codex';
  cloakColor: string;
  hairColor: string;
  accentColor: string;
  greeting: string;
}

export interface PropDecor {
  x: number;
  y: number;
  kind: 'tree' | 'lamp' | 'sign' | 'house' | 'bush' | 'flower' | 'banner' | 'crystal' | 'barrel' | 'books' | 'arch';
  scale: number;
  color?: string;
}

export interface MapDef {
  id: string;
  biomeId: BiomeId;
  name: string;
  stageNumber: number; // 0 for town
  continentId?: ContinentId;
  width: number;
  height: number;
  groundY: number;
  isTown: boolean;
  isBossStage: boolean;
  isBonusRoom?: boolean;
  isJumpQuest?: boolean;
  isTowerFloor?: boolean;
  towerFloor?: number;
  towerRiskMode?: boolean;
  isDailyRun?: boolean;
  spawnX: number;
  spawnY: number;
  platforms: Platform[];
  ladders: Ladder[];
  bouncePads?: BouncePad[];
  windZones?: WindZone[];
  barrels?: ExplosiveBarrel[];
  portals: Portal[];
  npcs: NpcEntity[];
  props: PropDecor[];
  monsterSpawns: Array<{ x: number; y: number; platformIndex: number }>;
  killGoal: number;
}

export interface PlayerState {
  x: number;
  y: number; // bottom-center foot y
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  jumpsUsed: number;
  dropThroughTimer: number;
  climbing: boolean;
  climbLadderId: string | null;
  attackTimer: number;
  attackDuration: number;
  attackComboStep: number;
  attackCooldown: number;
  invulnTimer: number;
  hurtTimer: number;
  walkCycle: number;
  skillCooldowns: Record<'X' | 'C' | 'V', number>;
  dashCooldown: number;
  dashTimer: number;
  dashCritReady: boolean;
  petSkillCooldown: number;
  critBuffTimer: number;
  feverTimer: number;
  shieldBuffTimer: number;
  plunging?: boolean;
  blinkTrail: Array<{ x: number; y: number; life: number }>;
}

export interface MonsterEntity {
  id: number;
  archetype: MonsterArchetype;
  x: number;
  y: number; // foot y
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  atk: number;
  expReward: number;
  coinReward: number;
  patrolMinX: number;
  patrolMaxX: number;
  groundY: number;
  baseY: number;
  stateTimer: number;
  hitFlash: number;
  knockbackTimer: number;
  stunTimer: number;
  hopPhase: number;
  wordId?: string;
  wordText?: string;
  isResonanceTarget: boolean;
  isBoss: boolean;
  isGolden?: boolean;
  isChest?: boolean;
  eliteAffix?: EliteAffix;
  stormTimer?: number;
  isBountyWord?: boolean;
}

export interface BossTelegraph {
  id: number;
  kind: 'meteor' | 'beam' | 'wave';
  x: number;
  y: number;
  w: number; // width for beam/wave or radius*2 for meteor
  h: number;
  dir: 1 | -1;
  warnTime: number;
  elapsed: number;
  damage: number;
  resolved: boolean;
  color: string;
}

export interface BossShieldState {
  active: boolean;
  wordChallenge: WordChallenge | null;
  orbs: RuneOrb[];
  triggeredAt60: boolean;
  triggeredAt30: boolean;
  breakStunTimer: number;
  attackTimer: number;
  patternTimer: number;
  phase: 1 | 2 | 3;
  summonCount: number;
  enraged: boolean;
  telegraphs: BossTelegraph[];
}

export interface RuneOrb {
  id: number;
  label: string;
  choiceIndex: number;
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  radius: number;
  phase: number;
  hitFlash: number;
}

export interface Projectile {
  id: number;
  fromPlayer: boolean;
  kind: 'bolt' | 'arrow' | 'star' | 'nova' | 'wave' | 'bossOrb' | 'bossWave' | 'petSpark' | 'feather';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  isCrit: boolean;
  pierce: number;
  hitIds: Set<number>;
  life: number;
  maxLife: number;
  color: string;
  rotation: number;
}

export interface SlashEffect {
  x: number;
  y: number;
  facing: 1 | -1;
  radius: number;
  color: string;
  accent: string;
  kind: 'arc' | 'thrust' | 'shockwave' | 'pillar' | 'cross' | 'burst';
  life: number;
  maxLife: number;
}

export interface LootDrop {
  id: number;
  kind: 'coin' | 'gem' | 'hpOrb' | 'mpOrb' | 'scroll' | 'chest';
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  word?: VocabItem;
  life: number;
  grounded: boolean;
  bobPhase: number;
}

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  vy: number;
  text: string;
  subtext?: string;
  color: string;
  stroke: string;
  size: number;
  life: number;
  maxLife: number;
  isCrit: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  shape?: 'circle' | 'star' | 'diamond' | 'ring';
}

export interface WordChallenge {
  word: VocabItem;
  choices: Array<{
    meaning: string;
    isCorrect: boolean;
    index: number;
  }>;
  correctIndex: number;
  isBossShield: boolean;
  wrongPickedIndices: number[];
  resolved: boolean;
  flashCorrect: boolean;
}

export interface WordMasteryEntry {
  correct: number;
  wrong: number;
  seen?: number;
  lastSeenAt: number;
}

export interface GameSave {
  version: 1;
  hasStarted: boolean;
  playerName: string;
  job: JobId;
  jobTier: JobTier;
  level: number;
  exp: number;
  hp: number;
  mp: number;
  coins: number;
  fever: number;
  lastMapId: string; // 'town' or stageId
  equipped: {
    weapon: string;
    armor: string;
    charm: string;
  };
  ownedGear: string[];
  potions: Record<PotionId, number>;
  unlockedPetIds: string[];
  activePetId: string;
  clearedStageIds: string[];
  stageBestCombo: Record<string, number>;
  wordMastery: Record<string, WordMasteryEntry>;
  mistakes: Record<string, MistakeRecord>;
  totalKills: number;
  totalResonanceHits: number;
  bonusRoomsCleared: number;
  jumpQuestsCleared: number;
  elitesDefeated: number;
  bestWordStreak: number;
  bestTowerFloor: number;
  bestJumpQuestSec?: number;
  bestComboEver?: number;
  totalDodgeCounters?: number;
  dailyStreak?: number;
  lastDailyClearDate?: string;
  unlockedTrails?: TrailSkinId[];
  activeTrailId?: TrailSkinId;
  activeTitleId?: PlayerTitleId;
  starScrolls: number;
  reforgeStones: number;
  gearEnhancements: Record<string, number>;
  starPity: Record<string, number>;
  gearAffixes: Record<string, GearAffix>;
  unlockedBossRelics: string[];
  activeBossRelicId: string | null;
  petLevels: Record<string, number>;
  monsterKills: Record<string, number>;
  claimedAchievements: string[];
  dailyState: DailyQuestState;
  skillLevels: Record<string, number>;
  passiveLevels: Record<string, number>;
  tutorialDone?: boolean;
  tutorialRewardClaimed?: boolean;
  audio: {
    bgm: boolean;
    sfx: boolean;
    autoSpeak: boolean;
  };
}

export interface ComputedStats {
  maxHp: number;
  maxMp: number;
  atk: number;
  def: number;
  critRate: number;
  critDamageMul: number;
  moveSpeed: number;
  mpRegenBonus: number;
  hpRegenBonus: number;
  skillCdMul: number;
  dashCdMul: number;
  bossDmgMul: number;
  shieldDurBonus: number;
  lifestealOnCrit: number;
  extraPierce: number;
  resonanceBonusMul: number;
  feverChargeMul: number;
  coinBonus: number;
  expBonus: number;
  critSplash: boolean;
  dashCritGuaranteed: boolean;
  activeSetName: string | null;
  activeSetSummary: string | null;
  petName: string;
  petBonusLabel: string;
  petLevel: number;
  weaponStar: number;
}

export interface StageSummary {
  victory: boolean;
  stageId: string;
  stageName: string;
  continentId?: ContinentId;
  expGained: number;
  coinsGained: number;
  kills: number;
  maxCombo: number;
  resonanceHits: number;
  wordsMasteredInStage: VocabItem[];
  nextStageId: string | null;
  leveledUp: boolean;
  canAdvanceJob: boolean;
  isFirstClear: boolean;
  isTowerFloor?: boolean;
  towerFloor?: number;
  scrollsGained?: number;
  stonesGained?: number;
  relicDroppedName?: string | null;
  clearTimeSec?: number;
  styleRank?: StyleRank;
  isNewSpeedRecord?: boolean;
  bestJumpQuestSec?: number;
  dodgeCounters?: number;
  isDailyRun?: boolean;
  dailyStreak?: number;
  towerRiskMode?: boolean;
}

export type StyleRank = 'D' | 'C' | 'B' | 'A' | 'S' | 'SS' | 'SSS';

export type RunBuffId =
  | 'atk'
  | 'crit'
  | 'speed'
  | 'lifesteal'
  | 'cdr'
  | 'fever'
  | 'heal'
  | 'bossDmg'
  | 'feather'
  | 'bomb'
  | 'chain'
  | 'echo';

export interface RogueliteBuffOption {
  id: RunBuffId;
  word: VocabItem;
  effectTitle: string;
  effectDesc: string;
  accent: string;
  isMechanic?: boolean;
}

export interface ChestGambleState {
  word: VocabItem;
  choices: Array<{
    meaning: string;
    isCorrect: boolean;
    index: number;
  }>;
  correctIndex: number;
  baseCoins: number;
  jackpotCoins: number;
  jackpotScrolls: number;
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
  attack: boolean;
  skillX: boolean;
  skillC: boolean;
  skillV: boolean;
  dash: boolean;
  petSkill: boolean;
}

export type TutorialStepId =
  | 'move_jump'
  | 'enter_stage'
  | 'attack'
  | 'dash'
  | 'kill'
  | 'word'
  | 'done';

export interface TutorialHudState {
  active: boolean;
  step: TutorialStepId;
  index: number;
  total: number;
  moved: boolean;
  jumped: boolean;
}

export interface HudSnapshot {
  screen: GameScreenState;
  mapId: string;
  mapName: string;
  biomeId: BiomeId;
  continentId?: ContinentId;
  isTown: boolean;
  isBossStage: boolean;
  isBonusRoom: boolean;
  isJumpQuest: boolean;
  isTowerFloor: boolean;
  towerFloor: number;
  bonusTimeLeft: number;
  bonusPortalHint: boolean;
  wordStreak: number;
  wordStreakTierLabel: string | null;
  resonanceCharge: number;
  styleRank: StyleRank;
  styleTag: string;
  dodgeCounters: number;
  runBuffTags: string[];
  buffChoice: RogueliteBuffOption[] | null;
  gamble: ChestGambleState | null;
  synergyActive: boolean;
  bossIntro: { name: string; title: string; englishTag: string } | null;
  ultBanner: { word: string; meaning: string; accent: string } | null;
  claimableCount: number;
  stageProgress: {
    kills: number;
    goal: number;
    wordsCleared: number;
    wordsTotal: number;
  };
  player: {
    x: number;
    y: number;
    mapW: number;
    mapH: number;
    job: JobId;
    jobTier: JobTier;
    jobTitle: string;
    level: number;
    hp: number;
    maxHp: number;
    mp: number;
    maxMp: number;
    exp: number;
    expNext: number;
    coins: number;
    starScrolls: number;
    reforgeStones: number;
    fever: number;
    feverActive: boolean;
    feverTimeLeft: number;
    shieldActive: boolean;
    combo: number;
    canAdvanceJob: boolean;
    skillPoints: number;
    dashCooldown: number;
    dashMaxCooldown: number;
    petSkillCooldown: number;
    petSkillMaxCooldown: number;
    petSkillName: string;
    petSkillColor: string;
    skillCooldowns: Record<'X' | 'C' | 'V', number>;
  };
  boss: {
    name: string;
    title: string;
    hp: number;
    maxHp: number;
    phase: 1 | 2 | 3;
    enraged: boolean;
    shieldActive: boolean;
    shieldWord?: string;
    shieldPhonetic?: string;
    stunned: boolean;
  } | null;
  challenge: WordChallenge | null;
  nearbyNpc: NpcEntity | null;
  nearbyPortal: Portal | null;
  toast: { id: number; word?: string; text: string; tone: 'gold' | 'green' | 'amber' | 'sky' } | null;
  potions: Record<PotionId, number>;
  audio: GameSave['audio'];
  miniEntities: Array<{ x: number; y: number; kind: 'monster' | 'boss' | 'npc' | 'portal' | 'target' | 'bonus' }>;
  summary: StageSummary | null;
  tutorial: TutorialHudState | null;
  saveVersion: number;
}
