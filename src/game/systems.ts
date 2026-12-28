import type { ContinentId } from '../types';
import type {
  AchievementDef,
  AffixId,
  BossRelicDef,
  DailyQuestDef,
  DailyQuestState,
  EquipmentItem,
  GameSave,
  GearAffix,
  GearSlot,
  MonsterCodexEntry,
  PetSkillDef,
} from './types';

// ===================== STAR FORCE ENHANCEMENT =====================
export const MAX_STAR_LEVEL = 10;

export function getStarSuccessRate(currentStar: number, pityCount = 0): number {
  const baseRates = [1, 1, 1, 0.85, 0.78, 0.66, 0.58, 0.48, 0.4, 0.32];
  const base = baseRates[Math.min(baseRates.length - 1, Math.max(0, currentStar))];
  return Math.min(1, base + pityCount * 0.2);
}

export function getStarCoinCost(currentStar: number): number {
  return Math.round(35 + currentStar * 42 + Math.pow(currentStar, 1.45) * 18);
}

export function getStarStatMultiplier(starLevel: number): number {
  return 1 + Math.max(0, Math.min(MAX_STAR_LEVEL, starLevel)) * 0.14;
}

export function getStarCritBonus(starLevel: number): number {
  return Math.max(0, Math.min(MAX_STAR_LEVEL, starLevel)) * 0.008;
}

// ===================== RANDOM AFFIXES =====================
interface AffixTemplate {
  id: AffixId;
  label: string;
  baseValue: number;
  unit: string;
  color: string;
}

export const AFFIX_TEMPLATES: AffixTemplate[] = [
  { id: 'atk', label: '强攻', baseValue: 6, unit: '攻', color: '#F59E0B' },
  { id: 'crit', label: '锐利', baseValue: 4, unit: '%暴击', color: '#FDE047' },
  { id: 'critDmg', label: '狂暴', baseValue: 14, unit: '%暴伤', color: '#FB7185' },
  { id: 'bossDmg', label: '破军', baseValue: 10, unit: '%首领伤', color: '#F97316' },
  { id: 'speed', label: '疾风', baseValue: 14, unit: '移速', color: '#34D399' },
  { id: 'lifesteal', label: '嗜血', baseValue: 3, unit: '暴击回血', color: '#F43F5E' },
  { id: 'coin', label: '富饶', baseValue: 9, unit: '%金币', color: '#FACC15' },
  { id: 'resonance', label: '共鸣', baseValue: 12, unit: '%共鸣伤', color: '#A78BFA' },
  { id: 'mpRegen', label: '回流', baseValue: 1.5, unit: '/s回蓝', color: '#38BDF8' },
  { id: 'hp', label: '磐石', baseValue: 38, unit: '生命', color: '#4ADE80' },
];

const RARITY_META: Record<GearAffix['rarity'], { label: string; mul: number; color: string; weight: number }> = {
  common: { label: '精良', mul: 1.0, color: '#CBD5E1', weight: 46 },
  rare: { label: '稀有', mul: 1.45, color: '#38BDF8', weight: 32 },
  epic: { label: '史诗', mul: 1.95, color: '#C084FC', weight: 16 },
  legend: { label: '传说', mul: 2.6, color: '#FACC15', weight: 6 },
};

export function rollRandomAffix(minRarity?: GearAffix['rarity']): GearAffix {
  const tpl = AFFIX_TEMPLATES[Math.floor(Math.random() * AFFIX_TEMPLATES.length)];
  const order: GearAffix['rarity'][] = ['common', 'rare', 'epic', 'legend'];
  const minIdx = minRarity ? order.indexOf(minRarity) : 0;
  const pool = order.slice(minIdx);
  const totalW = pool.reduce((sum, r) => sum + RARITY_META[r].weight, 0);
  let pick = Math.random() * totalW;
  let rarity: GearAffix['rarity'] = pool[0];
  for (const r of pool) {
    pick -= RARITY_META[r].weight;
    if (pick <= 0) {
      rarity = r;
      break;
    }
  }
  const meta = RARITY_META[rarity];
  const value = Math.round(tpl.baseValue * meta.mul * (tpl.id === 'mpRegen' ? 10 : 1)) / (tpl.id === 'mpRegen' ? 10 : 1);
  return {
    id: tpl.id,
    rarity,
    label: `${meta.label}·${tpl.label} +${value}${tpl.unit}`,
    value,
    color: meta.color,
  };
}

