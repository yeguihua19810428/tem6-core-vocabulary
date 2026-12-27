import type { CompanionPet, ContinentId, ContinentMeta, CurriculumUnit, UnitSummary } from '../types';

export const CONTINENTS: ContinentMeta[] = [
  {
    "id": "c1",
    "index": 1,
    "name": "星象研习院",
    "shortName": "星象院",
    "theme": "学术研究与论证",
    "subtitle": "观测推演、逻辑思辨与学院研习词汇",
    "accentColor": "#2F4E73",
    "softColor": "#EBF0F6",
    "badgeColor": "#3B6494",
    "mapX": 16,
    "mapY": 28,
    "requiredStars": 0,
    "islandType": "observatory",
    "unitCount": 22,
    "wordCount": 423
  },
  {
    "id": "c2",
    "index": 2,
    "name": "银币议事庭",
    "shortName": "议事庭",
    "theme": "社会法政与经济",
    "subtitle": "公共治理、法律制度与财政经济核心词",
    "accentColor": "#8C6223",
    "softColor": "#F7EFE1",
    "badgeColor": "#B9852E",
    "mapX": 38,
    "mapY": 18,
    "requiredStars": 0,
    "islandType": "senate",
    "unitCount": 25,
    "wordCount": 485
  },
  {
    "id": "c3",
    "index": 3,
    "name": "格物炼金塔",
    "shortName": "炼金塔",
    "theme": "科学工程与技术",
    "subtitle": "物理化学、机械电路与前沿科技高频词",
    "accentColor": "#325E66",
    "softColor": "#E9F2F3",
    "badgeColor": "#3F7984",
    "mapX": 62,
    "mapY": 22,
    "requiredStars": 0,
    "islandType": "alchemy",
    "unitCount": 16,
    "wordCount": 317
  },
  {
    "id": "c4",
    "index": 4,
    "name": "翠林航海港",
    "shortName": "航海港",
    "theme": "自然生态与地理",
    "subtitle": "气象地貌、生物群落与远洋航行词汇",
    "accentColor": "#245643",
    "softColor": "#E8F2EC",
    "badgeColor": "#2E7056",
    "mapX": 83,
    "mapY": 36,
    "requiredStars": 0,
    "islandType": "harbor",
    "unitCount": 14,
    "wordCount": 265
  },
  {
    "id": "c5",
    "index": 5,
    "name": "典籍博雅馆",
    "shortName": "博雅馆",
    "theme": "文学艺术与人文",
    "subtitle": "史诗修辞、戏剧音乐与历史传承词汇",
    "accentColor": "#6D3D4F",
    "softColor": "#F4EBF0",
    "badgeColor": "#8B4F65",
    "mapX": 70,
    "mapY": 66,
    "requiredStars": 0,
    "islandType": "library",
    "unitCount": 15,
    "wordCount": 290
  },
  {
    "id": "c6",
    "index": 6,
    "name": "镜湖心智坊",
    "shortName": "心智坊",
    "theme": "心理情感与人性",
    "subtitle": "认知感知、品格修养与人际互动词汇",
    "accentColor": "#4B4470",
    "softColor": "#EEECF5",
    "badgeColor": "#655B94",
    "mapX": 43,
    "mapY": 74,
    "requiredStars": 0,
    "islandType": "mirror",
    "unitCount": 21,
    "wordCount": 402
  },
  {
    "id": "c7",
    "index": 7,
    "name": "穹顶环球集",
    "shortName": "环球集",
    "theme": "现代生活与世事",
    "subtitle": "都市出行、饮食时尚、职场与全球视野",
    "accentColor": "#8C4335",
    "softColor": "#F8ECE9",
    "badgeColor": "#B35746",
    "mapX": 19,
    "mapY": 64,
    "requiredStars": 0,
    "islandType": "rotunda",
    "unitCount": 19,
    "wordCount": 380
  }
];

