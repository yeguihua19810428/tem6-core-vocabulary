import type { ContinentId, UnitSummary } from '../types';
import {
  BUILTIN_UNIT_SUMMARIES,
  CONTINENTS,
  getPetBonus,
  getPetById,
} from '../data';
import type {
  BiomeId,
  BiomeTheme,
  BouncePad,
  ComputedStats,
  EquipmentItem,
  GameSave,
  JobDef,
  JobId,
  JobTier,
  Ladder,
  MapDef,
  MonsterArchetype,
  NpcEntity,
  Platform,
  Portal,
  PotionDef,
  PotionId,
  PropDecor,
  WindZone,
} from './types';
import {
  computeAchievementStats,
  computeActiveSetBonus,
  computeCodexStats,
  getStarCritBonus,
  getStarStatMultiplier,
} from './systems';

export const JOB_ORDER: JobId[] = ['warrior', 'mage', 'archer', 'thief'];

export const JOBS: Record<JobId, JobDef> = {
  warrior: {
    id: 'warrior',
    name: '星耀战士',
    tiers: {
      1: { title: '见习剑士', badge: '一转' },
      2: { title: '星辉骑士', badge: '二转' },
      3: { title: '苍穹圣骑', badge: '三转' },
    },
    englishTag: 'Vanguard',
    tagline: '厚甲霸体 · 大范围重斩与旋风破阵',
    primaryColor: '#C94A38',
    secondaryColor: '#F3D8A8',
    accentColor: '#FFCA57',
    weaponKind: 'sword',
    baseHp: 190,
    baseMp: 70,
    baseAtk: 26,
    baseDef: 14,
    speed: 285,
    jumpVel: 615,
    critBase: 0.14,
    attackCooldown: 0.34,
    attackRange: 118,
    doubleJump: true,
    mobility: {
      id: 'shield-charge',
      name: '重盾冲锋',
      cooldown: 3.4,
      desc: '向前高速撞击击退敌群，并获得短时护盾减伤',
      accent: '#F59E0B',
      airTrait: '二段跳 · 重击震地',
      maxJumps: 2,
    },
    passives: [
      { id: 'w-fortitude', name: '刚毅体魄', desc: '提升生命上限与防御力', maxLevel: 5, accent: '#FB7185', perLevelLabel: 'HP+42 / 防+4' },
      { id: 'w-breaker', name: '破阵重锋', desc: '提升攻击力与对首领伤害', maxLevel: 5, accent: '#F59E0B', perLevelLabel: '攻+6 / Boss伤+8%' },
      { id: 'w-vanguard', name: '战意护盾', desc: '延长护盾并暴击回血', maxLevel: 5, accent: '#FDE047', perLevelLabel: '盾+0.7s / 暴击回血+3' },
    ],
    skills: [
      {
        key: 'X',
        id: 'cleave',
        name: '烈阳横斩',
        mpCost: 14,
        cooldown: 2.2,
        desc: '挥出宽幅剑弧击退前方怪群，附带破甲伤害',
        accent: '#F59E0B',
        minTier: 1,
      },
      {
        key: 'C',
        id: 'whirlwind',
        name: '星旋飓风',
        mpCost: 22,
        cooldown: 5.0,
        desc: '疾风旋身冲击四周敌人，并获得短时护盾',
        accent: '#FB7185',
        minTier: 1,
      },
      {
        key: 'V',
        id: 'meteor',
        name: '天坠圣裁',
        mpCost: 34,
        cooldown: 8.5,
        desc: '引动星陨重砸大地，震眩范围内全部目标',
        accent: '#FDE047',
        minTier: 2,
      },
    ],
  },
  mage: {
    id: 'mage',
    name: '星语秘法',
    tiers: {
      1: { title: '星光法徒', badge: '一转' },
      2: { title: '奥术导师', badge: '二转' },
      3: { title: '穹顶贤者', badge: '三转' },
    },
    englishTag: 'Arcanist',
    tagline: '远程星弹 · 穿透光束与全屏雷暴',
    primaryColor: '#3B6CB8',
    secondaryColor: '#DCEEFF',
    accentColor: '#7DD3FC',
    weaponKind: 'staff',
    baseHp: 135,
    baseMp: 145,
    baseAtk: 28,
    baseDef: 7,
    speed: 270,
    jumpVel: 610,
    critBase: 0.16,
    attackCooldown: 0.36,
    attackRange: 360,
    doubleJump: true,
    mobility: {
      id: 'arcane-blink',
      name: '星界瞬步',
      cooldown: 2.6,
      desc: '短时无敌瞬移向前（按住↑可上瞬），脱险神器',
      accent: '#7DD3FC',
      airTrait: '按住跳跃可缓降浮空',
      maxJumps: 2,
    },
    passives: [
      { id: 'm-flow', name: '奥术回流', desc: '提升法力上限与回蓝速度', maxLevel: 5, accent: '#38BDF8', perLevelLabel: 'MP+28 / 回蓝+1.4/s' },
      { id: 'm-resonance', name: '星辰共鸣', desc: '提升法伤与词汇共鸣爆发威力', maxLevel: 5, accent: '#A78BFA', perLevelLabel: '攻+7 / 共鸣伤+12%' },
      { id: 'm-haste', name: '疾咒精通', desc: '提升暴击率并缩短技能冷却', maxLevel: 5, accent: '#60A5FA', perLevelLabel: '暴+3% / 冷却-5%' },
    ],
    skills: [
      {
        key: 'X',
        id: 'frost-nova',
        name: '霜环新星',
        mpCost: 18,
        cooldown: 2.8,
        desc: '释放寒冰星环冻结近身敌人并造成群体法伤',
        accent: '#38BDF8',
        minTier: 1,
      },
      {
        key: 'C',
        id: 'blink-burst',
        name: '星界闪现',
        mpCost: 22,
        cooldown: 4.8,
        desc: '向前瞬移并在原地留下一枚爆裂奥术球',
        accent: '#A78BFA',
        minTier: 1,
      },
      {
        key: 'V',
        id: 'starfall',
        name: '群星坠落',
        mpCost: 38,
        cooldown: 8.8,
        desc: '召唤多束流星穿透全场，清图效率极高',
        accent: '#60A5FA',
        minTier: 2,
      },
    ],
  },
  archer: {
    id: 'archer',
    name: '翠羽游侠',
    tiers: {
      1: { title: '林风弓手', badge: '一转' },
      2: { title: '逐风猎手', badge: '二转' },
      3: { title: '天翼神射', badge: '三转' },
    },
    englishTag: 'Ranger',
    tagline: '轻盈连射 · 穿透箭阵与箭雨覆盖',
    primaryColor: '#2D8A62',
    secondaryColor: '#E5F5D4',
    accentColor: '#A3E635',
    weaponKind: 'bow',
    baseHp: 155,
    baseMp: 95,
    baseAtk: 24,
    baseDef: 9,
    speed: 315,
    jumpVel: 645,
    critBase: 0.24,
    attackCooldown: 0.28,
    attackRange: 440,
    doubleJump: true,
    mobility: {
      id: 'wind-roll',
      name: '风翼翻滚',
      cooldown: 2.5,
      desc: '轻盈翻滚闪避并获 2 秒暴击率提升',
      accent: '#34D399',
      airTrait: '二段跳自动下射羽箭',
      maxJumps: 2,
    },
    passives: [
      { id: 'a-hawkeye', name: '鹰眼锐锋', desc: '大幅提升暴击率与暴击伤害', maxLevel: 5, accent: '#84CC16', perLevelLabel: '暴+4% / 暴伤+12%' },
      { id: 'a-gale', name: '逐风步法', desc: '提升移速与掉宝金币加成', maxLevel: 5, accent: '#34D399', perLevelLabel: '速+12 / 金币+7%' },
      { id: 'a-pierce', name: '连矢精通', desc: '提升攻击力与箭矢穿透次数', maxLevel: 5, accent: '#FACC15', perLevelLabel: '攻+6 / 穿透+1(偶)' },
    ],
    skills: [
      {
        key: 'X',
        id: 'triple-shot',
        name: '三联羽箭',
        mpCost: 14,
        cooldown: 2.0,
        desc: '扇形射出三支疾风箭，高暴击横扫平台',
        accent: '#84CC16',
        minTier: 1,
      },
      {
        key: 'C',
        id: 'wind-vault',
        name: '乘风跃击',
        mpCost: 18,
        cooldown: 4.2,
        desc: '向后轻盈翻跃并朝前方射出贯穿劲箭',
        accent: '#34D399',
        minTier: 1,
      },
      {
        key: 'V',
        id: 'arrow-rain',
        name: '翠岚箭雨',
        mpCost: 34,
        cooldown: 8.2,
        desc: '从高空倾泻密集羽箭覆盖整片战场',
        accent: '#FACC15',
        minTier: 2,
      },
    ],
  },
  thief: {
    id: 'thief',
    name: '月影飞侠',
    tiers: {
      1: { title: '巷影旅者', badge: '一转' },
      2: { title: '幻星刺客', badge: '二转' },
      3: { title: '夜幕暗主', badge: '三转' },
    },
    englishTag: 'Shadow',
    tagline: '极致机动 · 双星镖连掷与暴击瞬杀',
    primaryColor: '#5B4B8A',
    secondaryColor: '#EFE7FF',
    accentColor: '#F472B6',
    weaponKind: 'dagger',
    baseHp: 150,
    baseMp: 90,
    baseAtk: 25,
    baseDef: 8,
    speed: 340,
    jumpVel: 660,
    critBase: 0.28,
    attackCooldown: 0.24,
    attackRange: 300,
    doubleJump: true,
    mobility: {
      id: 'shadow-step',
      name: '暗影疾闪',
      cooldown: 2.1,
      desc: '高速穿怪无敌闪现，留下紫影残像',
      accent: '#E879F9',
      airTrait: '灵巧三段跳，高空无敌',
      maxJumps: 3,
    },
    passives: [
      { id: 't-lethal', name: '影刃要害', desc: '极致暴击与暴伤爆发', maxLevel: 5, accent: '#F472B6', perLevelLabel: '暴+4.5% / 暴伤+14%' },
      { id: 't-phantom', name: '夜行疾影', desc: '提升移速并缩短机动技冷却', maxLevel: 5, accent: '#C084FC', perLevelLabel: '速+14 / 机动CD-8%' },
      { id: 't-harvest', name: '淬星收割', desc: '提升攻击力与经验金币获取', maxLevel: 5, accent: '#E879F9', perLevelLabel: '攻+5 / 经验金币+6%' },
    ],
    skills: [
      {
        key: 'X',
        id: 'twin-star',
        name: '双星飞镖',
        mpCost: 12,
        cooldown: 1.8,
        desc: '疾掷两枚回旋手里剑，穿透并触发连击',
        accent: '#E879F9',
        minTier: 1,
      },
      {
        key: 'C',
        id: 'shadow-dash',
        name: '瞬影突袭',
        mpCost: 18,
        cooldown: 3.8,
        desc: '化作残影穿过敌群并留下高暴击斩击',
        accent: '#FB7185',
        minTier: 1,
      },
      {
        key: 'V',
        id: 'star-storm',
        name: '夜樱乱舞',
        mpCost: 32,
        cooldown: 7.8,
        desc: '八方飞射星镖风暴，收割全场怪物',
        accent: '#C084FC',
        minTier: 2,
      },
    ],
  },
};

