import type { CSSProperties } from 'react';
import type { MagicColorSet } from './types';

// 魔力值颜色配置 - 使用自定义配色方案，支持亮色/暗色模式
// 亮色模式颜色：5魔力-紫色, 4魔力-粉色, 3魔力-天依蓝, 2魔力-黄色, 1魔力-绿色
// 暗色模式颜色：降低饱和度，提高亮度，使颜色在深色背景上更舒适
// 饱和度调整：在原始配色基础上，将每个色值与其感知亮度灰按 8:2 混合（降饱和约 20%），
// 色相与明度保持不变，仅让整体观感更柔和；3魔力沿用主题基色 #66ccff 不作调整，以与全站主题保持一致
// 文字色：亮色模式 3 魔力底色为天依蓝 #66ccff，文字用白色；暗色模式底色是浅蓝 #a3e0ff，
//         白色文字几乎不可读，故仍保留深色文字
export const magicColors: Record<'light' | 'dark', Record<number, MagicColorSet>> = {
  light: {
    5: { bg: 'bg-[#b06ee9]', text: 'text-[#b06ee9]', border: 'border-[#b06ee9]', color: '#b06ee9', badge: 'text-white' },
    4: { bg: 'bg-[#ea7091]', text: 'text-[#ea7091]', border: 'border-[#ea7091]', color: '#ea7091', badge: 'text-white' },
    3: { bg: 'bg-[#66ccff]', text: 'text-[#66ccff]', border: 'border-[#66ccff]', color: '#66ccff', badge: 'text-white' },
    2: { bg: 'bg-[#faf280]', text: 'text-[#cec324]', border: 'border-[#faf280]', color: '#faf280', badge: 'text-gray-900' },
    1: { bg: 'bg-[#78f388]', text: 'text-[#47bb56]', border: 'border-[#78f388]', color: '#78f388', badge: 'text-gray-900' },
  },
  dark: {
    5: { bg: 'bg-[#cfa8f2]', text: 'text-[#cfa8f2]', border: 'border-[#cfa8f2]', color: '#cfa8f2', badge: 'text-gray-900' },
    4: { bg: 'bg-[#f1a1b5]', text: 'text-[#f1a1b5]', border: 'border-[#f1a1b5]', color: '#f1a1b5', badge: 'text-gray-900' },
    3: { bg: 'bg-[#a3e0ff]', text: 'text-[#a3e0ff]', border: 'border-[#a3e0ff]', color: '#a3e0ff', badge: 'text-gray-900' },
    2: { bg: 'bg-[#fcf7b3]', text: 'text-[#fcf7b3]', border: 'border-[#fcf7b3]', color: '#fcf7b3', badge: 'text-gray-900' },
    1: { bg: 'bg-[#aef8bb]', text: 'text-[#aef8bb]', border: 'border-[#aef8bb]', color: '#aef8bb', badge: 'text-gray-900' },
  },
};

// 本地存储键名
export const STORAGE_KEYS = {
  bannedPets: 'roco-banned-pets',
  lineup: 'roco-lineup',
  selectedSkins: 'roco-selected-skins',
  selectedTalents: 'roco-selected-talents',
  showSkinButton: 'roco-show-skin-button',
  imageCache: 'roco-image-cache', // 图片缓存状态记录
  officialBans: 'roco-official-bans', // 官方每周禁赛缓存（接口不可用时降级使用）
  excludedOfficialBans: 'roco-official-bans-excluded', // 用户主动剔除的官方每周禁赛（记住移除结果）
} as const;

// ==================== 官方每周禁赛数据 ====================
// 说明：天梯赛每周禁赛名单由外部接口下发，字段 ladder_bans 为宠物名称数组，
//       需要与本地宠物库（按名称精确匹配）换算成宠物 ID 后才能参与组件内的禁赛逻辑。
// 策略：进入页面时请求接口；请求失败或数据非法时静默降级，沿用上一次成功结果的本地缓存。
export const OFFICIAL_BAN_API = 'https://rocotnt.xinchengp.cn/api/ban/current';

// 接口返回结构中仅声明本组件实际用到的字段
export interface OfficialBanResponse {
  ladder_bans?: unknown;
}

