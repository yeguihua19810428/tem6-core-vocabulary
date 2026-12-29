import type { MistakeRecord, VocabItem } from '../types';
import { createDailyState, getTodayKey, MAX_PET_LEVEL, MAX_STAR_LEVEL } from './systems';
import type { GameSave, GearAffix, JobId, PotionId, WordMasteryEntry } from './types';

const STORAGE_KEY = 'star_island_maple_cet6_save_v1';

export const STARTER_GEAR: Record<JobId, { weapon: string; armor: string; charm: string }> = {
  warrior: { weapon: 'w-sword-1', armor: 'a-cloth-1', charm: 'c-star-1' },
  mage: { weapon: 'w-staff-1', armor: 'a-cloth-1', charm: 'c-star-1' },
  archer: { weapon: 'w-bow-1', armor: 'a-cloth-1', charm: 'c-star-1' },
  thief: { weapon: 'w-dagger-1', armor: 'a-cloth-1', charm: 'c-star-1' },
};

export function createDefaultPotions(): Record<PotionId, number> {
  return {
    'hp-sm': 6,
    'hp-md': 1,
    'hp-lg': 0,
    'mp-sm': 4,
    elixir: 1,
  };
}

export function createDefaultSave(job: JobId = 'warrior'): GameSave {
  const starter = STARTER_GEAR[job];
  return {
    version: 1,
    hasStarted: false,
    playerName: '星旅学者',
    job,
    jobTier: 1,
    level: 1,
    exp: 0,
    hp: 160,
    mp: 80,
    coins: 120,
    fever: 0,
    lastMapId: 'town',
    equipped: {
      weapon: starter.weapon,
      armor: starter.armor,
      charm: starter.charm,
    },
    ownedGear: [starter.weapon, starter.armor, starter.charm],
    potions: createDefaultPotions(),
    unlockedPetIds: ['pet-squirrel'],
    activePetId: 'pet-squirrel',
    clearedStageIds: [],
    stageBestCombo: {},
    wordMastery: {},
    mistakes: {},
    totalKills: 0,
    totalResonanceHits: 0,
    bonusRoomsCleared: 0,
    jumpQuestsCleared: 0,
    elitesDefeated: 0,
    bestWordStreak: 0,
    bestTowerFloor: 0,
    bestComboEver: 0,
    totalDodgeCounters: 0,
    dailyStreak: 0,
    unlockedTrails: ['default'],
    activeTrailId: 'default',
    activeTitleId: 'novice',
    starScrolls: 3, // Gift 3 scrolls so players can test star-force right away!
    reforgeStones: 2,
    gearEnhancements: {},
    starPity: {},
    gearAffixes: {},
    unlockedBossRelics: [],
    activeBossRelicId: null,
    petLevels: { 'pet-squirrel': 1 },
    monsterKills: {},
    claimedAchievements: [],
    dailyState: createDailyState(getTodayKey()),
    skillLevels: {},
    passiveLevels: {},
    tutorialDone: false,
    tutorialRewardClaimed: false,
    audio: {
      bgm: true,
      sfx: true,
      autoSpeak: true,
    },
  };
}

function normalizeJob(value: unknown): JobId {
  if (value === 'warrior' || value === 'mage' || value === 'archer' || value === 'thief') {
    return value;
  }
  return 'warrior';
}