export const EQUIPMENT_ITEMS: EquipmentItem[] = [
  // Starter Weapons (must match STARTER_GEAR in storage.ts)
  {
    id: 'w-sword-1',
    name: '见习星铁剑',
    slot: 'weapon',
    tier: 1,
    jobLock: 'warrior',
    price: 0,
    atkBonus: 6,
    defBonus: 0,
    hpBonus: 10,
    mpBonus: 0,
    critBonus: 0.02,
    speedBonus: 0,
    color: '#94A3B8',
    desc: '学院工坊铸造的新手佩剑，轻便结实。',
  },
  {
    id: 'w-staff-1',
    name: '橡木学徒杖',
    slot: 'weapon',
    tier: 1,
    jobLock: 'mage',
    price: 0,
    atkBonus: 7,
    defBonus: 0,
    hpBonus: 0,
    mpBonus: 20,
    critBonus: 0.02,
    speedBonus: 0,
    color: '#60A5FA',
    desc: '顶端镶嵌微光星石的入门法杖。',
  },
  {
    id: 'w-bow-1',
    name: '白桦短弓',
    slot: 'weapon',
    tier: 1,
    jobLock: 'archer',
    price: 0,
    atkBonus: 6,
    defBonus: 0,
    hpBonus: 0,
    mpBonus: 8,
    critBonus: 0.04,
    speedBonus: 8,
    color: '#4ADE80',
    desc: '韧性十足的林地短弓，射速轻快。',
  },
  {
    id: 'w-dagger-1',
    name: '暮铁短匕',
    slot: 'weapon',
    tier: 1,
    jobLock: 'thief',
    price: 0,
    atkBonus: 6,
    defBonus: 0,
    hpBonus: 0,
    mpBonus: 8,
    critBonus: 0.06,
    speedBonus: 12,
    color: '#C084FC',
    desc: '刃口藏有星纹，挥掷敏捷。',
  },
  // Tier 2 Weapons
  {
    id: 'w-sword-2',
    name: '曙光重剑',
    slot: 'weapon',
    tier: 2,
    jobLock: 'warrior',
    price: 220,
    atkBonus: 18,
    defBonus: 2,
    hpBonus: 30,
    mpBonus: 0,
    critBonus: 0.05,
    speedBonus: 0,
    color: '#F59E0B',
    desc: '沐浴晨辉的骑士巨剑，横扫力倍增。',
  },
  {
    id: 'w-staff-2',
    name: '潮汐星杖',
    slot: 'weapon',
    tier: 2,
    jobLock: 'mage',
    price: 220,
    atkBonus: 20,
    defBonus: 0,
    hpBonus: 10,
    mpBonus: 48,
    critBonus: 0.05,
    speedBonus: 0,
    color: '#38BDF8',
    desc: '聚拢镜湖灵流，法术威力跃升。',
  },
  {
    id: 'w-bow-2',
    name: '翠影长弓',
    slot: 'weapon',
    tier: 2,
    jobLock: 'archer',
    price: 220,
    atkBonus: 17,
    defBonus: 0,
    hpBonus: 15,
    mpBonus: 18,
    critBonus: 0.09,
    speedBonus: 14,
    color: '#22C55E',
    desc: '由航海港古藤雕琢，箭矢破空如风。',
  },
  {
    id: 'w-dagger-2',
    name: '碎月双刃',
    slot: 'weapon',
    tier: 2,
    jobLock: 'thief',
    price: 220,
    atkBonus: 17,
    defBonus: 0,
    hpBonus: 10,
    mpBonus: 18,
    critBonus: 0.12,
    speedBonus: 20,
    color: '#A855F7',
    desc: '月下泛起紫焰，连击暴击更为凌厉。',
  },
  // Tier 3 Weapons
  {
    id: 'w-sword-3',
    name: '苍穹圣光剑',
    slot: 'weapon',
    tier: 3,
    jobLock: 'warrior',
    price: 560,
    atkBonus: 36,
    defBonus: 6,
    hpBonus: 65,
    mpBonus: 15,
    critBonus: 0.08,
    speedBonus: 6,
    color: '#FACC15',
    desc: '封印星象之力的名剑，斩击自带金辉。',
  },
  {
    id: 'w-staff-3',
    name: '穹顶天穹杖',
    slot: 'weapon',
    tier: 3,
    jobLock: 'mage',
    price: 560,
    atkBonus: 40,
    defBonus: 2,
    hpBonus: 25,
    mpBonus: 95,
    critBonus: 0.09,
    speedBonus: 6,
    color: '#818CF8',
    desc: '星轨在杖端运转，轻松引动群星坠落。',
  },
  {
    id: 'w-bow-3',
    name: '苍岚神羽弓',
    slot: 'weapon',
    tier: 3,
    jobLock: 'archer',
    price: 560,
    atkBonus: 35,
    defBonus: 2,
    hpBonus: 30,
    mpBonus: 35,
    critBonus: 0.14,
    speedBonus: 24,
    color: '#10B981',
    desc: '羽弦轻颤即可连发破甲流矢。',
  },
  {
    id: 'w-dagger-3',
    name: '星陨幻影刃',
    slot: 'weapon',
    tier: 3,
    jobLock: 'thief',
    price: 560,
    atkBonus: 34,
    defBonus: 2,
    hpBonus: 25,
    mpBonus: 35,
    critBonus: 0.18,
    speedBonus: 30,
    color: '#EC4899',
    desc: '淬炼陨星碎片，瞬息之间斩断护盾。',
  },
  // Tier 4 Weapons (Legendary)
  {
    id: 'w-all-4',
    name: '星象真知圣器',
    slot: 'weapon',
    tier: 4,
    price: 1180,
    atkBonus: 62,
    defBonus: 10,
    hpBonus: 110,
    mpBonus: 100,
    critBonus: 0.16,
    speedBonus: 28,
    color: '#FDE047',
    desc: '全职业通用的至高圣器，蕴含七座浮岛的共鸣之力。',
  },
  // Armors
  {
    id: 'a-cloth-1',
    name: '学者旅行袍',
    slot: 'armor',
    tier: 1,
    price: 0,
    atkBonus: 0,
    defBonus: 4,
    hpBonus: 20,
    mpBonus: 10,
    critBonus: 0,
    speedBonus: 0,
    color: '#94A3B8',
    desc: '轻暖耐穿的学院制式长袍。',
  },
  {
    id: 'a-leather-2',
    name: '巡风皮甲',
    slot: 'armor',
    tier: 2,
    price: 190,
    atkBonus: 3,
    defBonus: 10,
    hpBonus: 55,
    mpBonus: 20,
    critBonus: 0.03,
    speedBonus: 10,
    color: '#65A30D',
    desc: '兼顾防护与机动，跳跃感更加轻快。',
  },
  {
    id: 'a-plate-3',
    name: '星纹秘银甲',
    slot: 'armor',
    tier: 3,
    price: 490,
    atkBonus: 6,
    defBonus: 20,
    hpBonus: 120,
    mpBonus: 40,
    critBonus: 0.04,
    speedBonus: 10,
    color: '#38BDF8',
    desc: '铭刻守护符文的秘银胸甲，大幅提升容错。',
  },
  {
    id: 'a-royal-4',
    name: '穹顶天衣',
    slot: 'armor',
    tier: 4,
    price: 980,
    atkBonus: 12,
    defBonus: 32,
    hpBonus: 220,
    mpBonus: 80,
    critBonus: 0.08,
    speedBonus: 20,
    color: '#FBBF24',
    desc: '以浮岛云丝编织的传说礼甲，万法难侵。',
  },
  // Charms
  {
    id: 'c-star-1',
    name: '铜星徽章',
    slot: 'charm',
    tier: 1,
    price: 0,
    atkBonus: 2,
    defBonus: 1,
    hpBonus: 10,
    mpBonus: 10,
    critBonus: 0.02,
    speedBonus: 0,
    color: '#D97706',
    desc: '刻有基础音标纹路的小徽章。',
  },
  {
    id: 'c-coin-2',
    name: '银币幸运佩',
    slot: 'charm',
    tier: 2,
    price: 210,
    atkBonus: 5,
    defBonus: 3,
    hpBonus: 35,
    mpBonus: 28,
    critBonus: 0.05,
    speedBonus: 8,
    color: '#F59E0B',
    desc: '来自银币议事庭的护符，攻守兼备。',
  },
  {
    id: 'c-prism-3',
    name: '镜湖共鸣石',
    slot: 'charm',
    tier: 3,
    price: 520,
    atkBonus: 12,
    defBonus: 6,
    hpBonus: 70,
    mpBonus: 60,
    critBonus: 0.08,
    speedBonus: 16,
    color: '#A78BFA',
    desc: '答题共鸣时流转虹光，暴击手感极佳。',
  },
  {
    id: 'c-crown-4',
    name: '七岛星冕',
    slot: 'charm',
    tier: 4,
    price: 1050,
    atkBonus: 22,
    defBonus: 12,
    hpBonus: 140,
    mpBonus: 100,
    critBonus: 0.14,
    speedBonus: 24,
    color: '#FDE047',
    desc: '凝聚七大陆星辉的冠冕饰品，傲视群魔。',
  },
];

