import { NATURE_GRID } from '@/data/natureChart';
import type { PetStats } from '@/data/rocoPetStats';

export type StatKey = 'hp' | 'atk' | 'def' | 'spAtk' | 'spDef' | 'speed';
export type AllocStatKey = Exclude<StatKey, 'speed'>;

export const STAT_KEYS: StatKey[] = ['hp', 'atk', 'def', 'spAtk', 'spDef', 'speed'];
export const ALLOC_STAT_KEYS: AllocStatKey[] = ['hp', 'atk', 'def', 'spAtk', 'spDef'];

export const STAT_LABELS: Record<StatKey, string> = {
  hp: '精力',
  atk: '物攻',
  def: '物防',
  spAtk: '魔攻',
  spDef: '魔防',
  speed: '速度',
};

/** 性格表列的属性顺序：魔攻 / 魔抗 / 速度 / 防御 / 攻击 */
const NATURE_KEY_ORDER: StatKey[] = ['spAtk', 'spDef', 'speed', 'def', 'atk'];

export interface NatureInfo {
  name: string;
  /** 提升 10% 的属性 */
  up?: StatKey;
  /** 降低 10% 的属性 */
  down?: StatKey;
  balanced: boolean;
}

export const NATURES: NatureInfo[] = (() => {
  const list: NatureInfo[] = [];
  NATURE_GRID.forEach((row, downIdx) => {
    row.forEach((name, upIdx) => {
      const up = NATURE_KEY_ORDER[upIdx];
      const down = NATURE_KEY_ORDER[downIdx];
      list.push({ name, up, down, balanced: up === down });
    });
  });
  return list;
})();

const NATURE_BY_NAME = new Map(NATURES.map(n => [n.name, n]));

export function getNatureInfo(name: string): NatureInfo {
  return NATURE_BY_NAME.get(name) ?? { name, balanced: true };
}

export type IntimacyType = '友好' | '形影' | '灵犀' | '亲密' | '不弃';

export const INTIMACY_TYPES: Array<{
  name: IntimacyType;
  /** 该亲密度类型自带的基础能力加成 */
  base: Partial<Record<StatKey, number>>;
  desc: string;
}> = [
  { name: '友好', base: {}, desc: '无基础加成' },
  { name: '形影', base: { hp: 10, atk: 10 }, desc: '精力 +10、物攻 +10' },
  { name: '灵犀', base: { hp: 10, spAtk: 10 }, desc: '精力 +10、魔攻 +10' },
  { name: '亲密', base: { hp: 10, def: 10 }, desc: '精力 +10、物防 +10' },
  { name: '不弃', base: { hp: 10, spDef: 10 }, desc: '精力 +10、魔防 +10' },
];

export const INTIMACY_TYPE_MAP = new Map(INTIMACY_TYPES.map(t => [t.name, t]));

/** 五种亲密度均可分配的额外点数：总计 50，每次 10，单项最高 20，速度不可分配 */
export const INTIMACY_ALLOC_TOTAL = 50;
export const INTIMACY_ALLOC_STEP = 10;
export const INTIMACY_ALLOC_PER_STAT_MAX = 20;

/** 单项极限里亲密度最多能提供的加成（对应类型基础 + 单项分配 20） */
export const INTIMACY_MAX_BONUS: Record<StatKey, number> = {
  hp: 30,
  atk: 30,
  def: 30,
  spAtk: 30,
  spDef: 30,
  speed: 0,
};

export const TALENT_MAX = 31;
export const GUARDIAN_LEVEL_MAX = 50;
export const EFFORT_PER_STAT_MAX = 255;
export const EFFORT_TOTAL_MAX = 510;

export type IntimacyAlloc = Record<AllocStatKey, number>;
export type EffortMap = Record<StatKey, number>;

export type EquipmentSlot = 'weapon' | 'armor' | 'accessory';

export interface EquipmentOption {
  id: string;
  label: string;
  slot: EquipmentSlot;
  stat: StatKey | null;
  value: number;
}