export const BUILTIN_UNIT_SUMMARIES: UnitSummary[] = [
  {
    "id": "c1-s1",
    "continentId": "c1",
    "stageNumber": 1,
    "label": "星象院 · 第 1 关",
    "title": "星图初绘",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "distort",
      "relative",
      "statistics",
      "apparent"
    ]
  },
  {
    "id": "c1-s2",
    "continentId": "c1",
    "stageNumber": 2,
    "label": "星象院 · 第 2 关",
    "title": "假设推演",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "trace",
      "massive",
      "marginal",
      "overall"
    ]
  },
  {
    "id": "c1-s3",
    "continentId": "c1",
    "stageNumber": 3,
    "label": "星象院 · 第 3 关",
    "title": "文献检索",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "transparent",
      "stabilise",
      "continual",
      "interaction"
    ]
  },
  {
    "id": "c1-s4",
    "continentId": "c1",
    "stageNumber": 4,
    "label": "星象院 · 第 4 关",
    "title": "论据核验",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "effect",
      "generally",
      "stability",
      "scope"
    ]
  },
  {
    "id": "c1-s5",
    "continentId": "c1",
    "stageNumber": 5,
    "label": "星象院 · 第 5 关",
    "title": "实证分析",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "centimetre",
      "feasible",
      "triangle",
      "assumption"
    ]
  },
  {
    "id": "c1-s6",
    "continentId": "c1",
    "stageNumber": 6,
    "label": "星象院 · 第 6 关",
    "title": "方法对照",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "presume",
      "cohesion",
      "speculative",
      "planetary"
    ]
  },
  {
    "id": "c1-s7",
    "continentId": "c1",
    "stageNumber": 7,
    "label": "星象院 · 第 7 关",
    "title": "概念界定",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "analysis",
      "parameter",
      "speculate",
      "mere"
    ]
  },
  {
    "id": "c1-s8",
    "continentId": "c1",
    "stageNumber": 8,
    "label": "星象院 · 第 8 关",
    "title": "学理争鸣",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "resemble",
      "absence",
      "extreme",
      "complex"
    ]
  },
  {
    "id": "c1-s9",
    "continentId": "c1",
    "stageNumber": 9,
    "label": "星象院 · 第 9 关",
    "title": "逻辑演绎",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "outset",
      "purpose",
      "conduct",
      "conclude"
    ]
  },
  {
    "id": "c1-s10",
    "continentId": "c1",
    "stageNumber": 10,
    "label": "星象院 · 第 10 关",
    "title": "样本观察",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "indeed",
      "condition",
      "impact",
      "principle"
    ]
  },
  {
    "id": "c1-s11",
    "continentId": "c1",
    "stageNumber": 11,
    "label": "星象院 · 第 11 关",
    "title": "定量评估",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "abstract",
      "determine",
      "solar",
      "pattern"
    ]
  },
  {
    "id": "c1-s12",
    "continentId": "c1",
    "stageNumber": 12,
    "label": "星象院 · 第 12 关",
    "title": "结论收束",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "magnitude",
      "collaborate",
      "astronaut",
      "dissertation"
    ]
  },
  {
    "id": "c1-s13",
    "continentId": "c1",
    "stageNumber": 13,
    "label": "星象院 · 第 13 关",
    "title": "讲坛陈词",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "consult",
      "faculty",
      "imperative",
      "confirm"
    ]
  },
  {
    "id": "c1-s14",
    "continentId": "c1",
    "stageNumber": 14,
    "label": "星象院 · 第 14 关",
    "title": "典范重构",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "inconsistency",
      "mastery",
      "disjointed",
      "feasibility"
    ]
  },
  {
    "id": "c1-s15",
    "continentId": "c1",
    "stageNumber": 15,
    "label": "星象院 · 第 15 关",
    "title": "思辨进阶",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "considerable",
      "efficiency",
      "define",
      "logic"
    ]
  },
  {
    "id": "c1-s16",
    "continentId": "c1",
    "stageNumber": 16,
    "label": "星象院 · 第 16 关",
    "title": "学术述评",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "outline",
      "probable",
      "imply",
      "aspect"
    ]
  },
  {
    "id": "c1-s17",
    "continentId": "c1",
    "stageNumber": 17,
    "label": "星象院 · 第 17 关",
    "title": "专题研讨",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "contain",
      "maximum",
      "proportion",
      "primarily"
    ]
  },
  {
    "id": "c1-s18",
    "continentId": "c1",
    "stageNumber": 18,
    "label": "星象院 · 第 18 关",
    "title": "论文答辩",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "degree",
      "volume",
      "reality",
      "pure"
    ]
  },
  {
    "id": "c1-s19",
    "continentId": "c1",
    "stageNumber": 19,
    "label": "星象院 · 第 19 关",
    "title": "知识脉络",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "cite",
      "frequency",
      "numerous",
      "attribute"
    ]
  },
  {
    "id": "c1-s20",
    "continentId": "c1",
    "stageNumber": 20,
    "label": "星象院 · 第 20 关",
    "title": "原理追问",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "assume",
      "deduct",
      "limitation",
      "standpoint"
    ]
  },
  {
    "id": "c1-s21",
    "continentId": "c1",
    "stageNumber": 21,
    "label": "星象院 · 第 21 关",
    "title": "严密论证",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "reduce",
      "multiple",
      "precede",
      "crucial"
    ]
  },
  {
    "id": "c1-s22",
    "continentId": "c1",
    "stageNumber": 22,
    "label": "星象院 · 第 22 关",
    "title": "跨科综合",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "consensus",
      "theoretical",
      "suppose",
      "refer"
    ]
  },
  {
    "id": "c2-s1",
    "continentId": "c2",
    "stageNumber": 1,
    "label": "议事庭 · 第 1 关",
    "title": "议事启程",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "partner",
      "rating",
      "welfare",
      "credit"
    ]
  },
  {
    "id": "c2-s2",
    "continentId": "c2",
    "stageNumber": 2,
    "label": "议事庭 · 第 2 关",
    "title": "宪章法则",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "oppress",
      "broker",
      "deter",
      "atrocity"
    ]
  },
  {
    "id": "c2-s3",
    "continentId": "c2",
    "stageNumber": 3,
    "label": "议事庭 · 第 3 关",
    "title": "财政预算",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "squad",
      "amend",
      "default",
      "override"
    ]
  },
  {
    "id": "c2-s4",
    "continentId": "c2",
    "stageNumber": 4,
    "label": "议事庭 · 第 4 关",
    "title": "公共权益",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "authority",
      "authorise",
      "agent",
      "conservative"
    ]
  },
  {
    "id": "c2-s5",
    "continentId": "c2",
    "stageNumber": 5,
    "label": "议事庭 · 第 5 关",
    "title": "政策制定",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "syndicate",
      "ratify",
      "convict",
      "force"
    ]
  },
  {
    "id": "c2-s6",
    "continentId": "c2",
    "stageNumber": 6,
    "label": "议事庭 · 第 6 关",
    "title": "司法裁决",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "overt",
      "mediate",
      "buck",
      "defer"
    ]
  },
  {
    "id": "c2-s7",
    "continentId": "c2",
    "stageNumber": 7,
    "label": "议事庭 · 第 7 关",
    "title": "契约信用",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "breach",
      "incorporate",
      "judiciary",
      "inclusive"
    ]
  },
  {
    "id": "c2-s8",
    "continentId": "c2",
    "stageNumber": 8,
    "label": "议事庭 · 第 8 关",
    "title": "税赋审计",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "subsistence",
      "interim",
      "mandate",
      "negligent"
    ]
  },
  {
    "id": "c2-s9",
    "continentId": "c2",
    "stageNumber": 9,
    "label": "议事庭 · 第 9 关",
    "title": "市场调节",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "compromise",
      "agency",
      "occupancy",
      "enforce"
    ]
  },
  {
    "id": "c2-s10",
    "continentId": "c2",
    "stageNumber": 10,
    "label": "议事庭 · 第 10 关",
    "title": "议会辩论",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "incentive",
      "guard",
      "compel",
      "applicant"
    ]
  },
  {
    "id": "c2-s11",
    "continentId": "c2",
    "stageNumber": 11,
    "label": "议事庭 · 第 11 关",
    "title": "政令施行",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "warranty",
      "outlaw",
      "customs",
      "contingent"
    ]
  },
  {
    "id": "c2-s12",
    "continentId": "c2",
    "stageNumber": 12,
    "label": "议事庭 · 第 12 关",
    "title": "资本流转",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "accuse",
      "deficit",
      "liberty",
      "command"
    ]
  },
  {
    "id": "c2-s13",
    "continentId": "c2",
    "stageNumber": 13,
    "label": "议事庭 · 第 13 关",
    "title": "条约谈判",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "potent",
      "curtail",
      "criminal",
      "warehouse"
    ]
  },
  {
    "id": "c2-s14",
    "continentId": "c2",
    "stageNumber": 14,
    "label": "议事庭 · 第 14 关",
    "title": "监管合规",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "reshuffle",
      "subsidy",
      "sergeant",
      "massacre"
    ]
  },
  {
    "id": "c2-s15",
    "continentId": "c2",
    "stageNumber": 15,
    "label": "议事庭 · 第 15 关",
    "title": "民生福祉",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "deport",
      "escort",
      "seniority",
      "dispense"
    ]
  },
  {
    "id": "c2-s16",
    "continentId": "c2",
    "stageNumber": 16,
    "label": "议事庭 · 第 16 关",
    "title": "机构改革",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "harassment",
      "secrecy",
      "detention",
      "unilateral"
    ]
  },
  {
    "id": "c2-s17",
    "continentId": "c2",
    "stageNumber": 17,
    "label": "议事庭 · 第 17 关",
    "title": "诉讼举证",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "portfolio",
      "appease",
      "avert",
      "persecute"
    ]
  },
  {
    "id": "c2-s18",
    "continentId": "c2",
    "stageNumber": 18,
    "label": "议事庭 · 第 18 关",
    "title": "商业博弈",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "comply",
      "solidarity",
      "illicit",
      "plead"
    ]
  },
  {
    "id": "c2-s19",
    "continentId": "c2",
    "stageNumber": 19,
    "label": "议事庭 · 第 19 关",
    "title": "权责界限",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "insure",
      "permission",
      "purchase",
      "finance"
    ]
  },
  {
    "id": "c2-s20",
    "continentId": "c2",
    "stageNumber": 20,
    "label": "议事庭 · 第 20 关",
    "title": "外交斡旋",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "hijack",
      "corporate",
      "consultant",
      "award"
    ]
  },
  {
    "id": "c2-s21",
    "continentId": "c2",
    "stageNumber": 21,
    "label": "议事庭 · 第 21 关",
    "title": "治理秩序",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "smuggle",
      "evade",
      "partisan",
      "strangle"
    ]
  },
  {
    "id": "c2-s22",
    "continentId": "c2",
    "stageNumber": 22,
    "label": "议事庭 · 第 22 关",
    "title": "风险评估",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "counter",
      "subordinate",
      "flank",
      "manoeuvre"
    ]
  },
  {
    "id": "c2-s23",
    "continentId": "c2",
    "stageNumber": 23,
    "label": "议事庭 · 第 23 关",
    "title": "社会共识",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "successor",
      "contend",
      "costly",
      "consumer"
    ]
  },
  {
    "id": "c2-s24",
    "continentId": "c2",
    "stageNumber": 24,
    "label": "议事庭 · 第 24 关",
    "title": "贸易协定",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "tactic",
      "forfeit",
      "diplomatic",
      "workforce"
    ]
  },
  {
    "id": "c2-s25",
    "continentId": "c2",
    "stageNumber": 25,
    "label": "议事庭 · 第 25 关",
    "title": "经济周期",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "merchant",
      "licence",
      "supreme",
      "patent"
    ]
  },
  {
    "id": "c3-s1",
    "continentId": "c3",
    "stageNumber": 1,
    "label": "炼金塔 · 第 1 关",
    "title": "炉火初燃",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "equip",
      "transform",
      "abnormal",
      "compress"
    ]
  },
  {
    "id": "c3-s2",
    "continentId": "c3",
    "stageNumber": 2,
    "label": "炼金塔 · 第 2 关",
    "title": "元素提纯",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "weaken",
      "organic",
      "device",
      "refinery"
    ]
  },
  {
    "id": "c3-s3",
    "continentId": "c3",
    "stageNumber": 3,
    "label": "炼金塔 · 第 3 关",
    "title": "装置装配",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "propel",
      "uranium",
      "contagious",
      "infant"
    ]
  },
  {
    "id": "c3-s4",
    "continentId": "c3",
    "stageNumber": 4,
    "label": "炼金塔 · 第 4 关",
    "title": "电路传导",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "socket",
      "urine",
      "transistor",
      "switch"
    ]
  },
  {
    "id": "c3-s5",
    "continentId": "c3",
    "stageNumber": 5,
    "label": "炼金塔 · 第 5 关",
    "title": "实验测量",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "functional",
      "compute",
      "carbon",
      "industrial"
    ]
  },
  {
    "id": "c3-s6",
    "continentId": "c3",
    "stageNumber": 6,
    "label": "炼金塔 · 第 6 关",
    "title": "结构力学",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "click",
      "textile",
      "disease",
      "access"
    ]
  },
  {
    "id": "c3-s7",
    "continentId": "c3",
    "stageNumber": 7,
    "label": "炼金塔 · 第 7 关",
    "title": "算法演算",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "fusion",
      "rehabilitate",
      "massage",
      "fuel"
    ]
  },
  {
    "id": "c3-s8",
    "continentId": "c3",
    "stageNumber": 8,
    "label": "炼金塔 · 第 8 关",
    "title": "数据编码",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "decode",
      "element",
      "ignite",
      "immunise"
    ]
  },
  {
    "id": "c3-s9",
    "continentId": "c3",
    "stageNumber": 9,
    "label": "炼金塔 · 第 9 关",
    "title": "能源转换",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "launch",
      "inhibit",
      "console",
      "broadband"
    ]
  },
  {
    "id": "c3-s10",
    "continentId": "c3",
    "stageNumber": 10,
    "label": "炼金塔 · 第 10 关",
    "title": "材料精炼",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "helmet",
      "plumbing",
      "detergent",
      "password"
    ]
  },
  {
    "id": "c3-s11",
    "continentId": "c3",
    "stageNumber": 11,
    "label": "炼金塔 · 第 11 关",
    "title": "化学反应",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "headache",
      "connect",
      "hoist",
      "link"
    ]
  },
  {
    "id": "c3-s12",
    "continentId": "c3",
    "stageNumber": 12,
    "label": "炼金塔 · 第 12 关",
    "title": "精密仪器",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "upload",
      "buckle",
      "intake",
      "emit"
    ]
  },
  {
    "id": "c3-s13",
    "continentId": "c3",
    "stageNumber": 13,
    "label": "炼金塔 · 第 13 关",
    "title": "通信网络",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "tissue",
      "evaporate",
      "brake",
      "electronic"
    ]
  },
  {
    "id": "c3-s14",
    "continentId": "c3",
    "stageNumber": 14,
    "label": "炼金塔 · 第 14 关",
    "title": "原型测试",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "signal",
      "solid",
      "protein",
      "stereo"
    ]
  },
  {
    "id": "c3-s15",
    "continentId": "c3",
    "stageNumber": 15,
    "label": "炼金塔 · 第 15 关",
    "title": "系统优化",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "manual",
      "generate",
      "epidemic",
      "ward"
    ]
  },
  {
    "id": "c3-s16",
    "continentId": "c3",
    "stageNumber": 16,
    "label": "炼金塔 · 第 16 关",
    "title": "航天探索",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "vitamin",
      "update",
      "immune",
      "shaft"
    ]
  },
  {
    "id": "c4-s1",
    "continentId": "c4",
    "stageNumber": 1,
    "label": "航海港 · 第 1 关",
    "title": "港湾启锚",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "disastrous",
      "wing",
      "valley",
      "cabin"
    ]
  },
  {
    "id": "c4-s2",
    "continentId": "c4",
    "stageNumber": 2,
    "label": "航海港 · 第 2 关",
    "title": "潮汐气象",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "depart",
      "breed",
      "ozone",
      "destructive"
    ]
  },
  {
    "id": "c4-s3",
    "continentId": "c4",
    "stageNumber": 3,
    "label": "航海港 · 第 3 关",
    "title": "森林群落",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "trolley",
      "melon",
      "crate",
      "tranquil"
    ]
  },
  {
    "id": "c4-s4",
    "continentId": "c4",
    "stageNumber": 4,
    "label": "航海港 · 第 4 关",
    "title": "山川地貌",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "afloat",
      "petroleum",
      "eagle",
      "track"
    ]
  },
  {
    "id": "c4-s5",
    "continentId": "c4",
    "stageNumber": 5,
    "label": "航海港 · 第 5 关",
    "title": "海洋航线",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "dinosaur",
      "tread",
      "envelop",
      "boundary"
    ]
  },
  {
    "id": "c4-s6",
    "continentId": "c4",
    "stageNumber": 6,
    "label": "航海港 · 第 6 关",
    "title": "湿地生态",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "timber",
      "coast",
      "bite",
      "feed"
    ]
  },
  {
    "id": "c4-s7",
    "continentId": "c4",
    "stageNumber": 7,
    "label": "航海港 · 第 7 关",
    "title": "物种演化",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "coexist",
      "snail",
      "odour",
      "tropical"
    ]
  },
  {
    "id": "c4-s8",
    "continentId": "c4",
    "stageNumber": 8,
    "label": "航海港 · 第 8 关",
    "title": "季风气候",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "ecology",
      "mild",
      "vicinity",
      "district"
    ]
  },
  {
    "id": "c4-s9",
    "continentId": "c4",
    "stageNumber": 9,
    "label": "航海港 · 第 9 关",
    "title": "土壤矿藏",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "aerial",
      "turkey",
      "drought",
      "adjacent"
    ]
  },
  {
    "id": "c4-s10",
    "continentId": "c4",
    "stageNumber": 10,
    "label": "航海港 · 第 10 关",
    "title": "资源保护",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "flock",
      "stem",
      "transit",
      "graze"
    ]
  },
  {
    "id": "c4-s11",
    "continentId": "c4",
    "stageNumber": 11,
    "label": "航海港 · 第 11 关",
    "title": "灾变预警",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "root",
      "flap",
      "evolve",
      "glow"
    ]
  },
  {
    "id": "c4-s12",
    "continentId": "c4",
    "stageNumber": 12,
    "label": "航海港 · 第 12 关",
    "title": "荒原跋涉",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "stray",
      "ivory",
      "haven",
      "bait"
    ]
  },
  {
    "id": "c4-s13",
    "continentId": "c4",
    "stageNumber": 13,
    "label": "航海港 · 第 13 关",
    "title": "农业牧场",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "deplete",
      "inland",
      "contaminate",
      "roar"
    ]
  },
  {
    "id": "c4-s14",
    "continentId": "c4",
    "stageNumber": 14,
    "label": "航海港 · 第 14 关",
    "title": "海岸线图",
    "wordCount": 18,
    "source": "builtin",
    "previewWords": [
      "native",
      "lawn",
      "horizon",
      "sediment"
    ]
  },
  {
    "id": "c5-s1",
    "continentId": "c5",
    "stageNumber": 1,
    "label": "博雅馆 · 第 1 关",
    "title": "卷帙初开",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "fate",
      "literacy",
      "express",
      "accent"
    ]
  },
  {
    "id": "c5-s2",
    "continentId": "c5",
    "stageNumber": 2,
    "label": "博雅馆 · 第 2 关",
    "title": "修辞韵律",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "myth",
      "spectacle",
      "restore",
      "imitate"
    ]
  },
  {
    "id": "c5-s3",
    "continentId": "c5",
    "stageNumber": 3,
    "label": "博雅馆 · 第 3 关",
    "title": "史诗叙事",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "glossary",
      "almighty",
      "witch",
      "dynasty"
    ]
  },
  {
    "id": "c5-s4",
    "continentId": "c5",
    "stageNumber": 4,
    "label": "博雅馆 · 第 4 关",
    "title": "古典遗存",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "gallery",
      "profound",
      "texture",
      "exaggerate"
    ]
  },
  {
    "id": "c5-s5",
    "continentId": "c5",
    "stageNumber": 5,
    "label": "博雅馆 · 第 5 关",
    "title": "剧场排演",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "venerable",
      "stammer",
      "satire",
      "renown"
    ]
  },
  {
    "id": "c5-s6",
    "continentId": "c5",
    "stageNumber": 6,
    "label": "博雅馆 · 第 6 关",
    "title": "美学品评",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "philosophy",
      "plural",
      "comedy",
      "absurd"
    ]
  },
  {
    "id": "c5-s7",
    "continentId": "c5",
    "stageNumber": 7,
    "label": "博雅馆 · 第 7 关",
    "title": "绘画雕塑",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "eternal",
      "monastery",
      "leaflet",
      "linguistic"
    ]
  },
  {
    "id": "c5-s8",
    "continentId": "c5",
    "stageNumber": 8,
    "label": "博雅馆 · 第 8 关",
    "title": "声乐交响",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "sarcasm",
      "concise",
      "embroidery",
      "herald"
    ]
  },
  {
    "id": "c5-s9",
    "continentId": "c5",
    "stageNumber": 9,
    "label": "博雅馆 · 第 9 关",
    "title": "历史编年",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "classical",
      "rap",
      "retort",
      "retrospect"
    ]
  },
  {
    "id": "c5-s10",
    "continentId": "c5",
    "stageNumber": 10,
    "label": "博雅馆 · 第 10 关",
    "title": "民俗信仰",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "ruin",
      "costume",
      "assert",
      "skim"
    ]
  },
  {
    "id": "c5-s11",
    "continentId": "c5",
    "stageNumber": 11,
    "label": "博雅馆 · 第 11 关",
    "title": "典故隐喻",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "hitherto",
      "encyclopaedia",
      "gospel",
      "etiquette"
    ]
  },
  {
    "id": "c5-s12",
    "continentId": "c5",
    "stageNumber": 12,
    "label": "博雅馆 · 第 12 关",
    "title": "文人雅集",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "aristocrat",
      "metaphor",
      "akin",
      "pottery"
    ]
  },
  {
    "id": "c5-s13",
    "continentId": "c5",
    "stageNumber": 13,
    "label": "博雅馆 · 第 13 关",
    "title": "手工艺作",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "celebrate",
      "antique",
      "announce",
      "fiction"
    ]
  },
  {
    "id": "c5-s14",
    "continentId": "c5",
    "stageNumber": 14,
    "label": "博雅馆 · 第 14 关",
    "title": "期刊出版",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "forum",
      "profile",
      "interpret",
      "remnant"
    ]
  },
  {
    "id": "c5-s15",
    "continentId": "c5",
    "stageNumber": 15,
    "label": "博雅馆 · 第 15 关",
    "title": "文化流变",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "exquisite",
      "cliché",
      "allude",
      "craft"
    ]
  },
  {
    "id": "c6-s1",
    "continentId": "c6",
    "stageNumber": 1,
    "label": "心智坊 · 第 1 关",
    "title": "镜面初照",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "advise",
      "admire",
      "await",
      "wicked"
    ]
  },
  {
    "id": "c6-s2",
    "continentId": "c6",
    "stageNumber": 2,
    "label": "心智坊 · 第 2 关",
    "title": "直觉感知",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "rejoice",
      "dismay",
      "tickle",
      "discord"
    ]
  },
  {
    "id": "c6-s3",
    "continentId": "c6",
    "stageNumber": 3,
    "label": "心智坊 · 第 3 关",
    "title": "情绪波动",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "despise",
      "virtuous",
      "delude",
      "opt"
    ]
  },
  {
    "id": "c6-s4",
    "continentId": "c6",
    "stageNumber": 4,
    "label": "心智坊 · 第 4 关",
    "title": "意志砥砺",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "discreet",
      "grope",
      "endeavour",
      "inflict"
    ]
  },
  {
    "id": "c6-s5",
    "continentId": "c6",
    "stageNumber": 5,
    "label": "心智坊 · 第 5 关",
    "title": "同理关怀",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "morale",
      "persevere",
      "flirt",
      "illusion"
    ]
  },
  {
    "id": "c6-s6",
    "continentId": "c6",
    "stageNumber": 6,
    "label": "心智坊 · 第 6 关",
    "title": "动机剖析",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "tolerance",
      "gloom",
      "tactful",
      "humiliate"
    ]
  },
  {
    "id": "c6-s7",
    "continentId": "c6",
    "stageNumber": 7,
    "label": "心智坊 · 第 7 关",
    "title": "偏见辨析",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "tact",
      "intrude",
      "sinister",
      "ridiculous"
    ]
  },
  {
    "id": "c6-s8",
    "continentId": "c6",
    "stageNumber": 8,
    "label": "心智坊 · 第 8 关",
    "title": "品格淬炼",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "reliance",
      "presence",
      "quarrel",
      "disagree"
    ]
  },
  {
    "id": "c6-s9",
    "continentId": "c6",
    "stageNumber": 9,
    "label": "心智坊 · 第 9 关",
    "title": "信任维系",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "resent",
      "worthwhile",
      "imagine",
      "groan"
    ]
  },
  {
    "id": "c6-s10",
    "continentId": "c6",
    "stageNumber": 10,
    "label": "心智坊 · 第 10 关",
    "title": "冲突化解",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "charm",
      "recall",
      "ashamed",
      "indifferent"
    ]
  },
  {
    "id": "c6-s11",
    "continentId": "c6",
    "stageNumber": 11,
    "label": "心智坊 · 第 11 关",
    "title": "自省觉察",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "upright",
      "damn",
      "advisable",
      "inner"
    ]
  },
  {
    "id": "c6-s12",
    "continentId": "c6",
    "stageNumber": 12,
    "label": "心智坊 · 第 12 关",
    "title": "焦虑调适",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "solitary",
      "mingle",
      "shrink",
      "doubtful"
    ]
  },
  {
    "id": "c6-s13",
    "continentId": "c6",
    "stageNumber": 13,
    "label": "心智坊 · 第 13 关",
    "title": "热情信念",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "formidable",
      "antagonism",
      "obsess",
      "naughty"
    ]
  },
  {
    "id": "c6-s14",
    "continentId": "c6",
    "stageNumber": 14,
    "label": "心智坊 · 第 14 关",
    "title": "讽刺警示",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "grin",
      "fright",
      "arrogance",
      "conformity"
    ]
  },
  {
    "id": "c6-s15",
    "continentId": "c6",
    "stageNumber": 15,
    "label": "心智坊 · 第 15 关",
    "title": "人性幽微",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "peculiar",
      "confess",
      "motive",
      "aware"
    ]
  },
  {
    "id": "c6-s16",
    "continentId": "c6",
    "stageNumber": 16,
    "label": "心智坊 · 第 16 关",
    "title": "心智成长",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "sob",
      "individual",
      "ambition",
      "struggle"
    ]
  },
  {
    "id": "c6-s17",
    "continentId": "c6",
    "stageNumber": 17,
    "label": "心智坊 · 第 17 关",
    "title": "态度表达",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "marvel",
      "confront",
      "depress",
      "mood"
    ]
  },
  {
    "id": "c6-s18",
    "continentId": "c6",
    "stageNumber": 18,
    "label": "心智坊 · 第 18 关",
    "title": "声誉操守",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "preoccupy",
      "appall",
      "aspire",
      "jolly"
    ]
  },
  {
    "id": "c6-s19",
    "continentId": "c6",
    "stageNumber": 19,
    "label": "心智坊 · 第 19 关",
    "title": "慰藉安抚",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "frantic",
      "inborn",
      "relentless",
      "lenient"
    ]
  },
  {
    "id": "c6-s20",
    "continentId": "c6",
    "stageNumber": 20,
    "label": "心智坊 · 第 20 关",
    "title": "沉着应变",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "passive",
      "bizarre",
      "condolence",
      "gracious"
    ]
  },
  {
    "id": "c6-s21",
    "continentId": "c6",
    "stageNumber": 21,
    "label": "心智坊 · 第 21 关",
    "title": "洞察秋毫",
    "wordCount": 19,
    "source": "builtin",
    "previewWords": [
      "reproach",
      "contempt",
      "intimidate",
      "stifle"
    ]
  },
  {
    "id": "c7-s1",
    "continentId": "c7",
    "stageNumber": 1,
    "label": "环球集 · 第 1 关",
    "title": "集市开张",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "alike",
      "frequent",
      "wipe",
      "bound"
    ]
  },
  {
    "id": "c7-s2",
    "continentId": "c7",
    "stageNumber": 2,
    "label": "环球集 · 第 2 关",
    "title": "都市出行",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "edge",
      "release",
      "fashion",
      "blend"
    ]
  },
  {
    "id": "c7-s3",
    "continentId": "c7",
    "stageNumber": 3,
    "label": "环球集 · 第 3 关",
    "title": "风味饮食",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "overnight",
      "cater",
      "somewhat",
      "casino"
    ]
  },
  {
    "id": "c7-s4",
    "continentId": "c7",
    "stageNumber": 4,
    "label": "环球集 · 第 4 关",
    "title": "居家日常",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "feature",
      "ass",
      "butt",
      "alley"
    ]
  },
  {
    "id": "c7-s5",
    "continentId": "c7",
    "stageNumber": 5,
    "label": "环球集 · 第 5 关",
    "title": "潮流风尚",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "cancel",
      "shift",
      "favourite",
      "stab"
    ]
  },
  {
    "id": "c7-s6",
    "continentId": "c7",
    "stageNumber": 6,
    "label": "环球集 · 第 6 关",
    "title": "职场协作",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "brand-new",
      "volunteer",
      "furniture",
      "entrance"
    ]
  },
  {
    "id": "c7-s7",
    "continentId": "c7",
    "stageNumber": 7,
    "label": "环球集 · 第 7 关",
    "title": "商贸流通",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "pack",
      "luxury",
      "intend",
      "highly"
    ]
  },
  {
    "id": "c7-s8",
    "continentId": "c7",
    "stageNumber": 8,
    "label": "环球集 · 第 8 关",
    "title": "传媒资讯",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "slip",
      "prevent",
      "abrupt",
      "repeatedly"
    ]
  },
  {
    "id": "c7-s9",
    "continentId": "c7",
    "stageNumber": 9,
    "label": "环球集 · 第 9 关",
    "title": "休闲体育",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "arrange",
      "foremost",
      "alter",
      "pose"
    ]
  },
  {
    "id": "c7-s10",
    "continentId": "c7",
    "stageNumber": 10,
    "label": "环球集 · 第 10 关",
    "title": "医疗健康",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "bow",
      "seek",
      "punch",
      "patch"
    ]
  },
  {
    "id": "c7-s11",
    "continentId": "c7",
    "stageNumber": 11,
    "label": "环球集 · 第 11 关",
    "title": "节庆聚会",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "repeat",
      "yoghurt",
      "pink",
      "widespread"
    ]
  },
  {
    "id": "c7-s12",
    "continentId": "c7",
    "stageNumber": 12,
    "label": "环球集 · 第 12 关",
    "title": "数字生活",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "suitable",
      "belong",
      "meanwhile",
      "quit"
    ]
  },
  {
    "id": "c7-s13",
    "continentId": "c7",
    "stageNumber": 13,
    "label": "环球集 · 第 13 关",
    "title": "物流调度",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "steward",
      "orderly",
      "underneath",
      "spread"
    ]
  },
  {
    "id": "c7-s14",
    "continentId": "c7",
    "stageNumber": 14,
    "label": "环球集 · 第 14 关",
    "title": "旅行见闻",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "postpone",
      "polish",
      "paste",
      "wander"
    ]
  },
  {
    "id": "c7-s15",
    "continentId": "c7",
    "stageNumber": 15,
    "label": "环球集 · 第 15 关",
    "title": "消费选择",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "detective",
      "stumble",
      "prevalent",
      "cosy"
    ]
  },
  {
    "id": "c7-s16",
    "continentId": "c7",
    "stageNumber": 16,
    "label": "环球集 · 第 16 关",
    "title": "社区往来",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "gather",
      "convenient",
      "promise",
      "maintain"
    ]
  },
  {
    "id": "c7-s17",
    "continentId": "c7",
    "stageNumber": 17,
    "label": "环球集 · 第 17 关",
    "title": "安全防卫",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "tuck",
      "amateur",
      "circumstance",
      "tower"
    ]
  },
  {
    "id": "c7-s18",
    "continentId": "c7",
    "stageNumber": 18,
    "label": "环球集 · 第 18 关",
    "title": "危机应对",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "feat",
      "venue",
      "reel",
      "glide"
    ]
  },
  {
    "id": "c7-s19",
    "continentId": "c7",
    "stageNumber": 19,
    "label": "环球集 · 第 19 关",
    "title": "国际视野",
    "wordCount": 20,
    "source": "builtin",
    "previewWords": [
      "boil",
      "immigrant",
      "passport",
      "whisper"
    ]
  }
];