export const POTIONS: PotionDef[] = [
  {
    id: 'hp-sm',
    name: '苹果红药',
    shortLabel: '红药',
    price: 25,
    hpRestore: 0.45,
    mpRestore: 0,
    color: '#EF4444',
    desc: '回复 45% 最大生命值',
  },
  {
    id: 'hp-md',
    name: '浆果强效药',
    shortLabel: '强红',
    price: 55,
    hpRestore: 0.75,
    mpRestore: 0,
    color: '#DC2626',
    desc: '回复 75% 最大生命值',
  },
  {
    id: 'hp-lg',
    name: '圣泉急救瓶',
    shortLabel: '大红',
    price: 95,
    hpRestore: 1,
    mpRestore: 0,
    color: '#F43F5E',
    desc: '回满 100% 生命值',
  },
  {
    id: 'mp-sm',
    name: '薄荷蓝药',
    shortLabel: '蓝药',
    price: 28,
    hpRestore: 0,
    mpRestore: 0.6,
    color: '#3B82F6',
    desc: '回复 60% 最大法力值',
  },
  {
    id: 'elixir',
    name: '星露万能药',
    shortLabel: '星露',
    price: 130,
    hpRestore: 1,
    mpRestore: 1,
    color: '#A855F7',
    desc: '同时回满生命与法力值',
  },
];

export const POTION_MAP: Record<PotionId, PotionDef> = POTIONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<PotionId, PotionDef>,
);

function makeMonster(m: MonsterArchetype): MonsterArchetype {
  return m;
}