export const EQUIPMENT_SLOTS: Array<{ slot: EquipmentSlot; label: string }> = [
  { slot: 'weapon', label: '武器' },
  { slot: 'armor', label: '防具' },
  { slot: 'accessory', label: '饰品' },
];

/** 来自 QQ 小程序「Roco攻略」装备资料页的装备主属性 */
export const EQUIPMENT_OPTIONS: Record<EquipmentSlot, EquipmentOption[]> = {
  weapon: [
    { id: 'none', label: '无', slot: 'weapon', stat: null, value: 0 },
    { id: 'sun', label: '日冕蓬辉（物攻+90）', slot: 'weapon', stat: 'atk', value: 90 },
    { id: 'moon', label: '月影流光（魔攻+90）', slot: 'weapon', stat: 'spAtk', value: 90 },
  ],
  armor: [
    { id: 'none', label: '无', slot: 'armor', stat: null, value: 0 },
    { id: 'blaze', label: '炽焰盔甲（物防+90）', slot: 'armor', stat: 'def', value: 90 },
    { id: 'gale', label: '疾风斗篷（魔防+90）', slot: 'armor', stat: 'spDef', value: 90 },
  ],
  accessory: [
    { id: 'none', label: '无', slot: 'accessory', stat: null, value: 0 },
    { id: 'time', label: '永恒时光（精力+120）', slot: 'accessory', stat: 'hp', value: 120 },
  ],
};

export type EquipmentSelection = Record<EquipmentSlot, string>;

export function emptyEquipment(): EquipmentSelection {
  return { weapon: 'none', armor: 'none', accessory: 'none' };
}

export function equipmentBonuses(selection?: EquipmentSelection): Record<StatKey, number> {
  const out: Record<StatKey, number> = { hp: 0, atk: 0, def: 0, spAtk: 0, spDef: 0, speed: 0 };
  if (!selection) return out;
  for (const { slot } of EQUIPMENT_SLOTS) {
    const id = selection[slot];
    const option = EQUIPMENT_OPTIONS[slot].find(item => item.id === id);
    if (option?.stat) out[option.stat] += option.value;
  }
  return out;
}

function equipmentForStat(key: StatKey): EquipmentSelection {
  const selection = emptyEquipment();
  for (const { slot } of EQUIPMENT_SLOTS) {
    const option = EQUIPMENT_OPTIONS[slot].find(item => item.stat === key);
    if (option) selection[slot] = option.id;
  }
  return selection;
}

export interface StatCalcInput {
  level: number;
  nature: string;
  talent: number;
  guardianLevel: number;
  intimacyType: IntimacyType;
  intimacyAlloc: IntimacyAlloc;
  effort: EffortMap;
  equipment?: EquipmentSelection;
}

