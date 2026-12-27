export type ContinentId = 'c1' | 'c2' | 'c3' | 'c4' | 'c5' | 'c6' | 'c7';

export type UnitSource = 'builtin' | 'custom';

export interface VocabItem {
  id: string;
  word: string;
  ukIpa: string;
  usIpa: string;
  /** Default display phonetic (same as ukIpa) */
  phonetic: string;
  meaning: string;
  pos: string;
  variant?: string;
  hint: string;
  exampleEn: string;
  exampleZh: string;
  continentId: ContinentId;
}

export interface UnitSummary {
  id: string;
  continentId: ContinentId;
  stageNumber: number;
  label: string;
  title: string;
  wordCount: number;
  source: UnitSource;
  previewWords: string[];
}

export interface CurriculumUnit extends UnitSummary {
  words: VocabItem[];
}

export interface ContinentMeta {
  id: ContinentId;
  index: number;
  name: string;
  shortName: string;
  theme: string;
  subtitle: string;
  unitCount: number;
  wordCount: number;
  accentColor: string;
  softColor: string;
  badgeColor: string;
  mapX: number;
  mapY: number;
  requiredStars: number;
  islandType: 'observatory' | 'senate' | 'alchemy' | 'harbor' | 'library' | 'mirror' | 'rotunda';
}

export interface CompanionPet {
  id: string;
  name: string;
  species: string;
  unlockCostStars: number;
  unlockCostCoins: number;
  description: string;
  battleCry: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
}

export interface MistakeRecord {
  vocabId: string;
  word: string;
  ukIpa: string;
  usIpa: string;
  phonetic: string;
  meaning: string;
  variant?: string;
  hint: string;
  exampleEn: string;
  exampleZh: string;
  unitId: string;
  unitLabel: string;
  continentId: ContinentId;
  errorCount: number;
  streakCorrect: number;
  lastWrongAt: number;
  mastered: boolean;
  /** SRS fields (epoch ms & interval in days) */
  nextReviewAt?: number;
  intervalDays?: number;
}

export interface AudioPrefs {
  bgmEnabled: boolean;
  sfxEnabled: boolean;
  speechRate: number;
}

export interface UserProgress {
  coins: number;
  unitStars: Record<string, number>;
  arenaCleared: Record<string, boolean>;
  unlockedPets: string[];
  activePetId: string;
  freeExploreMode: boolean;
  audioPrefs: AudioPrefs;
  mistakes: Record<string, MistakeRecord>;
  customUnits: CurriculumUnit[];
  /** Last visited stage id for quick resume */
  lastUnitId?: string;
}

export type AppScreen =
  | 'world-map'
  | 'unit-preview'
  | 'arena'
  | 'shield-boss'
  | 'treasure-win'
  | 'mistake-book'
  | 'pet-hub';

export type ArenaMode = 'full' | 'quick';

export interface ArenaSessionResult {
  unitId: string;
  score: number;
  totalQuestions: number;
  correctCount: number;
  wrongVocabIds: string[];
  bestCombo: number;
  mode: ArenaMode;
}

export interface ShieldSessionResult {
  unitId: string;
  totalWords: number;
  firstTryPerfect: number;
  wrongVocabIds: string[];
  coinsEarned: number;
  starsEarned: number;
}