export const BIOMES: Record<BiomeId, BiomeTheme> = {
  town: {
    id: 'town',
    name: '星语村',
    skyTop: '#3E82C6',
    skyMid: '#7BBCE8',
    skyBottom: '#DFF3FF',
    sunColor: '#FFF3B0',
    farHillColor: '#76A9C9',
    midHillColor: '#5B9D74',
    nearPropColor: '#3E7A56',
    groundFill: '#6B4E35',
    groundCap: '#5CB85C',
    groundAccent: '#86D672',
    platformFill: '#9B6B43',
    platformCap: '#6FC45D',
    ropeColor: '#C59A5B',
    ambientKind: 'petal',
    ambientColor: '#FFD6E7',
    landmarkStyle: 'village',
    monsters: [
      makeMonster({ id: 't1', name: '草芽露露', shape: 'slime', bodyColor: '#55D6BE', capColor: '#A7F3D0', eyeColor: '#1E293B', size: 1, hpMul: 1, atkMul: 0.8, speed: 60, jumpChance: 0.008 }),
      makeMonster({ id: 't2', name: '暖帽小菇', shape: 'mushroom', bodyColor: '#F6E8CE', capColor: '#EA7052', eyeColor: '#1E293B', size: 1, hpMul: 1, atkMul: 0.8, speed: 65, jumpChance: 0.01 }),
      makeMonster({ id: 't3', name: '绒翼幼雀', shape: 'owl', bodyColor: '#90B8E8', capColor: '#E0F2FE', eyeColor: '#1E293B', size: 0.9, hpMul: 1, atkMul: 0.8, speed: 75, jumpChance: 0.01, flying: true }),
    ],
    boss: { id: 'tboss', name: '晨风守卫', bossTitle: '星语村试炼官', shape: 'golem', bodyColor: '#6B8BA4', capColor: '#FDE68A', eyeColor: '#F59E0B', size: 1.8, hpMul: 5, atkMul: 1.4, speed: 55, jumpChance: 0.008 },
  },
  bonus: {
    id: 'bonus',
    name: '星穹秘境',
    skyTop: '#2D1A54',
    skyMid: '#5E348C',
    skyBottom: '#F5D0A9',
    sunColor: '#FEF08A',
    farHillColor: '#4A2B73',
    midHillColor: '#3B235E',
    nearPropColor: '#2A1845',
    groundFill: '#4C3064',
    groundCap: '#F59E0B',
    groundAccent: '#FDE68A',
    platformFill: '#6D488E',
    platformCap: '#FDE047',
    ropeColor: '#FCD34D',
    ambientKind: 'star',
    ambientColor: '#FEF08A',
    landmarkStyle: 'citadel',
    monsters: [
      makeMonster({ id: 'b-m1', name: '金辉史莱姆', shape: 'slime', bodyColor: '#FACC15', capColor: '#FEF9C3', eyeColor: '#451A03', size: 1.1, hpMul: 0.72, atkMul: 0.3, speed: 92, jumpChance: 0.02 }),
      makeMonster({ id: 'b-m2', name: '星宝精灵', shape: 'sprite', bodyColor: '#F59E0B', capColor: '#FFFBEB', eyeColor: '#451A03', size: 1.0, hpMul: 0.68, atkMul: 0.3, speed: 112, jumpChance: 0.01, flying: true }),
      makeMonster({ id: 'b-m3', name: '琉璃宝箱怪', shape: 'golem', bodyColor: '#D97706', capColor: '#FDE047', eyeColor: '#FEF08A', size: 1.25, hpMul: 1.15, atkMul: 0.25, speed: 32, jumpChance: 0.005 }),
    ],
    boss: { id: 'b-boss', name: '星穹宝箱王', bossTitle: '秘境宝藏守护灵', shape: 'golem', bodyColor: '#B45309', capColor: '#FEF08A', eyeColor: '#F59E0B', size: 1.65, hpMul: 3.5, atkMul: 0.4, speed: 50, jumpChance: 0.01 },
  },
  jump: {
    id: 'jump',
    name: '云端跳跳乐',
    skyTop: '#0F4C5C',
    skyMid: '#2EC4B6',
    skyBottom: '#E0FBF9',
    sunColor: '#FEF9C3',
    farHillColor: '#48A9A6',
    midHillColor: '#2A9D8F',
    nearPropColor: '#1E6F64',
    groundFill: '#455A64',
    groundCap: '#2DD4BF',
    groundAccent: '#99F6E4',
    platformFill: '#335C67',
    platformCap: '#5EEAD4',
    ropeColor: '#FDE68A',
    ambientKind: 'bubble',
    ambientColor: '#CCFBF1',
    landmarkStyle: 'harbor',
    monsters: [
      makeMonster({ id: 'b-m1', name: '金辉史莱姆', shape: 'slime', bodyColor: '#FACC15', capColor: '#FEF9C3', eyeColor: '#451A03', size: 1.0, hpMul: 0.6, atkMul: 0.2, speed: 70, jumpChance: 0.01 }),
      makeMonster({ id: 'b-m2', name: '星宝精灵', shape: 'sprite', bodyColor: '#F59E0B', capColor: '#FFFBEB', eyeColor: '#451A03', size: 1.0, hpMul: 0.6, atkMul: 0.2, speed: 90, jumpChance: 0.01, flying: true }),
      makeMonster({ id: 'b-m3', name: '琉璃宝箱怪', shape: 'golem', bodyColor: '#D97706', capColor: '#FDE047', eyeColor: '#FEF08A', size: 1.15, hpMul: 1.0, atkMul: 0.2, speed: 30, jumpChance: 0.005 }),
    ],
    boss: { id: 'b-boss', name: '星穹宝箱王', bossTitle: '云端守宝灵', shape: 'golem', bodyColor: '#B45309', capColor: '#FEF08A', eyeColor: '#F59E0B', size: 1.6, hpMul: 3, atkMul: 0.4, speed: 50, jumpChance: 0.01 },
  },
  tower: {
    id: 'tower',
    name: '无尽星象塔',
    skyTop: '#16132E',
    skyMid: '#372B6B',
    skyBottom: '#8C6BB1',
    sunColor: '#E0E7FF',
    farHillColor: '#2B2152',
    midHillColor: '#221840',
    nearPropColor: '#160E2B',
    groundFill: '#2E254B',
    groundCap: '#818CF8',
    groundAccent: '#C4B5FD',
    platformFill: '#433878',
    platformCap: '#A78BFA',
    ropeColor: '#FDE68A',
    ambientKind: 'star',
    ambientColor: '#E9D5FF',
    landmarkStyle: 'tower',
    monsters: [
      makeMonster({ id: 'c6-m1', name: '梦泡史莱姆', shape: 'slime', bodyColor: '#818CF8', capColor: '#E0E7FF', eyeColor: '#1E1B4B', size: 1.08, hpMul: 1.25, atkMul: 1.18, speed: 95, jumpChance: 0.015 }),
      makeMonster({ id: 'c6-m2', name: '心念精灵', shape: 'sprite', bodyColor: '#C084FC', capColor: '#FAE8FF', eyeColor: '#1E1B4B', size: 1.04, hpMul: 1.2, atkMul: 1.25, speed: 120, jumpChance: 0.01, flying: true }),
      makeMonster({ id: 'c7-m3', name: '绯羽天狐', shape: 'fox', bodyColor: '#EA580C', capColor: '#FEF08A', eyeColor: '#0F172A', size: 1.08, hpMul: 1.32, atkMul: 1.28, speed: 124, jumpChance: 0.02 }),
    ],
    boss: { id: 'c7-boss', name: '穹顶炎龙像', bossTitle: '星塔镇守领主', shape: 'golem', bodyColor: '#6D28D9', capColor: '#FDE047', eyeColor: '#38BDF8', size: 2.15, hpMul: 9.2, atkMul: 1.82, speed: 84, jumpChance: 0.016 },
  },
  c1: {
    id: 'c1',
    name: '星象研习院',
    skyTop: '#244A86',
    skyMid: '#5D8ED1',
    skyBottom: '#CBE6FF',
    sunColor: '#FFF5C2',
    farHillColor: '#5C7EB5',
    midHillColor: '#488A7C',
    nearPropColor: '#31655A',
    groundFill: '#59483B',
    groundCap: '#4E9F6F',
    groundAccent: '#7ED6A1',
    platformFill: '#5D6F8E',
    platformCap: '#8EC5FC',
    ropeColor: '#D6B170',
    ambientKind: 'star',
    ambientColor: '#FEF08A',
    landmarkStyle: 'observatory' as unknown as BiomeTheme['landmarkStyle'],
    monsters: [
      makeMonster({ id: 'c1-m1', name: '星露史莱姆', shape: 'slime', bodyColor: '#4AA8E8', capColor: '#BAE6FD', eyeColor: '#0F172A', size: 1.0, hpMul: 1.0, atkMul: 0.9, speed: 78, jumpChance: 0.012 }),
      makeMonster({ id: 'c1-m2', name: '蓝帽星菇', shape: 'mushroom', bodyColor: '#F8F1E1', capColor: '#3B6CB8', eyeColor: '#0F172A', size: 1.05, hpMul: 1.15, atkMul: 1.0, speed: 84, jumpChance: 0.015 }),
      makeMonster({ id: 'c1-m3', name: '观测枭灵', shape: 'owl', bodyColor: '#6378A8', capColor: '#FCD34D', eyeColor: '#FEF08A', size: 0.95, hpMul: 0.95, atkMul: 1.05, speed: 96, jumpChance: 0.01, flying: true }),
    ],
    boss: { id: 'c1-boss', name: '浑天星偶', bossTitle: '研习院星轨守门者', shape: 'golem', bodyColor: '#3F5D8C', capColor: '#FACC15', eyeColor: '#7DD3FC', size: 1.9, hpMul: 7.5, atkMul: 1.55, speed: 68, jumpChance: 0.012 },
  },
  c2: {
    id: 'c2',
    name: '银币议事庭',
    skyTop: '#6C4A2C',
    skyMid: '#C08A4F',
    skyBottom: '#FCE7C2',
    sunColor: '#FFE599',
    farHillColor: '#A37A54',
    midHillColor: '#7E6542',
    nearPropColor: '#5B462E',
    groundFill: '#644830',
    groundCap: '#C19A4B',
    groundAccent: '#EAD081',
    platformFill: '#7D5C3B',
    platformCap: '#E6BA5C',
    ropeColor: '#D4A857',
    ambientKind: 'dust',
    ambientColor: '#FDE68A',
    landmarkStyle: 'citadel',
    monsters: [
      makeMonster({ id: 'c2-m1', name: '铜壳甲虫', shape: 'beetle', bodyColor: '#B4792B', capColor: '#F6D365', eyeColor: '#1E1B18', size: 1.05, hpMul: 1.25, atkMul: 1.05, speed: 82, jumpChance: 0.01 }),
      makeMonster({ id: 'c2-m2', name: '算筹小狐', shape: 'fox', bodyColor: '#D9822B', capColor: '#FEF3C7', eyeColor: '#1E293B', size: 1.0, hpMul: 1.1, atkMul: 1.1, speed: 105, jumpChance: 0.018 }),
      makeMonster({ id: 'c2-m3', name: '金券蝠灵', shape: 'bat', bodyColor: '#6D4C41', capColor: '#FBBF24', eyeColor: '#FEF08A', size: 0.95, hpMul: 0.98, atkMul: 1.15, speed: 112, jumpChance: 0.01, flying: true }),
    ],
    boss: { id: 'c2-boss', name: '天平石像鬼', bossTitle: '议事庭黄金裁决者', shape: 'golem', bodyColor: '#8C6223', capColor: '#FDE047', eyeColor: '#F59E0B', size: 1.95, hpMul: 8.2, atkMul: 1.65, speed: 72, jumpChance: 0.012 },
  },
  c3: {
    id: 'c3',
    name: '格物炼金塔',
    skyTop: '#1F4A52',
    skyMid: '#3C818C',
    skyBottom: '#C1ECEB',
    sunColor: '#E6FFFA',
    farHillColor: '#3A6B74',
    midHillColor: '#2E585F',
    nearPropColor: '#204247',
    groundFill: '#3B4854',
    groundCap: '#3CA4A8',
    groundAccent: '#7CE4DE',
    platformFill: '#455A64',
    platformCap: '#64DFDF',
    ropeColor: '#B0BEC5',
    ambientKind: 'spark',
    ambientColor: '#99F6E4',
    landmarkStyle: 'tower',
    monsters: [
      makeMonster({ id: 'c3-m1', name: '汽泡凝胶', shape: 'slime', bodyColor: '#2EC4B6', capColor: '#CBF3F0', eyeColor: '#0F172A', size: 1.05, hpMul: 1.2, atkMul: 1.1, speed: 84, jumpChance: 0.014 }),
      makeMonster({ id: 'c3-m2', name: '熔炉精灵', shape: 'sprite', bodyColor: '#F48C06', capColor: '#FFE8A3', eyeColor: '#1E293B', size: 0.98, hpMul: 1.1, atkMul: 1.2, speed: 108, jumpChance: 0.01, flying: true }),
      makeMonster({ id: 'c3-m3', name: '磁铁甲蟹', shape: 'crab', bodyColor: '#4A7C89', capColor: '#80ED99', eyeColor: '#0F172A', size: 1.1, hpMul: 1.35, atkMul: 1.15, speed: 76, jumpChance: 0.008 }),
    ],
    boss: { id: 'c3-boss', name: '以太机甲', bossTitle: '炼金塔核心守卫', shape: 'golem', bodyColor: '#2D626B', capColor: '#5EEAD4', eyeColor: '#F97316', size: 2.0, hpMul: 8.8, atkMul: 1.7, speed: 76, jumpChance: 0.014 },
  },
  c4: {
    id: 'c4',
    name: '翠林航海港',
    skyTop: '#1E5B4D',
    skyMid: '#4FA497',
    skyBottom: '#D8F5EC',
    sunColor: '#FFF8C4',
    farHillColor: '#3E8278',
    midHillColor: '#2D7D5B',
    nearPropColor: '#1E5A42',
    groundFill: '#6B4F37',
    groundCap: '#4FB06D',
    groundAccent: '#86EFAC',
    platformFill: '#8B6240',
    platformCap: '#62C284',
    ropeColor: '#E3B977',
    ambientKind: 'leaf',
    ambientColor: '#BBF7D0',
    landmarkStyle: 'harbor',
    monsters: [
      makeMonster({ id: 'c4-m1', name: '礁岩小蟹', shape: 'crab', bodyColor: '#E06D53', capColor: '#FDE68A', eyeColor: '#1E293B', size: 1.0, hpMul: 1.25, atkMul: 1.12, speed: 88, jumpChance: 0.01 }),
      makeMonster({ id: 'c4-m2', name: '苔冠蘑菇', shape: 'mushroom', bodyColor: '#F5EFE0', capColor: '#248A5C', eyeColor: '#1E293B', size: 1.05, hpMul: 1.3, atkMul: 1.1, speed: 80, jumpChance: 0.016 }),
      makeMonster({ id: 'c4-m3', name: '海雾幽灵', shape: 'ghost', bodyColor: '#E0F7FA', capColor: '#5EEAD4', eyeColor: '#0F172A', size: 1.0, hpMul: 1.15, atkMul: 1.2, speed: 100, jumpChance: 0.01, flying: true }),
    ],
    boss: { id: 'c4-boss', name: '珊瑚巨钳', bossTitle: '航海港潮汐领主', shape: 'crab', bodyColor: '#BE4B3B', capColor: '#5EEAD4', eyeColor: '#FEF08A', size: 2.0, hpMul: 9.2, atkMul: 1.75, speed: 78, jumpChance: 0.012 },
  },
  c5: {
    id: 'c5',
    name: '典籍博雅馆',
    skyTop: '#4C2839',
    skyMid: '#8F5669',
    skyBottom: '#F6DFE6',
    sunColor: '#FFE8D6',
    farHillColor: '#7A4658',
    midHillColor: '#5C3443',
    nearPropColor: '#3E212C',
    groundFill: '#53353D',
    groundCap: '#B87886',
    groundAccent: '#F3C6D0',
    platformFill: '#6E414E',
    platformCap: '#E5B2BE',
    ropeColor: '#D8B4A0',
    ambientKind: 'feather',
    ambientColor: '#FCE7F3',
    landmarkStyle: 'library',
    monsters: [
      makeMonster({ id: 'c5-m1', name: '墨页幽魂', shape: 'ghost', bodyColor: '#F3E8EE', capColor: '#9D5C6E', eyeColor: '#2E1019', size: 1.0, hpMul: 1.25, atkMul: 1.2, speed: 98, jumpChance: 0.01, flying: true }),
      makeMonster({ id: 'c5-m2', name: '书签狐妖', shape: 'fox', bodyColor: '#A94F63', capColor: '#FFE4E6', eyeColor: '#1E293B', size: 1.05, hpMul: 1.32, atkMul: 1.22, speed: 112, jumpChance: 0.018 }),
      makeMonster({ id: 'c5-m3', name: '卷轴猫头鹰', shape: 'owl', bodyColor: '#7C4B5C', capColor: '#FDE68A', eyeColor: '#FEF08A', size: 1.0, hpMul: 1.28, atkMul: 1.25, speed: 108, jumpChance: 0.01, flying: true }),
    ],
    boss: { id: 'c5-boss', name: '禁书守卷者', bossTitle: '博雅馆红绒大祭司', shape: 'owl', bodyColor: '#6D2E46', capColor: '#FBBF24', eyeColor: '#FDE047', size: 2.05, hpMul: 9.8, atkMul: 1.85, speed: 82, jumpChance: 0.014, flying: false },
  },
  c6: {
    id: 'c6',
    name: '镜湖心智坊',
    skyTop: '#2B2852',
    skyMid: '#5F5A9E',
    skyBottom: '#DFDCFA',
    sunColor: '#F3E8FF',
    farHillColor: '#4B4480',
    midHillColor: '#3B3566',
    nearPropColor: '#272347',
    groundFill: '#343052',
    groundCap: '#7C75C9',
    groundAccent: '#C4B5FD',
    platformFill: '#474170',
    platformCap: '#A5B4FC',
    ropeColor: '#C4B5FD',
    ambientKind: 'bubble',
    ambientColor: '#DDD6FE',
    landmarkStyle: 'mirror',
    monsters: [
      makeMonster({ id: 'c6-m1', name: '梦泡史莱姆', shape: 'slime', bodyColor: '#818CF8', capColor: '#E0E7FF', eyeColor: '#1E1B4B', size: 1.05, hpMul: 1.35, atkMul: 1.25, speed: 92, jumpChance: 0.018 }),
      makeMonster({ id: 'c6-m2', name: '心念精灵', shape: 'sprite', bodyColor: '#C084FC', capColor: '#FAE8FF', eyeColor: '#1E1B4B', size: 1.0, hpMul: 1.28, atkMul: 1.32, speed: 118, jumpChance: 0.01, flying: true }),
      makeMonster({ id: 'c6-m3', name: '幻镜夜蝠', shape: 'bat', bodyColor: '#4C1D95', capColor: '#C4B5FD', eyeColor: '#F472B6', size: 1.0, hpMul: 1.24, atkMul: 1.3, speed: 126, jumpChance: 0.01, flying: true }),
    ],
    boss: { id: 'c6-boss', name: '镜渊影魔', bossTitle: '心智坊月影织梦者', shape: 'ghost', bodyColor: '#4B4470', capColor: '#E879F9', eyeColor: '#38BDF8', size: 2.1, hpMul: 10.6, atkMul: 1.92, speed: 88, jumpChance: 0.014, flying: false },
  },
  c7: {
    id: 'c7',
    name: '穹顶环球集',
    skyTop: '#5E2722',
    skyMid: '#B85A42',
    skyBottom: '#FCE0C6',
    sunColor: '#FFE4A1',
    farHillColor: '#91483A',
    midHillColor: '#71342B',
    nearPropColor: '#4D221C',
    groundFill: '#54302A',
    groundCap: '#CF6F4A',
    groundAccent: '#FDBA74',
    platformFill: '#7D3E32',
    platformCap: '#F59E0B',
    ropeColor: '#FCD34D',
    ambientKind: 'petal',
    ambientColor: '#FDE68A',
    landmarkStyle: 'citadel',
    monsters: [
      makeMonster({ id: 'c7-m1', name: '烈焰蘑菇', shape: 'mushroom', bodyColor: '#FEF3C7', capColor: '#DC2626', eyeColor: '#1E1B18', size: 1.1, hpMul: 1.48, atkMul: 1.35, speed: 96, jumpChance: 0.018 }),
      makeMonster({ id: 'c7-m2', name: '赤金甲虫', shape: 'beetle', bodyColor: '#B45309', capColor: '#FDE047', eyeColor: '#1E1B18', size: 1.12, hpMul: 1.55, atkMul: 1.38, speed: 92, jumpChance: 0.012 }),
      makeMonster({ id: 'c7-m3', name: '绯羽天狐', shape: 'fox', bodyColor: '#EA580C', capColor: '#FEF08A', eyeColor: '#0F172A', size: 1.08, hpMul: 1.42, atkMul: 1.42, speed: 122, jumpChance: 0.02 }),
    ],
    boss: { id: 'c7-boss', name: '穹顶炎龙像', bossTitle: '环球集终末守护神', shape: 'golem', bodyColor: '#8C2D19', capColor: '#FDE047', eyeColor: '#FB923C', size: 2.2, hpMul: 12.0, atkMul: 2.05, speed: 86, jumpChance: 0.016 },
  },
};

