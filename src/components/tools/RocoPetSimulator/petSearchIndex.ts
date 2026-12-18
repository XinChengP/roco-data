/**
 * 宠物内容搜索索引：把技能解析 / 血脉解析文本预处理成可检索结构。
 * 名称 / 编号优先用轻量匹配；只有需要定位具体卡片时才解析长文本（按 petId 缓存）。
 */
import { getPetAnalysisText, getPetForumLink } from '@/data/rocoForumData';
import { parsePetAnalysis } from './analysis';

export type MatchTab = 'talent' | 'analysis';

/** 一处内容命中：用于定位到具体的技能 / 血脉卡片 */
export interface ContentMatch {
  tab: MatchTab;
  /** 技能名或血脉标题，传给详情面板做高亮 + 滚动 */
  key: string;
  /** 命中的原文片段（用于结果提示） */
  excerpt: string;
  /** 是否命中了技能/血脉内容（false 表示只命中名称/编号/被动） */
  isContent: boolean;
}

interface SearchEntry {
  /** 全量小写文本：名称 / 编号 / 技能 / 血脉 / 被动 */
  haystack: string;
  /** 技能条目 */
  skills: { name: string; text: string }[];
  /** 血脉条目 */
  talents: { title: string; text: string }[];
}

const entryCache = new Map<number, SearchEntry>();
const rawLowerCache = new Map<number, string>();

/** 原始解析正文的小写缓存（不做结构解析，用于快速判断是否命中） */
function getRawLower(petId: number): string {
  let text = rawLowerCache.get(petId);
  if (text === undefined) {
    text = (getPetAnalysisText(petId) ?? '').toLowerCase();
    rawLowerCache.set(petId, text);
  }
  return text;
}

function buildEntry(petId: number, petName: string): SearchEntry {
  const cached = entryCache.get(petId);
  if (cached) return cached;

  const text = getPetAnalysisText(petId);
  const parsed = text
    ? parsePetAnalysis(text, petName, getPetForumLink(petId)?.sectionNames)
    : undefined;

  const introText = parsed?.intro.join('\n') ?? '';
  const skills = (parsed?.skills ?? []).map(s => ({
    name: s.name,
    text: [
      s.name,
      s.category,
      s.accuracy ?? '',
      s.blocks.join('\n'),
    ].join('\n'),
  }));
  const talents = (parsed?.talents ?? []).map(t => ({
    title: t.title,
    text: [t.title, t.blocks.join('\n')].join('\n'),
  }));

  const parts = [petName, String(petId), introText];
  skills.forEach(s => parts.push(s.text));
  talents.forEach(t => parts.push(t.text));

  const entry: SearchEntry = {
    haystack: parts.join('\n').toLowerCase(),
    skills,
    talents,
  };
  entryCache.set(petId, entry);
  return entry;
}

function nameOrIdMatches(petId: number, petName: string, query: string): boolean {
  return petName.toLowerCase().includes(query) || String(petId).includes(query);
}

/** 宠物名称/编号/技能/血脉内容是否命中搜索词 */
export function petMatchesQuery(petId: number, petName: string, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (nameOrIdMatches(petId, petName, q)) return true;
  return getRawLower(petId).includes(q);
}

function excerptOf(text: string, q: string): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  const i = flat.toLowerCase().indexOf(q);
  if (i < 0) return flat.slice(0, 60);
  const start = Math.max(0, i - 18);
  const end = Math.min(flat.length, i + q.length + 28);
  return `${start > 0 ? '…' : ''}${flat.slice(start, end)}${end < flat.length ? '…' : ''}`;
}

/** 找到该宠物的第一处内容命中位置，用于自动切换标签并定位卡片 */
export function findContentMatch(petId: number, petName: string, query: string): ContentMatch | null {
  const q = query.toLowerCase().trim();
  if (!q) return null;

  const nameHit = nameOrIdMatches(petId, petName, q);
  const rawLower = getRawLower(petId);
  if (!rawLower.includes(q)) {
    return nameHit
      ? { tab: 'analysis', key: '', excerpt: petName, isContent: false }
      : null;
  }

  const entry = buildEntry(petId, petName);

  // 技能优先（用户搜技能名/效果最常见）
  for (const skill of entry.skills) {
    if (skill.text.toLowerCase().includes(q)) {
      return { tab: 'analysis', key: skill.name, excerpt: excerptOf(skill.text, q), isContent: true };
    }
  }
  for (const talent of entry.talents) {
    if (talent.text.toLowerCase().includes(q)) {
      return { tab: 'talent', key: talent.title, excerpt: excerptOf(talent.text, q), isContent: true };
    }
  }
  // 只命中被动/名称/编号等：不算技能/血脉内容命中
  if (entry.haystack.includes(q)) {
    return { tab: 'analysis', key: '', excerpt: excerptOf(entry.haystack, q), isContent: false };
  }
  return {
    tab: 'analysis',
    key: '',
    excerpt: excerptOf(getPetAnalysisText(petId) ?? '', q),
    isContent: false,
  };
}