export const COMPANION_PETS: CompanionPet[] = [
  {
    id: 'pet-squirrel',
    name: '松笺',
    species: 'squirrel',
    unlockCostStars: 0,
    unlockCostCoins: 0,
    description: '栖息在星象研习院档案松树上的笔记灵伴，擅长在速战中替你多守住一颗心。',
    battleCry: '笔锋已备，逐词破晓！',
    primaryColor: '#B9852E',
    secondaryColor: '#F3DFBA',
    accentColor: '#6D4816',
  },
  {
    id: 'pet-sprout',
    name: '青芽',
    species: 'sprout',
    unlockCostStars: 12,
    unlockCostCoins: 180,
    description: '从翠林航海港苗圃诞生的嫩芽精灵，每场通关结算额外带来学院币奖励。',
    battleCry: '蓄力生芽，词汇长青！',
    primaryColor: '#2E7056',
    secondaryColor: '#D6ECDF',
    accentColor: '#194534',
  },
  {
    id: 'pet-cypress',
    name: '柏钟',
    species: 'cypress',
    unlockCostStars: 28,
    unlockCostCoins: 360,
    description: '守望银币议事庭长廊的古柏灵兽，拼写试炼中能提供额外的首尾提示灵感。',
    battleCry: '钟声落定，拼写自明！',
    primaryColor: '#2F4E73',
    secondaryColor: '#D8E3EF',
    accentColor: '#1E334D',
  },
  {
    id: 'pet-bell',
    name: '铜铃',
    species: 'bell',
    unlockCostStars: 48,
    unlockCostCoins: 560,
    description: '悬在典籍博雅馆檐下的铭文铜铃，每场历练为你额外守护一颗耐力星心。',
    battleCry: '清铃一响，思绪澄澈！',
    primaryColor: '#8B4F65',
    secondaryColor: '#F0DCE4',
    accentColor: '#5B3040',
  },
  {
    id: 'pet-fox',
    name: '雾狐',
    species: 'fox',
    unlockCostStars: 72,
    unlockCostCoins: 820,
    description: '游走于镜湖心智坊晨雾中的灵狐，结算时大幅提高学院币获取效率。',
    battleCry: '慧眼识词，捷报频传！',
    primaryColor: '#B35746',
    secondaryColor: '#F5DCD6',
    accentColor: '#6F3126',
  },
  {
    id: 'pet-dragon',
    name: '星螭',
    species: 'dragon',
    unlockCostStars: 110,
    unlockCostCoins: 1200,
    description: '盘踞于穹顶环球集星轨之巅的学院神螭，能点亮关键拼写线索并助你稳操胜券。',
    battleCry: '星轨汇聚，六级必胜！',
    primaryColor: '#3F7984',
    secondaryColor: '#D6EBEE',
    accentColor: '#1E434A',
  },
];

