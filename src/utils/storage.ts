import { AudioPrefs, CurriculumUnit, MistakeRecord, UserProgress, VocabItem } from '../types';

const STORAGE_KEY = 'cet6-floating-academy-v1';

export const DEFAULT_AUDIO_PREFS: AudioPrefs = {
  bgmEnabled: true,
  sfxEnabled: true,
  speechRate: 0.95,
};

export function createDefaultProgress(): UserProgress {
  return {
    coins: 120,
    unitStars: {},
    arenaCleared: {},
    unlockedPets: ['pet-squirrel'],
    activePetId: 'pet-squirrel',
    freeExploreMode: true,
    audioPrefs: { ...DEFAULT_AUDIO_PREFS },
    mistakes: {},
    customUnits: [],
    lastUnitId: 'c1-s1',
  };
}

function sanitizeMistake(raw: unknown): MistakeRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const vocabId = typeof r.vocabId === 'string' ? r.vocabId : '';
  const word = typeof r.word === 'string' ? r.word : '';
  const meaning = typeof r.meaning === 'string' ? r.meaning : '';
  if (!vocabId || !word || !meaning) return null;

  const ukIpa = typeof r.ukIpa === 'string' ? r.ukIpa : typeof r.phonetic === 'string' ? r.phonetic : '';
  const usIpa = typeof r.usIpa === 'string' ? r.usIpa : ukIpa;
  const phonetic = typeof r.phonetic === 'string' ? r.phonetic : ukIpa || usIpa;

  return {
    vocabId,
    word,
    ukIpa,
    usIpa,
    phonetic,
    meaning,
    variant: typeof r.variant === 'string' ? r.variant : undefined,
    hint: typeof r.hint === 'string' ? r.hint : '',
    exampleEn: typeof r.exampleEn === 'string' ? r.exampleEn : '',
    exampleZh: typeof r.exampleZh === 'string' ? r.exampleZh : '',
    unitId: typeof r.unitId === 'string' ? r.unitId : 'c1-s1',
    unitLabel: typeof r.unitLabel === 'string' ? r.unitLabel : '第 1 关',
    continentId:
      typeof r.continentId === 'string' && /^c[1-7]$/.test(r.continentId)
        ? (r.continentId as MistakeRecord['continentId'])
        : 'c1',
    errorCount: typeof r.errorCount === 'number' && Number.isFinite(r.errorCount) ? Math.max(1, r.errorCount) : 1,
    streakCorrect:
      typeof r.streakCorrect === 'number' && Number.isFinite(r.streakCorrect) ? Math.max(0, r.streakCorrect) : 0,
    lastWrongAt: typeof r.lastWrongAt === 'number' && Number.isFinite(r.lastWrongAt) ? r.lastWrongAt : Date.now(),
    mastered: Boolean(r.mastered),
    nextReviewAt:
      typeof r.nextReviewAt === 'number' && Number.isFinite(r.nextReviewAt) ? r.nextReviewAt : undefined,
    intervalDays:
      typeof r.intervalDays === 'number' && Number.isFinite(r.intervalDays) ? r.intervalDays : undefined,
  };
}

function sanitizeVocab(raw: unknown, continentId: CurriculumUnit['continentId'], idx: number): VocabItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const word = typeof r.word === 'string' ? r.word.trim() : '';
  const meaning = typeof r.meaning === 'string' ? r.meaning.trim() : '';
  if (!word || !meaning) return null;
  const ukIpa = typeof r.ukIpa === 'string' ? r.ukIpa : typeof r.phonetic === 'string' ? r.phonetic : '';
  const usIpa = typeof r.usIpa === 'string' ? r.usIpa : ukIpa;
  return {
    id: typeof r.id === 'string' && r.id.trim() ? r.id.trim() : `custom-${continentId}-${idx}`,
    word,
    ukIpa,
    usIpa,
    phonetic: typeof r.phonetic === 'string' && r.phonetic.trim() ? r.phonetic.trim() : ukIpa || usIpa,
    meaning,
    pos: typeof r.pos === 'string' ? r.pos : '',
    variant: typeof r.variant === 'string' && r.variant.trim() ? r.variant.trim() : undefined,
    hint: typeof r.hint === 'string' ? r.hint : '',
    exampleEn: typeof r.exampleEn === 'string' ? r.exampleEn : '',
    exampleZh: typeof r.exampleZh === 'string' ? r.exampleZh : '',
    continentId,
  };
}