// Ensure landmarkStyle falls back cleanly for c1 observatory
BIOMES.c1.landmarkStyle = 'meadow';

export function getEquipmentById(id: string): EquipmentItem | undefined {
  return EQUIPMENT_ITEMS.find((i) => i.id === id);
}

export function getExpToNextLevel(level: number): number {
  return Math.round(70 + (level - 1) * 48 + Math.pow(level - 1, 1.55) * 18);
}

export function getJobAdvanceRequirement(tier: JobTier): number | null {
  if (tier === 1) return 5;
  if (tier === 2) return 12;
  return null;
}

export function canAdvanceJob(level: number, tier: JobTier): boolean {
  const req = getJobAdvanceRequirement(tier);
  return req !== null && level >= req;
}

export function getTotalSkillPoints(level: number): number {
  return Math.max(0, (Math.max(1, level) - 1) * 2) + 2; // Start with 2 SP so players can try builds immediately!
}

export function getSkillLevel(save: GameSave, skillId: string): number {
  const val = save.skillLevels?.[skillId] ?? 1;
  return Math.max(1, Math.min(5, Math.floor(val)));
}

export function getPassiveLevel(save: GameSave, passiveId: string): number {
  const val = save.passiveLevels?.[passiveId] ?? 0;
  return Math.max(0, Math.min(5, Math.floor(val)));
}

export function getSpentSkillPoints(save: GameSave): number {
  let spent = 0;
  for (const jobId of JOB_ORDER) {
    const job = JOBS[jobId];
    for (const sk of job.skills) {
      spent += Math.max(0, getSkillLevel(save, sk.id) - 1);
    }
    for (const ps of job.passives) {
      spent += getPassiveLevel(save, ps.id);
    }
  }
  return spent;
}

export function getAvailableSkillPoints(save: GameSave): number {
  return Math.max(0, getTotalSkillPoints(save.level) - getSpentSkillPoints(save));
}