export function getAffixRarityLabel(rarity: GearAffix['rarity']): string {
  return RARITY_META[rarity].label;
}

// ===================== GEAR SET BONUSES =====================
export interface ActiveSetBonus {
  name: string;
  tier: 2 | 3 | 4;
  pieces: number;
  summary: string;
  color: string;
  atkPct: number;
  critBonus: number;
  critDmgBonus: number;
  speedBonus: number;
  coinBonus: number;
  bossDmgBonus: number;
  skillCdReduce: number;
  hpRegen: number;
  critSplash: boolean;
  dashCritGuaranteed: boolean;
}

export function computeActiveSetBonus(
  equippedItems: Array<EquipmentItem | undefined>,
): ActiveSetBonus | null {
  const valid = equippedItems.filter((i): i is EquipmentItem => Boolean(i));
  const t4 = valid.filter((i) => i.tier >= 4).length;
  const t3 = valid.filter((i) => i.tier >= 3).length;
  const t2 = valid.filter((i) => i.tier >= 2).length;

  if (t4 >= 2) {
    const full = t4 >= 3;
    return {
      name: '穹顶圣裔套装',
      tier: 4,
      pieces: t4,
      summary: full
        ? '3件：攻+18% · 首领伤+24% · 闪避必暴击 · 每秒回血'
        : '2件：攻+12% · 首领伤+16%',
      color: '#FDE047',
      atkPct: full ? 0.18 : 0.12,
      critBonus: full ? 0.08 : 0.04,
      critDmgBonus: full ? 0.25 : 0.1,
      speedBonus: full ? 22 : 10,
      coinBonus: full ? 0.2 : 0.1,
      bossDmgBonus: full ? 0.24 : 0.16,
      skillCdReduce: full ? 0.12 : 0.06,
      hpRegen: full ? 4.5 : 0,
      critSplash: full,
      dashCritGuaranteed: full,
    };
  }
  if (t3 >= 2) {
    const full = t3 >= 3;
    return {
      name: '秘银星纹套装',
      tier: 3,
      pieces: t3,
      summary: full
        ? '3件：暴击+8% · 暴伤+26% · 暴击溅射星火 · 冷却-10%'
        : '2件：暴击+6% · 暴伤+18%',
      color: '#38BDF8',
      atkPct: full ? 0.1 : 0.05,
      critBonus: full ? 0.08 : 0.06,
      critDmgBonus: full ? 0.26 : 0.18,
      speedBonus: full ? 16 : 6,
      coinBonus: full ? 0.12 : 0,
      bossDmgBonus: full ? 0.1 : 0,
      skillCdReduce: full ? 0.1 : 0,
      hpRegen: 0,
      critSplash: full,
      dashCritGuaranteed: false,
    };
  }
  if (t2 >= 2) {
    const full = t2 >= 3;
    return {
      name: '星途巡礼套装',
      tier: 2,
      pieces: t2,
      summary: full
        ? '3件：攻+10% · 移速+18 · 金币+15%'
        : '2件：攻+7% · 移速+10',
      color: '#34D399',
      atkPct: full ? 0.1 : 0.07,
      critBonus: 0,
      critDmgBonus: 0,
      speedBonus: full ? 18 : 10,
      coinBonus: full ? 0.15 : 0,
      bossDmgBonus: 0,
      skillCdReduce: 0,
      hpRegen: 0,
      critSplash: false,
      dashCritGuaranteed: false,
    };
  }
  return null;
}