function sanitizeCustomUnit(raw: unknown, idx: number): CurriculumUnit | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const id = typeof r.id === 'string' && r.id.trim() ? r.id.trim() : `custom-unit-${idx + 1}`;
  const continentId: CurriculumUnit['continentId'] =
    typeof r.continentId === 'string' && /^c[1-7]$/.test(r.continentId)
      ? (r.continentId as CurriculumUnit['continentId'])
      : 'c1';
  const rawWords = Array.isArray(r.words) ? r.words : [];
  const words = rawWords
    .map((w, i) => sanitizeVocab(w, continentId, i))
    .filter((w): w is VocabItem => w !== null);
  if (words.length === 0) return null;
  const stageNumber =
    typeof r.stageNumber === 'number' && Number.isFinite(r.stageNumber) && r.stageNumber > 0
      ? Math.floor(r.stageNumber)
      : idx + 1;
  return {
    id,
    continentId,
    stageNumber,
    label: typeof r.label === 'string' && r.label.trim() ? r.label.trim() : `导入 ${stageNumber}`,
    title: typeof r.title === 'string' && r.title.trim() ? r.title.trim() : `自建词关 ${stageNumber}`,
    wordCount: words.length,
    source: 'custom',
    previewWords: words.slice(0, 3).map((w) => w.word),
    words,
  };
}

export function normalizeProgress(parsed: unknown): UserProgress {
  const base = createDefaultProgress();
  if (!parsed || typeof parsed !== 'object') return base;
  const obj = parsed as Record<string, unknown>;

  const coins =
    typeof obj.coins === 'number' && Number.isFinite(obj.coins) ? Math.max(0, Math.floor(obj.coins)) : base.coins;

  const unitStars: Record<string, number> = {};
  if (obj.unitStars && typeof obj.unitStars === 'object') {
    for (const [k, v] of Object.entries(obj.unitStars as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v)) {
        unitStars[k] = Math.max(0, Math.min(3, Math.floor(v)));
      }
    }
  }

  const arenaCleared: Record<string, boolean> = {};
  if (obj.arenaCleared && typeof obj.arenaCleared === 'object') {
    for (const [k, v] of Object.entries(obj.arenaCleared as Record<string, unknown>)) {
      arenaCleared[k] = Boolean(v);
    }
  }

  const rawUnlocked = Array.isArray(obj.unlockedPets)
    ? obj.unlockedPets.filter((p): p is string => typeof p === 'string' && p.length > 0)
    : [];
  const unlockedPets = Array.from(new Set(['pet-squirrel', ...rawUnlocked]));

  const activePetId =
    typeof obj.activePetId === 'string' && unlockedPets.includes(obj.activePetId)
      ? obj.activePetId
      : unlockedPets[0] || 'pet-squirrel';

  const rawAudio = (obj.audioPrefs && typeof obj.audioPrefs === 'object' ? obj.audioPrefs : {}) as Record<
    string,
    unknown
  >;
  const speechRate =
    typeof rawAudio.speechRate === 'number' && Number.isFinite(rawAudio.speechRate)
      ? Math.max(0.65, Math.min(1.4, rawAudio.speechRate))
      : DEFAULT_AUDIO_PREFS.speechRate;

  const mistakes: Record<string, MistakeRecord> = {};
  if (obj.mistakes && typeof obj.mistakes === 'object') {
    for (const [k, v] of Object.entries(obj.mistakes as Record<string, unknown>)) {
      const m = sanitizeMistake(v);
      if (m) mistakes[k] = m;
    }
  }

  const customUnits: CurriculumUnit[] = Array.isArray(obj.customUnits)
    ? obj.customUnits
        .map((u, idx) => sanitizeCustomUnit(u, idx))
        .filter((u): u is CurriculumUnit => u !== null)
    : [];

  return {
    coins,
    unitStars,
    arenaCleared,
    unlockedPets,
    activePetId,
    freeExploreMode: typeof obj.freeExploreMode === 'boolean' ? obj.freeExploreMode : true,
    audioPrefs: {
      bgmEnabled: typeof rawAudio.bgmEnabled === 'boolean' ? rawAudio.bgmEnabled : true,
      sfxEnabled: typeof rawAudio.sfxEnabled === 'boolean' ? rawAudio.sfxEnabled : true,
      speechRate,
    },
    mistakes,
    customUnits,
    lastUnitId: typeof obj.lastUnitId === 'string' && obj.lastUnitId.trim() ? obj.lastUnitId.trim() : 'c1-s1',
  };
}

