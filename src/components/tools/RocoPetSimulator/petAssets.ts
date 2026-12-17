/**
 * 洛克王国官方资源 CDN 地址构造（RocoPetSimulator 全组件唯一实现）
 *
 * 此前 15 处内联模板分散在组件各处（含多份逐字重复的皮肤判断分支），
 * 现收敛到本模块。皮肤版 id 规则：前缀 1 + 三位补零宠物 id + (skinIndex - 1)。
 */

import { localAttributeIcon } from './localIcons';

/** 三位补零的宠物 id */
const padPetId = (id: number | string): string => String(id).padStart(3, '0');

/** 宠物战斗图标（无皮肤） */
export function getPetIconUrl(imageId: number | string): string {
  return `https://res.17roco.qq.com/res/combat/icons/${padPetId(imageId)}-.png`;
}

/** 宠物战斗图标（皮肤版，skinIndex 从 1 开始） */
export function getPetSkinIconUrl(petId: number | string, skinIndex: number): string {
  return `https://res.17roco.qq.com/res/combat/icons/1${padPetId(petId)}${skinIndex - 1}-.png`;
}

/**
 * 按皮肤配置选择宠物图标：
 * 配置了皮肤（skinIndex > 0）且该宠物确有皮肤数据时返回皮肤版，
 * 否则返回原皮版本（imageId 允许与 petId 不同，如异色/形态共用图源）。
 */
export function getPetIconUrlWithSkin(
  imageId: number | string,
  petId: number | string,
  skinIndex: number | undefined,
  hasSkinData: boolean
): string {
  if (skinIndex && skinIndex > 0 && hasSkinData) {
    return getPetSkinIconUrl(petId, skinIndex);
  }
  return getPetIconUrl(imageId);
}

/** 天赋（血脉）图标 */
export function getTalentIconUrl(talentId: number | string): string {
  return `https://res.17roco.qq.com/res/talent/${talentId}_small.png`;
}

// ==================== 属性（系别）图标 ====================

/** 系别 -> 本地图标文件名（图标来自洛克王国中文维基「属性」页） */
const ATTRIBUTE_ICON_SLUGS: Record<string, string> = {
  普通: 'normal',
  火: 'fire',
  水: 'water',
  电: 'electric',
  草: 'grass',
  冰: 'ice',
  武: 'fight',
  毒: 'poison',
  土: 'ground',
  翼: 'wing',
  萌: 'cute',
  虫: 'bug',
  石: 'rock',
  幽灵: 'ghost',
  龙: 'dragon',
  恶魔: 'demon',
  机械: 'machine',
  光: 'light',
  神火: 'divine_fire',
  神草: 'divine_grass',
  神水: 'divine_water',
};

/** 全部属性名称 */
export const PET_ATTRIBUTE_NAMES = Object.keys(ATTRIBUTE_ICON_SLUGS);

/**
 * 属性（系别）图标地址：本地兜底资源（自动带 GitHub Pages basePath）
 * 未知属性返回 null
 */
export function getAttributeIconUrl(attribute: string): string | null {
  const slug = ATTRIBUTE_ICON_SLUGS[attribute.trim()];
  return slug ? localAttributeIcon(slug) : null;
}

/**
 * 从技能类别中解析属性：如“武系变化”“神水系魔法”“火系物理” -> 武 / 神水 / 火
 * 解析不到已知属性时返回 null
 */
export function getSkillAttribute(category: string): string | null {
  // 兼容原帖中缺少“系”字的写法，如“机械变化”“恶魔变化”
  const name = category
    .trim()
    .replace(/(?:物理|魔法|变化)$/, '')
    .replace(/系$/, '')
    .trim();
  return ATTRIBUTE_ICON_SLUGS[name] ? name : null;
}