export type PetBonus = {
  type: 'EXTRA_HEART' | 'EXTRA_COINS' | 'EXTRA_HINT';
  label: string;
};

export function getPetBonus(petId: string): PetBonus {
  switch (petId) {
    case 'pet-sprout':
      return { type: 'EXTRA_COINS', label: '通关学院币 +20%' };
    case 'pet-cypress':
      return { type: 'EXTRA_HINT', label: '拼写试炼提示 +1' };
    case 'pet-bell':
      return { type: 'EXTRA_HEART', label: '词阵挑战生命 +1' };
    case 'pet-fox':
      return { type: 'EXTRA_COINS', label: '通关学院币 +25%' };
    case 'pet-dragon':
      return { type: 'EXTRA_HINT', label: '拼写试炼提示 +2' };
    case 'pet-squirrel':
    default:
      return { type: 'EXTRA_HEART', label: '词阵挑战生命 +1' };
  }
}

export function getContinentById(id: ContinentId): ContinentMeta {
  return CONTINENTS.find((c) => c.id === id) ?? CONTINENTS[0];
}

export function getPetById(id: string): CompanionPet {
  return COMPANION_PETS.find((p) => p.id === id) ?? COMPANION_PETS[0];
}

const continentCache = new Map<ContinentId, CurriculumUnit[]>();