// ===================== BOSS SOUL RELICS =====================
export const BOSS_RELICS: BossRelicDef[] = [
  {
    id: 'relic-c1',
    continentId: 'c1',
    name: '浑天星核',
    sourceBoss: '浑天星偶',
    color: '#7DD3FC',
    desc: '释放机动技后下一次攻击必定暴击',
    effectTag: '闪避必暴击 · 攻+8',
  },
  {
    id: 'relic-c2',
    continentId: 'c2',
    name: '天平金芯',
    sourceBoss: '天平石像鬼',
    color: '#FACC15',
    desc: '暴击击中怪物额外掉落星辉金币',
    effectTag: '金币+25% · 暴+5%',
  },
  {
    id: 'relic-c3',
    continentId: 'c3',
    name: '以太炉心',
    sourceBoss: '以太机甲',
    color: '#5EEAD4',
    desc: '所有远程攻击与技能获得额外穿透',
    effectTag: '穿透+1 · 冷却-8%',
  },
  {
    id: 'relic-c4',
    continentId: 'c4',
    name: '潮汐海珠',
    sourceBoss: '珊瑚巨钳',
    color: '#34D399',
    desc: '持续滋养生命并增强暴击吸血',
    effectTag: '暴击回血+5 · HP+85',
  },
  {
    id: 'relic-c5',
    continentId: 'c5',
    name: '禁书墨印',
    sourceBoss: '禁书守卷者',
    color: '#F472B6',
    desc: '词魂共鸣伤害大幅飙升并附加震波',
    effectTag: '共鸣伤+35% · MP+60',
  },
  {
    id: 'relic-c6',
    continentId: 'c6',
    name: '镜渊月魄',
    sourceBoss: '镜渊影魔',
    color: '#C084FC',
    desc: '无双能量积攒速度大幅提升',
    effectTag: '暴伤+24% · 无双充能+40%',
  },
  {
    id: 'relic-c7',
    continentId: 'c7',
    name: '炎龙赤晶',
    sourceBoss: '穹顶炎龙像',
    color: '#FB923C',
    desc: '对所有首领与精英造成毁灭伤害',
    effectTag: '首领伤+28% · 攻+16',
  },
];

export function getBossRelicById(id: string | null | undefined): BossRelicDef | undefined {
  if (!id) return undefined;
  return BOSS_RELICS.find((r) => r.id === id);
}

export function getBossRelicForContinent(continentId?: ContinentId): BossRelicDef | undefined {
  if (!continentId) return undefined;
  return BOSS_RELICS.find((r) => r.continentId === continentId);
}

// ===================== PET EVOLUTION & ACTIVE SKILLS =====================
export const MAX_PET_LEVEL = 3;

export function getPetEvoCost(currentLevel: number): number {
  return currentLevel === 1 ? 180 : 420;
}

export function getPetEvoTitle(level: number): string {
  if (level >= 3) return '觉醒圣态';
  if (level === 2) return '灵光进阶';
  return '幼灵初阶';
}

export const PET_SKILLS: Record<string, PetSkillDef> = {
  'pet-squirrel': {
    id: 'ps-magnet',
    name: '聚宝旋风',
    cooldown: 13,
    desc: '全屏吸取掉落物并震落额外星辉金币',
    color: '#FACC15',
  },
  'pet-sprout': {
    id: 'ps-heal',
    name: '翠露愈环',
    cooldown: 15,
    desc: '立即回复 30% 生命与 25% 法力值',
    color: '#4ADE80',
  },
  'pet-cypress': {
    id: 'ps-hint',
    name: '慧眼破迷',
    cooldown: 14,
    desc: '自动排除当前词魂挑战的 1 个错误选项',
    color: '#7DD3FC',
  },
  'pet-bell': {
    id: 'ps-stun',
    name: '清音震慑',
    cooldown: 15,
    desc: '震眩周围怪物 2.5 秒并造成音波伤害',
    color: '#F472B6',
  },
  'pet-fox': {
    id: 'ps-crit',
    name: '幻雾破甲',
    cooldown: 14,
    desc: '横扫敌群并赋予 4.5 秒暴击率+35%',
    color: '#FB923C',
  },
  'pet-dragon': {
    id: 'ps-storm',
    name: '星轨天罚',
    cooldown: 16,
    desc: '降下 5 道星雷轰击全场并排除 1 个干扰项',
    color: '#38BDF8',
  },
};

export function getPetSkill(petId: string): PetSkillDef {
  return PET_SKILLS[petId] ?? PET_SKILLS['pet-squirrel'];
}