export function computePlayerStats(save: GameSave): ComputedStats {
  const job = JOBS[save.job];
  const weapon = getEquipmentById(save.equipped.weapon);
  const armor = getEquipmentById(save.equipped.armor);
  const charm = getEquipmentById(save.equipped.charm);
  const tierMul = save.jobTier === 1 ? 1 : save.jobTier === 2 ? 1.24 : 1.52;
  const lv = Math.max(1, save.level);

  const starMul = (id?: string) => getStarStatMultiplier(id ? (save.gearEnhancements?.[id] ?? 0) : 0);
  const starCrit = (id?: string) => getStarCritBonus(id ? (save.gearEnhancements?.[id] ?? 0) : 0);

  let gearHp =
    Math.round((weapon?.hpBonus ?? 0) * starMul(weapon?.id)) +
    Math.round((armor?.hpBonus ?? 0) * starMul(armor?.id)) +
    Math.round((charm?.hpBonus ?? 0) * starMul(charm?.id));
  let gearMp =
    Math.round((weapon?.mpBonus ?? 0) * starMul(weapon?.id)) +
    Math.round((armor?.mpBonus ?? 0) * starMul(armor?.id)) +
    Math.round((charm?.mpBonus ?? 0) * starMul(charm?.id));
  let gearAtk =
    Math.round((weapon?.atkBonus ?? 0) * starMul(weapon?.id)) +
    Math.round((armor?.atkBonus ?? 0) * starMul(armor?.id)) +
    Math.round((charm?.atkBonus ?? 0) * starMul(charm?.id));
  const gearDef =
    Math.round((weapon?.defBonus ?? 0) * starMul(weapon?.id)) +
    Math.round((armor?.defBonus ?? 0) * starMul(armor?.id)) +
    Math.round((charm?.defBonus ?? 0) * starMul(charm?.id));
  let gearCrit =
    (weapon?.critBonus ?? 0) + starCrit(weapon?.id) +
    (armor?.critBonus ?? 0) + starCrit(armor?.id) +
    (charm?.critBonus ?? 0) + starCrit(charm?.id);
  let gearSpd = (weapon?.speedBonus ?? 0) + (armor?.speedBonus ?? 0) + (charm?.speedBonus ?? 0);

  // Random Affixes on equipped gear
  let affCritDmg = 0;
  let affBossDmg = 0;
  let affLifesteal = 0;
  let affCoin = 0;
  let affResonance = 0;
  let affMpRegen = 0;
  for (const gid of [weapon?.id, armor?.id, charm?.id]) {
    if (!gid) continue;
    const af = save.gearAffixes?.[gid];
    if (!af) continue;
    if (af.id === 'atk') gearAtk += af.value;
    else if (af.id === 'hp') gearHp += af.value;
    else if (af.id === 'crit') gearCrit += af.value / 100;
    else if (af.id === 'critDmg') affCritDmg += af.value / 100;
    else if (af.id === 'bossDmg') affBossDmg += af.value / 100;
    else if (af.id === 'speed') gearSpd += af.value;
    else if (af.id === 'lifesteal') affLifesteal += af.value;
    else if (af.id === 'coin') affCoin += af.value / 100;
    else if (af.id === 'resonance') affResonance += af.value / 100;
    else if (af.id === 'mpRegen') affMpRegen += af.value;
  }

  // Set bonuses
  const activeSet = computeActiveSetBonus([weapon, armor, charm]);

  // Boss Soul Relic
  const relicId = save.activeBossRelicId;
  let relicAtk = 0;
  let relicHp = 0;
  let relicMp = 0;
  let relicCrit = 0;
  let relicCritDmg = 0;
  let relicBossDmg = 0;
  let relicLifesteal = 0;
  let relicPierce = 0;
  let relicRes = 0;
  let relicCoin = 0;
  let relicCdRed = 0;
  let relicFeverMul = 1;
  let relicDashCrit = false;
  if (relicId === 'relic-c1') { relicDashCrit = true; relicAtk += 8; }
  if (relicId === 'relic-c2') { relicCoin += 0.25; relicCrit += 0.05; }
  if (relicId === 'relic-c3') { relicPierce += 1; relicCdRed += 0.08; }
  if (relicId === 'relic-c4') { relicLifesteal += 5; relicHp += 85; }
  if (relicId === 'relic-c5') { relicRes += 0.35; relicMp += 60; }
  if (relicId === 'relic-c6') { relicCritDmg += 0.24; relicFeverMul = 1.4; }
  if (relicId === 'relic-c7') { relicBossDmg += 0.28; relicAtk += 16; }

  // Codex & Achievement permanent bonuses
  const codex = computeCodexStats(save);
  const ach = computeAchievementStats(save);

  // Passive build bonuses (only active job's passives apply)
  const p = (id: string) => getPassiveLevel(save, id);
  const pHp = p('w-fortitude') * 42;
  const pDef = p('w-fortitude') * 4;
  const pAtk = p('w-breaker') * 6 + p('m-resonance') * 7 + p('a-pierce') * 6 + p('t-harvest') * 5;
  const pMp = p('m-flow') * 28;
  const pMpRegen = p('m-flow') * 1.4 + affMpRegen;
  const pCrit = p('m-haste') * 0.03 + p('a-hawkeye') * 0.04 + p('t-lethal') * 0.045;
  const pCritDmg = p('a-hawkeye') * 0.12 + p('t-lethal') * 0.14 + affCritDmg + relicCritDmg + (activeSet?.critDmgBonus ?? 0);
  const pSpeed = p('a-gale') * 12 + p('t-phantom') * 14;
  const pSkillCdMul = Math.max(0.58, 1 - p('m-haste') * 0.05 - (activeSet?.skillCdReduce ?? 0) - relicCdRed);
  const pDashCdMul = Math.max(0.55, 1 - p('t-phantom') * 0.08);
  const pBossDmgMul = 1 + p('w-breaker') * 0.08 + affBossDmg + (activeSet?.bossDmgBonus ?? 0) + relicBossDmg;
  const pShieldDurBonus = p('w-vanguard') * 0.7;
  const pLifestealOnCrit = p('w-vanguard') * 3 + affLifesteal + relicLifesteal;
  const pExtraPierce = Math.floor(p('a-pierce') / 2) + relicPierce;
  const pResonanceMul = 1 + p('m-resonance') * 0.12 + affResonance + relicRes;
  const pCoinBonus = p('a-gale') * 0.07 + p('t-harvest') * 0.06 + affCoin + (activeSet?.coinBonus ?? 0) + relicCoin + codex.coinBonus + ach.coinBonus;
  const pExpBonus = p('t-harvest') * 0.06;

  const pet = getPetById(save.activePetId);
  const petBonus = getPetBonus(save.activePetId);
  const petLevel = Math.max(1, Math.min(3, save.petLevels?.[save.activePetId] ?? 1));
  const petScale = 1 + (petLevel - 1) * 0.45;

  const petHpBonus = (petBonus.type === 'EXTRA_HEART' ? 40 : 0) * petScale;
  const coinBonus = (petBonus.type === 'EXTRA_COINS' ? 0.25 * petScale : 0) + pCoinBonus;
  const expBonus = (petBonus.type === 'EXTRA_HINT' ? 0.15 * petScale : 0) + pExpBonus;

  const baseAtkTotal = (job.baseAtk + (lv - 1) * 5.2 + gearAtk + pAtk + relicAtk + codex.atkBonus + ach.atkBonus) * tierMul;
  const finalAtk = Math.round(baseAtkTotal * (1 + (activeSet?.atkPct ?? 0)));

  return {
    maxHp: Math.round((job.baseHp + (lv - 1) * 24) * (save.jobTier === 3 ? 1.15 : save.jobTier === 2 ? 1.07 : 1) + gearHp + petHpBonus + pHp + relicHp + codex.hpBonus + ach.hpBonus),
    maxMp: Math.round((job.baseMp + (lv - 1) * 12) * (save.jobTier === 3 ? 1.15 : save.jobTier === 2 ? 1.08 : 1)) + gearMp + pMp + relicMp,
    atk: finalAtk,
    def: Math.round(job.baseDef + (lv - 1) * 2.1 + gearDef + pDef + codex.defBonus),
    critRate: Math.min(0.92, job.critBase + gearCrit + (save.jobTier - 1) * 0.04 + pCrit + (activeSet?.critBonus ?? 0) + relicCrit + ach.critBonus),
    critDamageMul: 1.8 + pCritDmg,
    moveSpeed: job.speed + gearSpd + (save.jobTier - 1) * 14 + pSpeed + (activeSet?.speedBonus ?? 0) + ach.speedBonus,
    mpRegenBonus: pMpRegen,
    hpRegenBonus: activeSet?.hpRegen ?? 0,
    skillCdMul: pSkillCdMul,
    dashCdMul: pDashCdMul,
    bossDmgMul: pBossDmgMul,
    shieldDurBonus: pShieldDurBonus,
    lifestealOnCrit: pLifestealOnCrit,
    extraPierce: pExtraPierce,
    resonanceBonusMul: pResonanceMul,
    feverChargeMul: relicFeverMul,
    coinBonus,
    expBonus,
    critSplash: Boolean(activeSet?.critSplash),
    dashCritGuaranteed: Boolean(activeSet?.dashCritGuaranteed || relicDashCrit),
    activeSetName: activeSet ? `${activeSet.name}(${activeSet.pieces}件)` : null,
    activeSetSummary: activeSet?.summary ?? null,
    petName: pet?.name ?? '星栗鼠',
    petBonusLabel: `${petBonus.label} (Lv.${petLevel})`,
    petLevel,
    weaponStar: weapon ? (save.gearEnhancements?.[weapon.id] ?? 0) : 0,
  };
}

export function isBossStageNumber(stageNumber: number, totalInContinent: number): boolean {
  return stageNumber === totalInContinent || stageNumber % 4 === 0;
}

export function getContinentTotalStages(continentId: ContinentId): number {
  return CONTINENTS.find((c) => c.id === continentId)?.unitCount ?? 15;
}

export function getNextStageId(currentStageId: string): string | null {
  const idx = BUILTIN_UNIT_SUMMARIES.findIndex((u) => u.id === currentStageId);
  if (idx < 0 || idx + 1 >= BUILTIN_UNIT_SUMMARIES.length) return null;
  return BUILTIN_UNIT_SUMMARIES[idx + 1].id;
}

export function getPrevStageId(currentStageId: string): string | null {
  const idx = BUILTIN_UNIT_SUMMARIES.findIndex((u) => u.id === currentStageId);
  if (idx <= 0) return null;
  return BUILTIN_UNIT_SUMMARIES[idx - 1].id;
}

export function generateTownMap(): MapDef {
  const width = 1860;
  const height = 780;
  const groundY = 635;

  const platforms: Platform[] = [
    { id: 'ground', x: 0, y: groundY, w: width, h: height - groundY, oneWay: false, style: 'ground' },
    { id: 't-l1', x: 180, y: 505, w: 310, h: 24, oneWay: true, style: 'bridge' },
    { id: 't-c1', x: 740, y: 490, w: 380, h: 24, oneWay: true, style: 'float' },
    { id: 't-r1', x: 1320, y: 505, w: 320, h: 24, oneWay: true, style: 'bridge' },
    { id: 't-top', x: 810, y: 365, w: 240, h: 22, oneWay: true, style: 'ledge' },
  ];

  const ladders: Ladder[] = [
    { id: 'lad-1', x: 335, yTop: 505, yBottom: groundY, kind: 'ladder' },
    { id: 'lad-2', x: 930, yTop: 365, yBottom: 490, kind: 'rope' },
    { id: 'lad-3', x: 1475, yTop: 505, yBottom: groundY, kind: 'ladder' },
  ];

  const npcs: NpcEntity[] = [
    {
      id: 'npc-shop',
      name: '工坊主 · 阿栗',
      title: '装备与药水商店',
      x: 410,
      y: groundY,
      role: 'shop',
      cloakColor: '#B45309',
      hairColor: '#5C3A21',
      accentColor: '#FBBF24',
      greeting: '欢迎来到星语补给铺！趁手武器与红蓝药水都备齐了。',
    },
    {
      id: 'npc-mentor',
      name: '导师 · 苍兰',
      title: '职业转职与灵伴殿堂',
      x: 930,
      y: 490,
      role: 'mentor',
      cloakColor: '#2563EB',
      hairColor: '#1E293B',
      accentColor: '#7DD3FC',
      greeting: '到达 5 级与 12 级便可转职觉醒，也能随时切换职业与灵伴！',
    },
    {
      id: 'npc-codex',
      name: '司书 · 银羽',
      title: '六级词典与错题温习',
      x: 1310,
      y: groundY,
      role: 'codex',
      cloakColor: '#7C3AED',
      hairColor: '#E2E8F0',
      accentColor: '#F9A8D4',
      greeting: '2562 个六级核心词都在这里，随时翻阅复习、巩固手感。',
    },
  ];

  const portals: Portal[] = [
    {
      id: 'p-world-right',
      x: 1680,
      y: groundY,
      label: '冒险传送门',
      sublabel: '前往七大大陆选关',
      target: 'world-map',
      color: '#38BDF8',
    },
    {
      id: 'p-world-top',
      x: 930,
      y: 365,
      label: '星轨航门',
      sublabel: '自由切换浮岛关卡',
      target: 'world-map',
      color: '#A78BFA',
    },
  ];

  const props: PropDecor[] = [
    { x: 140, y: groundY, kind: 'tree', scale: 1.25 },
    { x: 280, y: groundY, kind: 'house', scale: 1.0, color: '#C2410C' },
    { x: 600, y: groundY, kind: 'lamp', scale: 1.0 },
    { x: 680, y: groundY, kind: 'banner', scale: 1.0, color: '#3B82F6' },
    { x: 820, y: groundY, kind: 'flower', scale: 1.0 },
    { x: 1050, y: groundY, kind: 'barrel', scale: 1.0 },
    { x: 1180, y: groundY, kind: 'house', scale: 0.95, color: '#2563EB' },
    { x: 1420, y: groundY, kind: 'books', scale: 1.1 },
    { x: 1580, y: groundY, kind: 'lamp', scale: 1.0 },
    { x: 1790, y: groundY, kind: 'tree', scale: 1.15 },
    { x: 520, y: groundY, kind: 'sign', scale: 1.0 },
    { x: 260, y: 505, kind: 'flower', scale: 0.9 },
    { x: 1400, y: 505, kind: 'crystal', scale: 0.9 },
  ];

  return {
    id: 'town',
    biomeId: 'town',
    name: '星语村',
    stageNumber: 0,
    width,
    height,
    groundY,
    isTown: true,
    isBossStage: false,
    spawnX: 660,
    spawnY: groundY,
    platforms,
    ladders,
    portals,
    npcs,
    props,
    monsterSpawns: [],
    killGoal: 0,
  };
}