export interface StatCalcResultItem {
  value: number;
  race: number;
  /** 公式主体结果（已含努力、亲密度、等级及性格修正；未加守护兽/装备） */
  formulaValue: number;
  natureMod: number;
  effortBonus: number;
  guardianBonus: number;
  intimacyBonus: number;
  equipmentBonus: number;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function emptyIntimacyAlloc(): IntimacyAlloc {
  return { hp: 0, atk: 0, def: 0, spAtk: 0, spDef: 0 };
}

export function emptyEffort(): EffortMap {
  return { hp: 0, atk: 0, def: 0, spAtk: 0, spDef: 0, speed: 0 };
}

/**
 * 单只宠物单项能力值计算（与 QQ 小程序「能力计算」口径一致，并额外计入守护兽）：
 * - 精力 = floor((种族值×2 + 天赋 + floor(努力值/4)) × 等级/100) + 等级 + 10 + 亲密度加成 + 守护兽加成
 * - 非精力 = floor( floor((种族值×2 + 天赋 + floor(努力值/4)) × 等级/100 + 5 + 亲密度加成) × 性格修正 ) + 守护兽加成
 * 其中亲密度加成 = 亲密度类型基础加成 + 额外分配（速度无亲密度加成）；
 * 守护兽每级五项（精力/物攻/物防/魔攻/魔防）+1，不加速度；装备主属性按所选装备直接加算；
 * 守护兽与装备均在公式最后固定加算（不吃性格）。
 */
export function calcStatResult(race: number, key: StatKey, input: StatCalcInput): StatCalcResultItem {
  const level = clamp(Math.round(input.level), 1, 100);
  const talent = clamp(Math.floor(input.talent), 0, TALENT_MAX);
  const effortBonus = Math.floor(clamp(Math.floor(input.effort[key] ?? 0), 0, EFFORT_PER_STAT_MAX) / 4);
  const guardianBonus =
    key === 'speed' ? 0 : clamp(Math.floor(input.guardianLevel ?? 0), 0, GUARDIAN_LEVEL_MAX);
  const equipmentBonus = equipmentBonuses(input.equipment)[key];
  const baseIntimacy = INTIMACY_TYPE_MAP.get(input.intimacyType)?.base[key] ?? 0;
  const allocIntimacy =
    key === 'speed' ? 0 : clamp(Math.round(input.intimacyAlloc[key] ?? 0), 0, INTIMACY_ALLOC_PER_STAT_MAX);
  const intimacyBonus = baseIntimacy + allocIntimacy;

  if (key === 'hp') {
    const formulaValue =
      Math.floor(((race * 2 + talent + effortBonus) * level) / 100) + level + 10 + intimacyBonus;
    return {
      value: formulaValue + guardianBonus + equipmentBonus,
      race,
      formulaValue,
      natureMod: 1,
      effortBonus,
      guardianBonus,
      intimacyBonus,
      equipmentBonus,
    };
  }

  const rawBase = Math.floor(((race * 2 + talent + effortBonus) * level) / 100 + 5 + intimacyBonus);
  const nature = getNatureInfo(input.nature);
  let natureMod = 1;
  if (!nature.balanced) {
    if (nature.up === key) natureMod = 1.1;
    else if (nature.down === key) natureMod = 0.9;
  }
  const formulaValue = Math.floor(rawBase * natureMod);
  return {
    value: formulaValue + guardianBonus + equipmentBonus,
    race,
    formulaValue,
    natureMod,
    effortBonus,
    guardianBonus,
    intimacyBonus,
    equipmentBonus,
  };
}

export function calcPetStatResults(raceStats: PetStats, input: StatCalcInput): Record<StatKey, StatCalcResultItem> {
  return STAT_KEYS.reduce(
    (acc, key) => {
      acc[key] = calcStatResult(raceStats[key], key, input);
      return acc;
    },
    {} as Record<StatKey, StatCalcResultItem>,
  );
}

function intimacyTypeForStat(key: StatKey): IntimacyType {
  switch (key) {
    case 'atk':
      return '形影';
    case 'def':
      return '亲密';
    case 'spAtk':
      return '灵犀';
    case 'spDef':
      return '不弃';
    case 'hp':
    default:
      return '形影';
  }
}

/**
 * 六维各自的独立极限（100 级、天赋 31、守护兽 50、单项努力 255、性格取该属性 +10%、亲密度取对应类型并单项分配 20、对应装备）。
 * 守护兽不加速度（速度只加其余五项）；速度也不吃亲密度加成/分配；装备只为对应属性加成（速度无装备加成）。
 */
export function calcExtremeStats(raceStats: PetStats): Record<StatKey, number> {
  const out = {} as Record<StatKey, number>;
  for (const key of STAT_KEYS) {
    const alloc = emptyIntimacyAlloc();
    if (key !== 'speed') alloc[key] = INTIMACY_ALLOC_PER_STAT_MAX;
    const effort = emptyEffort();
    effort[key] = EFFORT_PER_STAT_MAX;
    const nature =
      key === 'hp'
        ? '认真'
        : NATURES.find(n => !n.balanced && n.up === key)?.name ?? '认真';
    const input: StatCalcInput = {
      level: 100,
      nature,
      talent: TALENT_MAX,
      guardianLevel: GUARDIAN_LEVEL_MAX,
      intimacyType: key === 'speed' ? '友好' : intimacyTypeForStat(key),
      intimacyAlloc: alloc,
      effort,
      equipment: equipmentForStat(key),
    };
    out[key] = calcStatResult(raceStats[key], key, input).value;
  }
  return out;
}