// ===================== DAILY BOUNTIES =====================
export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const ALL_DAILY_QUESTS: DailyQuestDef[] = [
  { id: 'dq-kill', title: '狩猎热身', desc: '今日击败 15 只怪物', metric: 'kills', target: 15, rewardCoins: 120, rewardScrolls: 2, rewardStones: 1, rewardExp: 90 },
  { id: 'dq-res', title: '词魂共鸣', desc: '今日答对 5 次词魂挑战', metric: 'resonance', target: 5, rewardCoins: 140, rewardScrolls: 2, rewardStones: 1, rewardExp: 110 },
  { id: 'dq-elite', title: '悬赏猎手', desc: '今日击败 2 只精英或悬赏怪', metric: 'elites', target: 2, rewardCoins: 160, rewardScrolls: 2, rewardStones: 2, rewardExp: 120 },
  { id: 'dq-combo', title: '连击达人', desc: '今日单场达成 18 连击', metric: 'combo', target: 18, rewardCoins: 150, rewardScrolls: 2, rewardStones: 1, rewardExp: 100 },
  { id: 'dq-boss', title: '领主试炼', desc: '今日击败 1 位关卡或星塔首领', metric: 'bosses', target: 1, rewardCoins: 200, rewardScrolls: 3, rewardStones: 2, rewardExp: 150 },
  { id: 'dq-secret', title: '秘境探宝', desc: '今日通关 1 次奖励房或跳跳乐', metric: 'bonus', target: 1, rewardCoins: 170, rewardScrolls: 2, rewardStones: 2, rewardExp: 120 },
  { id: 'dq-tower', title: '登塔挑战', desc: '今日在无尽星象塔突破 2 层', metric: 'tower', target: 2, rewardCoins: 190, rewardScrolls: 3, rewardStones: 2, rewardExp: 140 },
];

export function createDailyState(dateKey = getTodayKey()): DailyQuestState {
  // Deterministic daily pick of 3 distinct quests
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  const indices: number[] = [];
  const total = ALL_DAILY_QUESTS.length;
  for (let i = 0; i < 3; i++) {
    let idx = (hash + i * 3) % total;
    while (indices.includes(idx)) idx = (idx + 1) % total;
    indices.push(idx);
  }
  return {
    dateKey,
    questIds: indices.map((idx) => ALL_DAILY_QUESTS[idx].id),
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
  };
}

export function getDailyQuestById(id: string): DailyQuestDef | undefined {
  return ALL_DAILY_QUESTS.find((q) => q.id === id);
}