export function generateStageMap(summary: UnitSummary): MapDef {
  const totalInContinent = getContinentTotalStages(summary.continentId);
  const isBoss = isBossStageNumber(summary.stageNumber, totalInContinent);
  const width = isBoss ? 1960 : 2560;
  const height = 820;
  const groundY = 670;
  const seed = summary.continentId.charCodeAt(1) * 131 + summary.stageNumber * 37;
  const jitter = (n: number) => ((seed * (n + 3) * 17) % 60) - 30;

  const platforms: Platform[] = [
    { id: 'ground', x: 0, y: groundY, w: width, h: height - groundY, oneWay: false, style: 'ground' },
  ];
  const ladders: Ladder[] = [];
  const monsterSpawns: Array<{ x: number; y: number; platformIndex: number }> = [];

  if (isBoss) {
    // Classic MapleStory boss arena: symmetric two-tier ledges for dodging + RuneOrb hitting
    platforms.push(
      { id: 'b-l1', x: 280, y: 530, w: 320, h: 24, oneWay: true, style: 'float' },
      { id: 'b-c1', x: 760, y: 495, w: 440, h: 24, oneWay: true, style: 'bridge' },
      { id: 'b-r1', x: 1360, y: 530, w: 320, h: 24, oneWay: true, style: 'float' },
      { id: 'b-l2', x: 520, y: 375, w: 260, h: 22, oneWay: true, style: 'ledge' },
      { id: 'b-r2', x: 1180, y: 375, w: 260, h: 22, oneWay: true, style: 'ledge' },
    );
    ladders.push(
      { id: 'bl-1', x: 430, yTop: 530, yBottom: groundY, kind: 'rope' },
      { id: 'bl-2', x: 1520, yTop: 530, yBottom: groundY, kind: 'rope' },
      { id: 'bl-3', x: 640, yTop: 375, yBottom: 530, kind: 'ladder' },
      { id: 'bl-4', x: 1320, yTop: 375, yBottom: 530, kind: 'ladder' },
    );
    monsterSpawns.push(
      { x: 1260, y: groundY, platformIndex: 0 },
      { x: 440, y: 530, platformIndex: 1 },
      { x: 980, y: 495, platformIndex: 2 },
      { x: 1520, y: 530, platformIndex: 3 },
    );
  } else {
    // Classic multi-tiered MapleStory hunting ground
    platforms.push(
      { id: 'p-1', x: 260, y: 540 + jitter(1) * 0.4, w: 360, h: 24, oneWay: true, style: 'float' },
      { id: 'p-2', x: 740, y: 500 + jitter(2) * 0.4, w: 420, h: 24, oneWay: true, style: 'bridge' },
      { id: 'p-3', x: 1290, y: 540 + jitter(3) * 0.4, w: 390, h: 24, oneWay: true, style: 'float' },
      { id: 'p-4', x: 1800, y: 500 + jitter(4) * 0.4, w: 440, h: 24, oneWay: true, style: 'bridge' },
      { id: 'p-5', x: 520, y: 385, w: 320, h: 22, oneWay: true, style: 'ledge' },
      { id: 'p-6', x: 1120, y: 360, w: 340, h: 22, oneWay: true, style: 'ledge' },
      { id: 'p-7', x: 1690, y: 375, w: 300, h: 22, oneWay: true, style: 'ledge' },
    );
    ladders.push(
      { id: 'l-1', x: 430, yTop: platforms[1].y, yBottom: groundY, kind: 'rope' },
      { id: 'l-2', x: 940, yTop: platforms[2].y, yBottom: groundY, kind: 'ladder' },
      { id: 'l-3', x: 1480, yTop: platforms[3].y, yBottom: groundY, kind: 'rope' },
      { id: 'l-4', x: 2010, yTop: platforms[4].y, yBottom: groundY, kind: 'ladder' },
      { id: 'l-5', x: 675, yTop: platforms[5].y, yBottom: platforms[1].y, kind: 'rope' },
      { id: 'l-6', x: 1290, yTop: platforms[6].y, yBottom: platforms[2].y, kind: 'ladder' },
    );
    // Ground + multi-tier monster spawn anchors
    monsterSpawns.push(
      { x: 560, y: groundY, platformIndex: 0 },
      { x: 880, y: groundY, platformIndex: 0 },
      { x: 1220, y: groundY, platformIndex: 0 },
      { x: 1600, y: groundY, platformIndex: 0 },
      { x: 1960, y: groundY, platformIndex: 0 },
      { x: 440, y: platforms[1].y, platformIndex: 1 },
      { x: 950, y: platforms[2].y, platformIndex: 2 },
      { x: 1480, y: platforms[3].y, platformIndex: 3 },
      { x: 2020, y: platforms[4].y, platformIndex: 4 },
      { x: 680, y: platforms[5].y, platformIndex: 5 },
      { x: 1290, y: platforms[6].y, platformIndex: 6 },
      { x: 1840, y: platforms[7].y, platformIndex: 7 },
    );
  }

  const nextId = getNextStageId(summary.id);
  const portals: Portal[] = [
    {
      id: 'p-return',
      x: 105,
      y: groundY,
      label: '返回星语村',
      sublabel: '休整·商店·转职',
      target: 'town',
      color: '#34D399',
    },
    {
      id: 'p-next',
      x: width - 115,
      y: groundY,
      label: nextId ? '下一关' : '大陆选关',
      sublabel: nextId ? '通关后可继续前进' : '探索其他大陆',
      target: nextId ? 'next-stage' : 'world-map',
      stageId: nextId ?? undefined,
      color: isBoss ? '#FACC15' : '#60A5FA',
    },
  ];

  const propKinds: Array<PropDecor['kind']> =
    summary.continentId === 'c5'
      ? ['books', 'lamp', 'arch', 'banner', 'crystal']
      : summary.continentId === 'c3'
        ? ['crystal', 'barrel', 'lamp', 'arch']
        : summary.continentId === 'c4'
          ? ['tree', 'barrel', 'bush', 'sign', 'flower']
          : ['tree', 'bush', 'flower', 'lamp', 'crystal', 'banner'];

  const props: PropDecor[] = [];
  for (let x = 220; x < width - 200; x += 260) {
    const k = propKinds[Math.abs(Math.floor((x + seed) / 97)) % propKinds.length];
    props.push({
      x: x + ((x * 13 + seed) % 70) - 35,
      y: groundY,
      kind: k,
      scale: 0.9 + ((x + seed) % 3) * 0.14,
      color: BIOMES[summary.continentId].groundAccent,
    });
  }

  const bouncePads: BouncePad[] = isBoss
    ? [
        { id: 'bp-b1', x: 200, y: groundY, w: 68, power: 820, bounceAnim: 0 },
        { id: 'bp-b2', x: width - 200, y: groundY, w: 68, power: 820, bounceAnim: 0 },
      ]
    : [
        { id: 'bp-1', x: 640, y: groundY, w: 68, power: 840, bounceAnim: 0 },
        { id: 'bp-2', x: 1730, y: groundY, w: 68, power: 860, bounceAnim: 0 },
      ];

  const windZones: WindZone[] = isBoss
    ? []
    : [{ id: 'wz-1', x: 1080, y: 310, w: 110, h: groundY - 310, lift: 520 }];

  if (!isBoss && platforms[6]) {
    platforms[6].baseX = platforms[6].x;
    platforms[6].moveAxis = 'x';
    platforms[6].moveRange = 110;
    platforms[6].moveSpeed = 1.1;
    platforms[6].movePhase = 0;
  }

  const continent = CONTINENTS.find((c) => c.id === summary.continentId);
  return {
    id: summary.id,
    biomeId: summary.continentId,
    name: `${continent?.shortName ?? ''} · ${summary.label}`,
    stageNumber: summary.stageNumber,
    continentId: summary.continentId,
    width,
    height,
    groundY,
    isTown: false,
    isBossStage: isBoss,
    spawnX: 210,
    spawnY: groundY,
    platforms,
    ladders,
    bouncePads,
    windZones,
    portals,
    npcs: [],
    props,
    monsterSpawns,
    killGoal: isBoss ? 1 : Math.min(18, Math.max(10, Math.round(summary.wordCount * 0.65))),
  };
}