export function loadProgress(): UserProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProgress();
    return normalizeProgress(JSON.parse(raw));
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(progress: UserProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // 忽略隐私模式或配额超限导致的写入异常
  }
}

export function getTotalStars(progress: UserProgress): number {
  return Object.values(progress.unitStars).reduce((sum, s) => sum + (s || 0), 0);
}

export function recordMistakes(
  progress: UserProgress,
  unit: CurriculumUnit,
  wrongVocabIds: string[]
): UserProgress {
  if (wrongVocabIds.length === 0) return progress;
  const now = Date.now();
  const nextMistakes: Record<string, MistakeRecord> = { ...progress.mistakes };
  const wordMap = new Map(unit.words.map((w) => [w.id, w]));

  for (const id of wrongVocabIds) {
    const vocab = wordMap.get(id);
    if (!vocab) continue;
    const prev = nextMistakes[id];
    nextMistakes[id] = {
      vocabId: vocab.id,
      word: vocab.word,
      ukIpa: vocab.ukIpa,
      usIpa: vocab.usIpa,
      phonetic: vocab.phonetic,
      meaning: vocab.meaning,
      variant: vocab.variant,
      hint: vocab.hint,
      exampleEn: vocab.exampleEn,
      exampleZh: vocab.exampleZh,
      unitId: unit.id,
      unitLabel: unit.label,
      continentId: unit.continentId,
      errorCount: prev ? prev.errorCount + 1 : 1,
      streakCorrect: 0,
      lastWrongAt: now,
      mastered: false,
      intervalDays: 0,
      nextReviewAt: now + 1000 * 60 * 60 * 4,
    };
  }

  return {
    ...progress,
    mistakes: nextMistakes,
  };
}

export function recordMistakePracticeResult(
  progress: UserProgress,
  correctIds: string[],
  wrongIds: string[]
): UserProgress {
  const now = Date.now();
  const DAY = 1000 * 60 * 60 * 24;
  const nextMistakes: Record<string, MistakeRecord> = { ...progress.mistakes };

  for (const id of correctIds) {
    const rec = nextMistakes[id];
    if (!rec) continue;
    const streakCorrect = rec.streakCorrect + 1;
    const intervalDays = streakCorrect === 1 ? 1 : streakCorrect === 2 ? 3 : 7;
    const mastered = streakCorrect >= 3;
    nextMistakes[id] = {
      ...rec,
      streakCorrect,
      mastered,
      intervalDays,
      nextReviewAt: now + intervalDays * DAY,
    };
  }

  for (const id of wrongIds) {
    const rec = nextMistakes[id];
    if (!rec) continue;
    nextMistakes[id] = {
      ...rec,
      errorCount: rec.errorCount + 1,
      streakCorrect: 0,
      mastered: false,
      lastWrongAt: now,
      intervalDays: 0,
      nextReviewAt: now + 1000 * 60 * 60 * 4,
    };
  }

  return {
    ...progress,
    mistakes: nextMistakes,
  };
}

export function mergeCustomUnits(
  progress: UserProgress,
  incoming: CurriculumUnit[]
): UserProgress {
  const map = new Map<string, CurriculumUnit>();
  for (const u of progress.customUnits) map.set(u.id, u);
  for (const u of incoming) map.set(u.id, u);
  return {
    ...progress,
    customUnits: Array.from(map.values()),
  };
}

export function exportProgressJson(progress: UserProgress): void {
  const payload = {
    app: 'cet6-floating-academy',
    version: 1,
    exportedAt: new Date().toISOString(),
    progress,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `星象学院六级存档_${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedProgressJson(rawText: string): {
  progress?: UserProgress;
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawText) as unknown;
    if (!parsed || typeof parsed !== 'object') {
      return { error: 'JSON 内容格式不正确' };
    }
    const obj = parsed as Record<string, unknown>;
    const candidate = obj.progress && typeof obj.progress === 'object' ? obj.progress : obj;
    return { progress: normalizeProgress(candidate) };
  } catch {
    return { error: '无法解析 JSON 文件，请确认文件内容完整' };
  }
}