// ===================== MONSTER CODEX =====================
export const MONSTER_CODEX_CATALOG: MonsterCodexEntry[] = [
  { id: 'c1-m1', name: '星露史莱姆', biomeName: '星象研习院', color: '#4AA8E8', isBoss: false, thresholds: [5, 15, 30], bonusLabel: 'HP+12/星' },
  { id: 'c1-m2', name: '蓝帽星菇', biomeName: '星象研习院', color: '#3B6CB8', isBoss: false, thresholds: [5, 15, 30], bonusLabel: '攻+2/星' },
  { id: 'c1-m3', name: '观测枭灵', biomeName: '星象研习院', color: '#6378A8', isBoss: false, thresholds: [5, 15, 30], bonusLabel: 'MP+10/星' },
  { id: 'c1-boss', name: '浑天星偶', biomeName: '星象研习院', color: '#FACC15', isBoss: true, thresholds: [1, 3, 5], bonusLabel: '攻+5/星' },
  { id: 'c2-m1', name: '铜壳甲虫', biomeName: '银币议事庭', color: '#B4792B', isBoss: false, thresholds: [5, 15, 30], bonusLabel: '防+2/星' },
  { id: 'c2-m2', name: '算筹小狐', biomeName: '银币议事庭', color: '#D9822B', isBoss: false, thresholds: [5, 15, 30], bonusLabel: '金币+3%/星' },
  { id: 'c2-m3', name: '金券蝠灵', biomeName: '银币议事庭', color: '#FBBF24', isBoss: false, thresholds: [5, 15, 30], bonusLabel: '攻+2/星' },
  { id: 'c2-boss', name: '天平石像鬼', biomeName: '银币议事庭', color: '#F59E0B', isBoss: true, thresholds: [1, 3, 5], bonusLabel: '金币+5%/星' },
  { id: 'c3-m1', name: '汽泡凝胶', biomeName: '格物炼金塔', color: '#2EC4B6', isBoss: false, thresholds: [5, 15, 30], bonusLabel: 'HP+12/星' },
  { id: 'c3-m2', name: '熔炉精灵', biomeName: '格物炼金塔', color: '#F48C06', isBoss: false, thresholds: [5, 15, 30], bonusLabel: '攻+2/星' },
  { id: 'c3-m3', name: '磁铁甲蟹', biomeName: '格物炼金塔', color: '#4A7C89', isBoss: false, thresholds: [5, 15, 30], bonusLabel: '防+2/星' },
  { id: 'c3-boss', name: '以太机甲', biomeName: '格物炼金塔', color: '#5EEAD4', isBoss: true, thresholds: [1, 3, 5], bonusLabel: '攻+5/星' },
  { id: 'c4-m1', name: '礁岩小蟹', biomeName: '翠林航海港', color: '#E06D53', isBoss: false, thresholds: [5, 15, 30], bonusLabel: 'HP+12/星' },
  { id: 'c4-m2', name: '苔冠蘑菇', biomeName: '翠林航海港', color: '#248A5C', isBoss: false, thresholds: [5, 15, 30], bonusLabel: '防+2/星' },
  { id: 'c4-m3', name: '海雾幽灵', biomeName: '翠林航海港', color: '#5EEAD4', isBoss: false, thresholds: [5, 15, 30], bonusLabel: 'MP+10/星' },
  { id: 'c4-boss', name: '珊瑚巨钳', biomeName: '翠林航海港', color: '#BE4B3B', isBoss: true, thresholds: [1, 3, 5], bonusLabel: 'HP+28/星' },
  { id: 'c5-m1', name: '墨页幽魂', biomeName: '典籍博雅馆', color: '#9D5C6E', isBoss: false, thresholds: [5, 15, 30], bonusLabel: 'MP+10/星' },
  { id: 'c5-m2', name: '书签狐妖', biomeName: '典籍博雅馆', color: '#A94F63', isBoss: false, thresholds: [5, 15, 30], bonusLabel: '攻+2/星' },
  { id: 'c5-m3', name: '卷轴猫头鹰', biomeName: '典籍博雅馆', color: '#7C4B5C', isBoss: false, thresholds: [5, 15, 30], bonusLabel: '金币+3%/星' },
  { id: 'c5-boss', name: '禁书守卷者', biomeName: '典籍博雅馆', color: '#FBBF24', isBoss: true, thresholds: [1, 3, 5], bonusLabel: '攻+5/星' },
  { id: 'c6-m1', name: '梦泡史莱姆', biomeName: '镜湖心智坊', color: '#818CF8', isBoss: false, thresholds: [5, 15, 30], bonusLabel: 'MP+10/星' },
  { id: 'c6-m2', name: '心念精灵', biomeName: '镜湖心智坊', color: '#C084FC', isBoss: false, thresholds: [5, 15, 30], bonusLabel: '攻+2/星' },
  { id: 'c6-m3', name: '幻镜夜蝠', biomeName: '镜湖心智坊', color: '#4C1D95', isBoss: false, thresholds: [5, 15, 30], bonusLabel: '防+2/星' },
  { id: 'c6-boss', name: '镜渊影魔', biomeName: '镜湖心智坊', color: '#E879F9', isBoss: true, thresholds: [1, 3, 5], bonusLabel: '攻+5/星' },
  { id: 'c7-m1', name: '烈焰蘑菇', biomeName: '穹顶环球集', color: '#DC2626', isBoss: false, thresholds: [5, 15, 30], bonusLabel: 'HP+12/星' },
  { id: 'c7-m2', name: '赤金甲虫', biomeName: '穹顶环球集', color: '#B45309', isBoss: false, thresholds: [5, 15, 30], bonusLabel: '防+2/星' },
  { id: 'c7-m3', name: '绯羽天狐', biomeName: '穹顶环球集', color: '#EA580C', isBoss: false, thresholds: [5, 15, 30], bonusLabel: '攻+2/星' },
  { id: 'c7-boss', name: '穹顶炎龙像', biomeName: '穹顶环球集', color: '#8C2D19', isBoss: true, thresholds: [1, 3, 5], bonusLabel: '攻+6/星' },
];