// 未选择血脉时使用的占位图标（20x20 的 data URI）
export const NO_TALENT_ICON_URL =
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHZpZXdCb3g9IjAgMCAyMCAyMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjIwIiBoZWlnaHQ9IjIwIiBmaWxsPSIjRkZGIiBzdHJva2U9IiM5OTkiIHN0cm9rZS13aWR0aD0iMSIgcng9IjIiLz4KPHBhdGggZD0iTTYgNkwxNCAxNE0xNCA2TDYgMTQiIHN0cm9rZT0iIzk5OSIgc3Ryb2tlLXdpZHRoPSIyIi8+Cjwvc3ZnPg==';

// 魔力值筛选选项 - 与魔力值颜色配置保持一致（同步使用降饱和后的色值）
export const MAGIC_FILTERS = [
  { value: 'all', label: '全部', color: { light: 'bg-[#94a3b8]', dark: 'bg-[#94a3b8]' }, badge: { light: 'text-white', dark: 'text-white' } },
  { value: '5', label: '5魔力', color: { light: 'bg-[#b06ee9]', dark: 'bg-[#cfa8f2]' }, badge: { light: 'text-white', dark: 'text-gray-900' } },
  { value: '4', label: '4魔力', color: { light: 'bg-[#ea7091]', dark: 'bg-[#f1a1b5]' }, badge: { light: 'text-white', dark: 'text-gray-900' } },
  { value: '3', label: '3魔力', color: { light: 'bg-[#66ccff]', dark: 'bg-[#a3e0ff]' }, badge: { light: 'text-white', dark: 'text-gray-900' } },
  { value: '2', label: '2魔力', color: { light: 'bg-[#faf280]', dark: 'bg-[#fcf7b3]' }, badge: { light: 'text-gray-900', dark: 'text-gray-900' } },
  { value: '1', label: '1魔力', color: { light: 'bg-[#78f388]', dark: 'bg-[#aef8bb]' }, badge: { light: 'text-gray-900', dark: 'text-gray-900' } },
] as const;

// 局部降饱和样式 —— 覆盖 Tailwind 4 的调色板 CSS 变量，仅作用于本组件子树，不影响全站其他页面
// 原理：Tailwind 4 的工具类（如 bg-green-500、text-red-500）实际引用 var(--color-*) 变量，
//       因此在子树根节点重新定义这些变量，即可让组件内所有语义色统一降饱和
// 取值：保持原色的亮度（oklch 第一位）与色相（第三位）不变，仅将彩度（第二位）乘以 0.8，即降饱和约 20%
// 说明：仅覆盖本组件实际用到的色阶，避免多余改动
export const DESATURATED_PALETTE = {
  '--color-green-50': 'oklch(98.2% 0.0144 155.826)',   // 原彩度 0.018
  '--color-green-400': 'oklch(79.2% 0.167 151.711)',   // 原彩度 0.209
  '--color-green-500': 'oklch(72.3% 0.175 149.579)',   // 原彩度 0.219
  '--color-green-600': 'oklch(62.7% 0.155 149.214)',   // 原彩度 0.194
  '--color-green-900': 'oklch(39.3% 0.076 152.535)',   // 原彩度 0.095
  '--color-red-50': 'oklch(97.1% 0.0104 17.38)',       // 原彩度 0.013
  '--color-red-400': 'oklch(70.4% 0.153 22.216)',      // 原彩度 0.191
  '--color-red-500': 'oklch(63.7% 0.19 25.331)',       // 原彩度 0.237
  '--color-red-600': 'oklch(57.7% 0.196 27.325)',      // 原彩度 0.245
  '--color-red-900': 'oklch(39.6% 0.113 25.723)',      // 原彩度 0.141
  '--color-amber-500': 'oklch(76.9% 0.15 70.08)',      // 原彩度 0.188
  '--color-amber-600': 'oklch(66.6% 0.143 58.318)',    // 原彩度 0.179
  '--color-orange-400': 'oklch(75% 0.146 55.934)',     // 原彩度 0.183
  '--color-orange-500': 'oklch(70.5% 0.17 47.604)',    // 原彩度 0.213
  '--color-purple-500': 'oklch(62.7% 0.212 303.9)',    // 原彩度 0.265
} as CSSProperties;