export async function loadContinentUnits(continentId: ContinentId): Promise<CurriculumUnit[]> {
  const cached = continentCache.get(continentId);
  if (cached) return cached;

  let loaded: CurriculumUnit[];
  switch (continentId) {
    case 'c1':
      loaded = (await import('./continent1')).CONTINENT_1_UNITS;
      break;
    case 'c2':
      loaded = (await import('./continent2')).CONTINENT_2_UNITS;
      break;
    case 'c3':
      loaded = (await import('./continent3')).CONTINENT_3_UNITS;
      break;
    case 'c4':
      loaded = (await import('./continent4')).CONTINENT_4_UNITS;
      break;
    case 'c5':
      loaded = (await import('./continent5')).CONTINENT_5_UNITS;
      break;
    case 'c6':
      loaded = (await import('./continent6')).CONTINENT_6_UNITS;
      break;
    case 'c7':
    default:
      loaded = (await import('./continent7')).CONTINENT_7_UNITS;
      break;
  }

  continentCache.set(continentId, loaded);
  return loaded;
}

export async function loadUnitById(
  unitId: string,
  customUnits: CurriculumUnit[] = []
): Promise<CurriculumUnit | undefined> {
  const customMatch = customUnits.find((u) => u.id === unitId);
  if (customMatch) return customMatch;

  const summary = BUILTIN_UNIT_SUMMARIES.find((u) => u.id === unitId);
  if (!summary) return undefined;

  const units = await loadContinentUnits(summary.continentId);
  return units.find((u) => u.id === unitId);
}

export async function loadAllBuiltinUnits(): Promise<CurriculumUnit[]> {
  const all = await Promise.all(CONTINENTS.map((c) => loadContinentUnits(c.id)));
  return all.flat();
}