function sanitizeSave(raw: unknown): GameSave {
  if (!raw || typeof raw !== 'object') return createDefaultSave();
  const obj = raw as Partial<GameSave>;
  const job = normalizeJob(obj.job);
  const base = createDefaultSave(job);

  const jobTier = obj.jobTier === 2 || obj.jobTier === 3 ? obj.jobTier : 1;
  const potions = {
    'hp-sm': typeof obj.potions?.['hp-sm'] === 'number' ? Math.max(0, Math.floor(obj.potions['hp-sm'])) : base.potions['hp-sm'],
    'hp-md': typeof obj.potions?.['hp-md'] === 'number' ? Math.max(0, Math.floor(obj.potions['hp-md'])) : base.potions['hp-md'],
    'hp-lg': typeof obj.potions?.['hp-lg'] === 'number' ? Math.max(0, Math.floor(obj.potions['hp-lg'])) : base.potions['hp-lg'],
    'mp-sm': typeof obj.potions?.['mp-sm'] === 'number' ? Math.max(0, Math.floor(obj.potions['mp-sm'])) : base.potions['mp-sm'],
    elixir: typeof obj.potions?.elixir === 'number' ? Math.max(0, Math.floor(obj.potions.elixir)) : base.potions.elixir,
  };

  const ownedGearSet = new Set<string>(
    Array.isArray(obj.ownedGear)
      ? obj.ownedGear.filter((g): g is string => typeof g === 'string' && g.length > 0)
      : []
  );
  const starter = STARTER_GEAR[job];
  ownedGearSet.add(starter.weapon);
  ownedGearSet.add(starter.armor);
  ownedGearSet.add(starter.charm);

  const equipped = {
    weapon: typeof obj.equipped?.weapon === 'string' && obj.equipped.weapon ? obj.equipped.weapon : starter.weapon,
    armor: typeof obj.equipped?.armor === 'string' && obj.equipped.armor ? obj.equipped.armor : starter.armor,
    charm: typeof obj.equipped?.charm === 'string' && obj.equipped.charm ? obj.equipped.charm : starter.charm,
  };
  ownedGearSet.add(equipped.weapon);
  ownedGearSet.add(equipped.armor);
  ownedGearSet.add(equipped.charm);

  const unlockedPets = new Set<string>(
    Array.isArray(obj.unlockedPetIds)
      ? obj.unlockedPetIds.filter((p): p is string => typeof p === 'string' && p.length > 0)
      : []
  );
  unlockedPets.add('pet-squirrel');
  const activePetId =
    typeof obj.activePetId === 'string' && unlockedPets.has(obj.activePetId)
      ? obj.activePetId
      : 'pet-squirrel';

  const unlockedBossRelics = Array.isArray(obj.unlockedBossRelics)
    ? Array.from(new Set(obj.unlockedBossRelics.filter((r): r is string => typeof r === 'string' && r.length > 0)))
    : [];

  const isSafeKey = (k: string): boolean => k !== '__proto__' && k !== 'constructor' && k !== 'prototype';
  const toNonNegInt = (v: unknown, fallback = 0): number =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : fallback;

  const sanitizeBestCombo = (src: unknown): Record<string, number> => {
    if (!src || typeof src !== 'object') return {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(src as Record<string, unknown>)) {
      if (isSafeKey(k) && typeof v === 'number' && Number.isFinite(v)) {
        out[k] = Math.max(0, Math.floor(v));
      }
    }
    return out;
  };

  const sanitizeMastery = (src: unknown): Record<string, WordMasteryEntry> => {
    if (!src || typeof src !== 'object') return {};
    const out: Record<string, WordMasteryEntry> = {};
    for (const [k, v] of Object.entries(src as Record<string, unknown>)) {
      if (!isSafeKey(k) || !v || typeof v !== 'object') continue;
      const e = v as Partial<WordMasteryEntry>;
      out[k] = {
        correct: toNonNegInt(e.correct),
        wrong: toNonNegInt(e.wrong),
        lastSeenAt: toNonNegInt(e.lastSeenAt),
      };
    }
    return out;
  };

  const sanitizeMistakes = (src: unknown): Record<string, MistakeRecord> => {
    if (!src || typeof src !== 'object') return {};
    const out: Record<string, MistakeRecord> = {};
    for (const [k, v] of Object.entries(src as Record<string, unknown>)) {
      if (!isSafeKey(k) || !v || typeof v !== 'object') continue;
      const m = v as Partial<MistakeRecord>;
      if (typeof m.vocabId !== 'string' || typeof m.word !== 'string' || typeof m.meaning !== 'string') continue;
      out[k] = {
        ...(m as MistakeRecord),
        errorCount: toNonNegInt(m.errorCount, 1),
        streakCorrect: toNonNegInt(m.streakCorrect, 0),
        lastWrongAt: toNonNegInt(m.lastWrongAt, 0),
        mastered: Boolean(m.mastered),
      };
    }
    return out;
  };

  const sanitizeAffixes = (src: unknown): Record<string, GearAffix> => {
    if (!src || typeof src !== 'object') return {};
    const out: Record<string, GearAffix> = {};
    for (const [k, v] of Object.entries(src as Record<string, unknown>)) {
      if (!isSafeKey(k) || !v || typeof v !== 'object') continue;
      const a = v as Partial<GearAffix>;
      if (typeof a.id !== 'string' || typeof a.label !== 'string' || typeof a.value !== 'number' || !Number.isFinite(a.value)) {
        continue;
      }
      out[k] = a as GearAffix;
    }
    return out;
  };

  return {
    version: 1,
    hasStarted: Boolean(obj.hasStarted),
    playerName: typeof obj.playerName === 'string' && obj.playerName.trim() ? obj.playerName.trim().slice(0, 16) : base.playerName,
    job,
    jobTier,
    level: typeof obj.level === 'number' && Number.isFinite(obj.level) ? Math.max(1, Math.min(99, Math.floor(obj.level))) : 1,
    exp: typeof obj.exp === 'number' && Number.isFinite(obj.exp) ? Math.max(0, Math.floor(obj.exp)) : 0,
    hp: typeof obj.hp === 'number' && Number.isFinite(obj.hp) ? Math.max(1, Math.floor(obj.hp)) : base.hp,
    mp: typeof obj.mp === 'number' && Number.isFinite(obj.mp) ? Math.max(0, Math.floor(obj.mp)) : base.mp,
    coins: typeof obj.coins === 'number' && Number.isFinite(obj.coins) ? Math.max(0, Math.floor(obj.coins)) : base.coins,
    fever: typeof obj.fever === 'number' && Number.isFinite(obj.fever) ? Math.max(0, Math.min(100, obj.fever)) : 0,
    lastMapId: typeof obj.lastMapId === 'string' && obj.lastMapId ? obj.lastMapId : 'town',
    equipped,
    ownedGear: Array.from(ownedGearSet),
    potions,
    unlockedPetIds: Array.from(unlockedPets),
    activePetId,
    clearedStageIds: Array.isArray(obj.clearedStageIds)
      ? Array.from(new Set(obj.clearedStageIds.filter((id): id is string => typeof id === 'string' && id.length > 0)))
      : [],
    stageBestCombo: sanitizeBestCombo(obj.stageBestCombo),
    wordMastery: sanitizeMastery(obj.wordMastery),
    mistakes: sanitizeMistakes(obj.mistakes),
    totalKills: typeof obj.totalKills === 'number' && Number.isFinite(obj.totalKills) ? Math.max(0, Math.floor(obj.totalKills)) : 0,
    tutorialDone:
      typeof obj.tutorialDone === 'boolean'
        ? obj.tutorialDone
        : (Array.isArray(obj.clearedStageIds) && obj.clearedStageIds.length > 0) ||
          (typeof obj.totalKills === 'number' && obj.totalKills >= 3),
    tutorialRewardClaimed: Boolean(obj.tutorialRewardClaimed),
    totalResonanceHits:
      typeof obj.totalResonanceHits === 'number' && Number.isFinite(obj.totalResonanceHits)
        ? Math.max(0, Math.floor(obj.totalResonanceHits))
        : 0,
    bonusRoomsCleared:
      typeof obj.bonusRoomsCleared === 'number' && Number.isFinite(obj.bonusRoomsCleared)
        ? Math.max(0, Math.floor(obj.bonusRoomsCleared))
        : 0,
    jumpQuestsCleared:
      typeof obj.jumpQuestsCleared === 'number' && Number.isFinite(obj.jumpQuestsCleared)
        ? Math.max(0, Math.floor(obj.jumpQuestsCleared))
        : 0,
    elitesDefeated:
      typeof obj.elitesDefeated === 'number' && Number.isFinite(obj.elitesDefeated)
        ? Math.max(0, Math.floor(obj.elitesDefeated))
        : 0,
    bestWordStreak:
      typeof obj.bestWordStreak === 'number' && Number.isFinite(obj.bestWordStreak)
        ? Math.max(0, Math.floor(obj.bestWordStreak))
        : 0,
    bestTowerFloor:
      typeof obj.bestTowerFloor === 'number' && Number.isFinite(obj.bestTowerFloor)
        ? Math.max(0, Math.floor(obj.bestTowerFloor))
        : 0,
    bestJumpQuestSec:
      typeof obj.bestJumpQuestSec === 'number' && Number.isFinite(obj.bestJumpQuestSec) && obj.bestJumpQuestSec > 0
        ? Math.round(obj.bestJumpQuestSec * 10) / 10
        : undefined,
    bestComboEver: toNonNegInt(obj.bestComboEver, 0),
    totalDodgeCounters: toNonNegInt(obj.totalDodgeCounters, 0),
    dailyStreak: toNonNegInt(obj.dailyStreak, 0),
    lastDailyClearDate: typeof obj.lastDailyClearDate === 'string' ? obj.lastDailyClearDate : undefined,
    unlockedTrails: (() => {
      const valid = new Set(['default', 'flame', 'thunder', 'aurora']);
      const list = Array.isArray(obj.unlockedTrails)
        ? obj.unlockedTrails.filter((t): t is GameSave['activeTrailId'] & string => typeof t === 'string' && valid.has(t))
        : [];
      if (!list.includes('default')) list.unshift('default');
      return Array.from(new Set(list));
    })(),
    activeTrailId:
      obj.activeTrailId === 'flame' || obj.activeTrailId === 'thunder' || obj.activeTrailId === 'aurora'
        ? obj.activeTrailId
        : 'default',
    activeTitleId:
      obj.activeTitleId === 'dodger' ||
      obj.activeTitleId === 'skyrunner' ||
      obj.activeTitleId === 'abyss' ||
      obj.activeTitleId === 'sss'
        ? obj.activeTitleId
        : 'novice',
    starScrolls:
      typeof obj.starScrolls === 'number' && Number.isFinite(obj.starScrolls)
        ? Math.max(0, Math.floor(obj.starScrolls))
        : base.starScrolls,
    reforgeStones:
      typeof obj.reforgeStones === 'number' && Number.isFinite(obj.reforgeStones)
        ? Math.max(0, Math.floor(obj.reforgeStones))
        : base.reforgeStones,
    gearEnhancements:
      obj.gearEnhancements && typeof obj.gearEnhancements === 'object'
        ? Object.fromEntries(
            Object.entries(obj.gearEnhancements)
              .filter(([, v]) => typeof v === 'number' && Number.isFinite(v))
              .map(([k, v]) => [k, Math.max(0, Math.min(MAX_STAR_LEVEL, Math.floor(v)))]),
          )
        : {},
    starPity:
      obj.starPity && typeof obj.starPity === 'object'
        ? Object.fromEntries(
            Object.entries(obj.starPity)
              .filter(([, v]) => typeof v === 'number' && Number.isFinite(v))
              .map(([k, v]) => [k, Math.max(0, Math.min(10, Math.floor(v)))]),
          )
        : {},
    gearAffixes: sanitizeAffixes(obj.gearAffixes),
    unlockedBossRelics,
    activeBossRelicId:
      typeof obj.activeBossRelicId === 'string' && unlockedBossRelics.includes(obj.activeBossRelicId)
        ? obj.activeBossRelicId
        : null,
    petLevels:
      obj.petLevels && typeof obj.petLevels === 'object'
        ? Object.fromEntries(
            Object.entries(obj.petLevels)
              .filter(([k, v]) => isSafeKey(k) && typeof v === 'number' && Number.isFinite(v))
              .map(([k, v]) => [k, Math.max(1, Math.min(MAX_PET_LEVEL, Math.floor(v)))]),
          )
        : { 'pet-squirrel': 1 },
    monsterKills:
      obj.monsterKills && typeof obj.monsterKills === 'object'
        ? Object.fromEntries(
            Object.entries(obj.monsterKills)
              .filter(([k, v]) => isSafeKey(k) && typeof v === 'number' && Number.isFinite(v))
              .map(([k, v]) => [k, Math.max(0, Math.floor(v))]),
          )
        : {},
    claimedAchievements: Array.isArray(obj.claimedAchievements)
      ? Array.from(new Set(obj.claimedAchievements.filter((a): a is string => typeof a === 'string' && a.length > 0)))
      : [],
    dailyState:
      obj.dailyState && obj.dailyState.dateKey === getTodayKey() && Array.isArray(obj.dailyState.questIds)
        ? {
            dateKey: obj.dailyState.dateKey,
            questIds: obj.dailyState.questIds.filter((id): id is string => typeof id === 'string' && id.length > 0),
            progress: {
              kills: toNonNegInt(obj.dailyState.progress?.kills),
              resonance: toNonNegInt(obj.dailyState.progress?.resonance),
              elites: toNonNegInt(obj.dailyState.progress?.elites),
              combo: toNonNegInt(obj.dailyState.progress?.combo),
              bosses: toNonNegInt(obj.dailyState.progress?.bosses),
              bonus: toNonNegInt(obj.dailyState.progress?.bonus),
              tower: toNonNegInt(obj.dailyState.progress?.tower),
            },
            claimedIds: Array.isArray(obj.dailyState.claimedIds)
              ? Array.from(new Set(obj.dailyState.claimedIds.filter((id): id is string => typeof id === 'string' && id.length > 0)))
              : [],
          }
        : createDailyState(getTodayKey()),
    skillLevels:
      obj.skillLevels && typeof obj.skillLevels === 'object'
        ? Object.fromEntries(
            Object.entries(obj.skillLevels)
              .filter(([, v]) => typeof v === 'number' && Number.isFinite(v))
              .map(([k, v]) => [k, Math.max(1, Math.min(5, Math.floor(v)))]),
          )
        : {},
    passiveLevels:
      obj.passiveLevels && typeof obj.passiveLevels === 'object'
        ? Object.fromEntries(
            Object.entries(obj.passiveLevels)
              .filter(([, v]) => typeof v === 'number' && Number.isFinite(v))
              .map(([k, v]) => [k, Math.max(0, Math.min(5, Math.floor(v)))]),
          )
        : {},
    audio: {
      bgm: typeof obj.audio?.bgm === 'boolean' ? obj.audio.bgm : true,
      sfx: typeof obj.audio?.sfx === 'boolean' ? obj.audio.sfx : true,
      autoSpeak: typeof obj.audio?.autoSpeak === 'boolean' ? obj.audio.autoSpeak : true,
    },
  };
}