export function generateBonusRoomMap(parentStageId: string, stageNumber: number, continentId?: ContinentId): MapDef {
  const width = 1640;
  const height = 780;
  const groundY = 635;

  const platforms: Platform[] = [
    { id: 'ground', x: 0, y: groundY, w: width, h: height - groundY, oneWay: false, style: 'ground' },
    { id: 'br-l', x: 180, y: 500, w: 320, h: 24, oneWay: true, style: 'float' },
    { id: 'br-c', x: 640, y: 450, w: 360, h: 24, oneWay: true, style: 'bridge' },
    { id: 'br-r', x: 1140, y: 500, w: 320, h: 24, oneWay: true, style: 'float' },
    { id: 'br-top', x: 690, y: 315, w: 260, h: 22, oneWay: true, style: 'ledge' },
  ];

  const ladders: Ladder[] = [
    { id: 'br-lad-1', x: 340, yTop: 500, yBottom: groundY, kind: 'rope' },
    { id: 'br-lad-2', x: 820, yTop: 450, yBottom: groundY, kind: 'ladder' },
    { id: 'br-lad-3', x: 1300, yTop: 500, yBottom: groundY, kind: 'rope' },
    { id: 'br-lad-4', x: 820, yTop: 315, yBottom: 450, kind: 'rope' },
  ];

  const portals: Portal[] = [
    {
      id: 'p-bonus-exit',
      x: 115,
      y: groundY,
      label: '返回原关卡',
      sublabel: '带走全部宝藏',
      target: 'bonus-exit',
      stageId: parentStageId,
      color: '#FDE047',
    },
  ];

  const props: PropDecor[] = [
    { x: 240, y: groundY, kind: 'crystal', scale: 1.25, color: '#FDE047' },
    { x: 520, y: groundY, kind: 'lamp', scale: 1.1 },
    { x: 820, y: groundY, kind: 'arch', scale: 1.2, color: '#FCD34D' },
    { x: 1120, y: groundY, kind: 'lamp', scale: 1.1 },
    { x: 1410, y: groundY, kind: 'crystal', scale: 1.25, color: '#F472B6' },
    { x: 820, y: 450, kind: 'crystal', scale: 0.9, color: '#A78BFA' },
  ];

  const monsterSpawns = [
    { x: 420, y: groundY, platformIndex: 0 },
    { x: 740, y: groundY, platformIndex: 0 },
    { x: 1020, y: groundY, platformIndex: 0 },
    { x: 1320, y: groundY, platformIndex: 0 },
    { x: 340, y: 500, platformIndex: 1 },
    { x: 820, y: 450, platformIndex: 2 },
    { x: 1300, y: 500, platformIndex: 3 },
    { x: 820, y: 315, platformIndex: 4 },
  ];

  return {
    id: `bonus-${parentStageId}`,
    biomeId: 'bonus',
    name: '星穹秘境 · 隐藏奖励房',
    stageNumber,
    continentId,
    width,
    height,
    groundY,
    isTown: false,
    isBossStage: false,
    isBonusRoom: true,
    spawnX: 205,
    spawnY: groundY,
    platforms,
    ladders,
    portals,
    npcs: [],
    props,
    monsterSpawns,
    killGoal: 8,
  };
}

export function generateJumpQuestMap(): MapDef {
  const width = 1860;
  const height = 1060;
  const groundY = 920;

  const platforms: Platform[] = [
    { id: 'ground', x: 0, y: groundY, w: width, h: height - groundY, oneWay: false, style: 'ground' },
    { id: 'jq-1', x: 260, y: 790, w: 200, h: 22, oneWay: true, style: 'float' },
    { id: 'jq-2', x: 560, y: 700, w: 180, h: 22, oneWay: true, style: 'float', baseX: 560, moveAxis: 'x', moveRange: 85, moveSpeed: 1.4, movePhase: 0 },
    { id: 'jq-3', x: 890, y: 610, w: 210, h: 22, oneWay: true, style: 'bridge' },
    { id: 'jq-4', x: 1210, y: 515, w: 180, h: 22, oneWay: true, style: 'float', baseY: 515, moveAxis: 'y', moveRange: 55, moveSpeed: 1.6, movePhase: 1 },
    { id: 'jq-5', x: 860, y: 400, w: 190, h: 22, oneWay: true, style: 'ledge', baseX: 860, moveAxis: 'x', moveRange: 100, moveSpeed: 1.7, movePhase: 2 },
    { id: 'jq-6', x: 510, y: 315, w: 190, h: 22, oneWay: true, style: 'float' },
    { id: 'jq-top', x: 780, y: 205, w: 300, h: 24, oneWay: true, style: 'bridge' },
  ];

  const bouncePads: BouncePad[] = [
    { id: 'jq-bp1', x: 180, y: groundY, w: 72, power: 820, bounceAnim: 0 },
    { id: 'jq-bp2', x: 995, y: 610, w: 72, power: 780, bounceAnim: 0 },
    { id: 'jq-bp3', x: 605, y: 315, w: 72, power: 760, bounceAnim: 0 },
  ];

  const windZones: WindZone[] = [
    { id: 'jq-wz1', x: 1440, y: 290, w: 130, h: 630, lift: 560 },
  ];

  const portals: Portal[] = [
    { id: 'jq-exit', x: 90, y: groundY, label: '返回星语村', sublabel: '放弃本轮挑战', target: 'town', color: '#94A3B8' },
    { id: 'jq-win', x: 930, y: 205, label: '🏆 登顶宝箱门', sublabel: '按 F 领取跳跳乐大奖', target: 'jump-finish', color: '#2DD4BF' },
  ];

  return {
    id: 'jump-quest',
    biomeId: 'jump',
    name: '云端跳跳乐秘境',
    stageNumber: 1,
    width,
    height,
    groundY,
    isTown: false,
    isBossStage: false,
    isJumpQuest: true,
    spawnX: 160,
    spawnY: groundY,
    platforms,
    ladders: [
      { id: 'jq-lad-1', x: 360, yTop: 790, yBottom: groundY, kind: 'rope' },
    ],
    bouncePads,
    windZones,
    portals,
    npcs: [],
    props: [
      { x: 460, y: groundY, kind: 'crystal', scale: 1.2, color: '#5EEAD4' },
      { x: 1200, y: groundY, kind: 'crystal', scale: 1.2, color: '#FDE047' },
      { x: 930, y: 205, kind: 'arch', scale: 1.1, color: '#5EEAD4' },
    ],
    monsterSpawns: [],
    killGoal: 1,
  };
}

export function generateTowerFloorMap(floor: number): MapDef {
  const isBossFloor = floor % 5 === 0;
  const width = 1880;
  const height = 800;
  const groundY = 655;

  const platforms: Platform[] = [
    { id: 'ground', x: 0, y: groundY, w: width, h: height - groundY, oneWay: false, style: 'ground' },
    { id: 'tw-l1', x: 260, y: 520, w: 300, h: 24, oneWay: true, style: 'float' },
    { id: 'tw-c1', x: 760, y: 470, w: 360, h: 24, oneWay: true, style: 'bridge', baseX: 760, moveAxis: 'x', moveRange: 90, moveSpeed: 1.15, movePhase: floor },
    { id: 'tw-r1', x: 1320, y: 520, w: 300, h: 24, oneWay: true, style: 'float' },
    { id: 'tw-top', x: 810, y: 340, w: 260, h: 22, oneWay: true, style: 'ledge' },
  ];

  const bouncePads: BouncePad[] = [
    { id: 'tw-bp1', x: 170, y: groundY, w: 68, power: 840, bounceAnim: 0 },
    { id: 'tw-bp2', x: width - 170, y: groundY, w: 68, power: 840, bounceAnim: 0 },
  ];

  return {
    id: `tower-f${floor}`,
    biomeId: 'tower',
    name: `无尽星象塔 · 第 ${floor} 层${isBossFloor ? ' (领主)' : ''}`,
    stageNumber: Math.max(2, floor + 2),
    width,
    height,
    groundY,
    isTown: false,
    isBossStage: isBossFloor,
    isTowerFloor: true,
    towerFloor: floor,
    spawnX: 240,
    spawnY: groundY,
    platforms,
    ladders: [
      { id: 'tw-lad1', x: 410, yTop: 520, yBottom: groundY, kind: 'rope' },
      { id: 'tw-lad2', x: 1470, yTop: 520, yBottom: groundY, kind: 'rope' },
    ],
    bouncePads,
    windZones: [],
    portals: [
      { id: 'tw-exit', x: 100, y: groundY, label: '返回星语村', sublabel: '结算并保存最高层', target: 'town', color: '#94A3B8' },
    ],
    npcs: [],
    props: [
      { x: 520, y: groundY, kind: 'crystal', scale: 1.15, color: '#A78BFA' },
      { x: 940, y: groundY, kind: 'arch', scale: 1.15, color: '#818CF8' },
      { x: 1360, y: groundY, kind: 'crystal', scale: 1.15, color: '#FDE047' },
    ],
    monsterSpawns: [
      { x: 600, y: groundY, platformIndex: 0 },
      { x: 980, y: groundY, platformIndex: 0 },
      { x: 1320, y: groundY, platformIndex: 0 },
      { x: 410, y: 520, platformIndex: 1 },
      { x: 940, y: 470, platformIndex: 2 },
      { x: 1470, y: 520, platformIndex: 3 },
      { x: 940, y: 340, platformIndex: 4 },
    ],
    killGoal: isBossFloor ? 1 : Math.min(16, 7 + Math.floor(floor * 0.7)),
  };
}