export function computeCodexStats(save: GameSave): {
  totalStars: number;
  maxStars: number;
  atkBonus: number;
  hpBonus: number;
  defBonus: number;
  coinBonus: number;
} {
  let totalStars = 0;
  let atkBonus = 0;
  let hpBonus = 0;
  let defBonus = 0;
  let coinBonus = 0;
  for (const entry of MONSTER_CODEX_CATALOG) {
    const kills = save.monsterKills?.[entry.id] ?? 0;
    const stars = entry.thresholds.filter((t) => kills >= t).length;
    totalStars += stars;
    if (stars > 0) {
      if (entry.bonusLabel.startsWith('攻+6')) atkBonus += stars * 6;
      else if (entry.bonusLabel.startsWith('攻+5')) atkBonus += stars * 5;
      else if (entry.bonusLabel.startsWith('攻+')) atkBonus += stars * 2;
      else if (entry.bonusLabel.startsWith('HP+28')) hpBonus += stars * 28;
      else if (entry.bonusLabel.startsWith('HP+')) hpBonus += stars * 12;
      else if (entry.bonusLabel.startsWith('防+')) defBonus += stars * 2;
      else if (entry.bonusLabel.startsWith('金币+5')) coinBonus += stars * 0.05;
      else if (entry.bonusLabel.startsWith('金币+')) coinBonus += stars * 0.03;
    }
  }
  return {
    totalStars,
    maxStars: MONSTER_CODEX_CATALOG.length * 3,
    atkBonus,
    hpBonus,
    defBonus,
    coinBonus,
  };
}