export function loadSave(): GameSave {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    return sanitizeSave(JSON.parse(raw));
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(save: GameSave): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors in restricted webviews.
  }
}

export function resetSave(job: JobId = 'warrior'): GameSave {
  const next = createDefaultSave(job);
  persistSave(next);
  return next;
}

export function exportSaveJson(save: GameSave): string {
  return JSON.stringify(save, null, 2);
}

export function importSaveJson(text: string): GameSave | null {
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object') return null;
    const sanitized = sanitizeSave(parsed);
    persistSave(sanitized);
    return sanitized;
  } catch {
    return null;
  }
}

export function recordWordResult(save: GameSave, vocabId: string, correct: boolean): void {
  const prev: WordMasteryEntry = save.wordMastery[vocabId] ?? {
    correct: 0,
    wrong: 0,
    lastSeenAt: 0,
  };
  save.wordMastery[vocabId] = {
    correct: prev.correct + (correct ? 1 : 0),
    wrong: prev.wrong + (correct ? 0 : 1),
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

export function recordMistake(
  save: GameSave,
  word: VocabItem,
  unitId: string,
  unitLabel: string
): void {
  const now = Date.now();
  const prev = save.mistakes[word.id];
  const record: MistakeRecord = {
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
  save.mistakes[word.id] = record;
}