// ===================== ACHIEVEMENTS =====================
export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'ach-first-clear',
    title: '初试锋芒',
    desc: '通关第 1 座浮岛关卡',
    color: '#34D399',
    rewardCoins: 100,
    rewardScrolls: 2,
    rewardStones: 1,
    statBonusLabel: '攻+3',
    check: (s) => ({ cur: Math.min(1, s.clearedStageIds.length), target: 1 }),
  },
  {
    id: 'ach-kills-100',
    title: '星野清道夫',
    desc: '累计击败 100 只怪物',
    color: '#FB7185',
    rewardCoins: 180,
    rewardScrolls: 2,
    rewardStones: 1,
    statBonusLabel: 'HP+40',
    check: (s) => ({ cur: Math.min(100, s.totalKills), target: 100 }),
  },
  {
    id: 'ach-res-25',
    title: '词魂共鸣者',
    desc: '累计答对 25 次词魂挑战',
    color: '#38BDF8',
    rewardCoins: 200,
    rewardScrolls: 3,
    rewardStones: 2,
    statBonusLabel: '攻+5',
    check: (s) => ({ cur: Math.min(25, s.totalResonanceHits), target: 25 }),
  },
  {
    id: 'ach-streak-8',
    title: '无瑕学霸',
    desc: '达成 8 次词魂连续答对',
    color: '#A78BFA',
    rewardCoins: 220,
    rewardScrolls: 3,
    rewardStones: 2,
    statBonusLabel: '暴+4%',
    check: (s) => ({ cur: Math.min(8, s.bestWordStreak), target: 8 }),
  },
  {
    id: 'ach-star-5',
    title: '星辉初耀',
    desc: '任意装备强化至 +5 星',
    color: '#F59E0B',
    rewardCoins: 160,
    rewardScrolls: 2,
    rewardStones: 2,
    statBonusLabel: '攻+6',
    check: (s) => ({ cur: Math.min(5, Math.max(0, ...Object.values(s.gearEnhancements ?? {}))), target: 5 }),
  },
  {
    id: 'ach-star-10',
    title: '十星神铸',
    desc: '任意装备强化至满级 +10 星',
    color: '#FDE047',
    rewardCoins: 400,
    rewardScrolls: 4,
    rewardStones: 4,
    statBonusLabel: '攻+12',
    check: (s) => ({ cur: Math.min(10, Math.max(0, ...Object.values(s.gearEnhancements ?? {}))), target: 10 }),
  },
  {
    id: 'ach-elites-10',
    title: '悬赏终结者',
    desc: '击败 10 只精英或错题悬赏怪',
    color: '#F43F5E',
    rewardCoins: 240,
    rewardScrolls: 3,
    rewardStones: 2,
    statBonusLabel: '攻+6',
    check: (s) => ({ cur: Math.min(10, s.elitesDefeated), target: 10 }),
  },
  {
    id: 'ach-jump-1',
    title: '云端轻功',
    desc: '通关 1 次跳跳乐秘境',
    color: '#2DD4BF',
    rewardCoins: 200,
    rewardScrolls: 3,
    rewardStones: 2,
    statBonusLabel: '移速+10',
    check: (s) => ({ cur: Math.min(1, s.jumpQuestsCleared), target: 1 }),
  },
  {
    id: 'ach-bonus-3',
    title: '秘境大富翁',
    desc: '完成 3 次星穹秘境奖励房',
    color: '#FACC15',
    rewardCoins: 240,
    rewardScrolls: 3,
    rewardStones: 2,
    statBonusLabel: '金币+8%',
    check: (s) => ({ cur: Math.min(3, s.bonusRoomsCleared), target: 3 }),
  },
  {
    id: 'ach-relic-3',
    title: '魂核收集家',
    desc: '收集 3 枚首领专属魂核',
    color: '#C084FC',
    rewardCoins: 260,
    rewardScrolls: 3,
    rewardStones: 3,
    statBonusLabel: 'HP+65',
    check: (s) => ({ cur: Math.min(3, s.unlockedBossRelics?.length ?? 0), target: 3 }),
  },
  {
    id: 'ach-tower-5',
    title: '星塔突破者',
    desc: '无尽星象塔达到第 5 层',
    color: '#60A5FA',
    rewardCoins: 260,
    rewardScrolls: 4,
    rewardStones: 2,
    statBonusLabel: '攻+8',
    check: (s) => ({ cur: Math.min(5, s.bestTowerFloor), target: 5 }),
  },
  {
    id: 'ach-tower-10',
    title: '穹顶登峰者',
    desc: '无尽星象塔达到第 10 层',
    color: '#FDE047',
    rewardCoins: 450,
    rewardScrolls: 5,
    rewardStones: 4,
    statBonusLabel: '攻+14',
    check: (s) => ({ cur: Math.min(10, s.bestTowerFloor), target: 10 }),
  },
];

export function computeAchievementStats(save: GameSave): {
  atkBonus: number;
  hpBonus: number;
  critBonus: number;
  speedBonus: number;
  coinBonus: number;
} {
  const claimed = new Set(save.claimedAchievements ?? []);
  let atkBonus = 0;
  let hpBonus = 0;
  let critBonus = 0;
  let speedBonus = 0;
  let coinBonus = 0;
  if (claimed.has('ach-first-clear')) atkBonus += 3;
  if (claimed.has('ach-kills-100')) hpBonus += 40;
  if (claimed.has('ach-res-25')) atkBonus += 5;
  if (claimed.has('ach-streak-8')) critBonus += 0.04;
  if (claimed.has('ach-star-5')) atkBonus += 6;
  if (claimed.has('ach-star-10')) atkBonus += 12;
  if (claimed.has('ach-elites-10')) atkBonus += 6;
  if (claimed.has('ach-jump-1')) speedBonus += 10;
  if (claimed.has('ach-bonus-3')) coinBonus += 0.08;
  if (claimed.has('ach-relic-3')) hpBonus += 65;
  if (claimed.has('ach-tower-5')) atkBonus += 8;
  if (claimed.has('ach-tower-10')) atkBonus += 14;
  return { atkBonus, hpBonus, critBonus, speedBonus, coinBonus };
}

export const SCROLL_SHOP_PRICE = 65;
export const STONE_SHOP_PRICE = 85;

export function getGearSlotColor(slot: GearSlot): string {
  return slot === 'weapon' ? '#F59E0B' : slot === 'armor' ? '#38BDF8' : '#C084FC';
}
