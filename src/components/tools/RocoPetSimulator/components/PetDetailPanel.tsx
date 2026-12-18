'use client';

import { localPetIcon, localTalentIcon } from '../localIcons';
import React, { useEffect, useRef, useState } from 'react';
import {
  BadgeCheck,
  BadgeX,
  BookOpen,
  Calculator,
  Check,
  ExternalLink,
  ImageOff,
  IdCard,
  Info,
  MoreHorizontal,
  Palette,
  Plus,
  ShieldBan,
  ShieldOff,
  Sparkles,
  Swords,
  ZoomIn,
} from 'lucide-react';
import Modal from '@/components/ui/Modal';
import { getPetById, skinPets, getPetTalents, talentData, type Pet } from '@/data/rocoPets';
import { getPetAnalysisText, getPetAnalysisUrl, getPetForumLink, getPetAnalysisSource, type PetAnalysisSource } from '@/data/rocoForumData';
import { getPetStats } from '@/data/rocoPetStats';
import { parsePetAnalysis, type ParsedAnalysis, type ParsedSkill } from '../analysis';
import { getPetAttributes } from '@/data/rocoPetAttributes';
import { getPetIconUrl, getTalentIconUrl, getAttributeIconUrl, getSkillAttribute } from '../petAssets';
import StatsCalculatorModal from './StatsCalculatorModal';
import type { ContextMenuContext, MagicColorSet, PetDetailTab } from '../types';

interface PetDetailPanelProps {
  pet: Pet | null;
  isDark: boolean;
  magicColor?: MagicColorSet;
  tab: PetDetailTab;
  onTabChange: (tab: PetDetailTab) => void;
  isOwned: boolean;
  inLineup: boolean;
  isBanned: boolean;
  isOfficialBanned: boolean;
  selectedSkinIndex?: number;
  selectedTalentId?: number;
  highlightKey?: string;
  searchQuery?: string;
  onAddToLineup: (petId: number) => void;
  onRemoveFromLineup: (petId: number) => void;
  onToggleBan: (petId: number) => void;
  onToggleOwnership: (petId: number) => void;
  onOpenSkin: (petId: number) => void;
  onOpenTalent: (petId: number) => void;
  onContextMenu: (e: React.MouseEvent, petId: number, context: ContextMenuContext) => void;
}

/** 转义正则元字符，便于把用户输入当作字面量拆分文本 */
function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

type StatusCategory = 'hard' | 'soft' | 'dot';

/** 异常状态关键词分类：硬控 / 软控 / 掉血异常 */
const STATUS_KEYWORDS: Array<{ word: string; category: StatusCategory }> = [
  { word: '睡眠', category: 'hard' },
  { word: '沉睡', category: 'hard' },
  { word: '恐惧', category: 'hard' },
  { word: '冰冻', category: 'hard' },
  { word: '麻醉', category: 'soft' },
  { word: '麻痹', category: 'soft' },
  { word: '迷惑', category: 'soft' },
  { word: '混乱', category: 'soft' },
  { word: '束缚', category: 'soft' },
  { word: '烧伤', category: 'dot' },
  { word: '寄生', category: 'dot' },
  { word: '中毒', category: 'dot' },
  { word: '剧毒', category: 'dot' },
  { word: '诅咒', category: 'dot' },
];

const STATUS_WORD_MAP = new Map(STATUS_KEYWORDS.map(item => [item.word, item.category]));

const STATUS_STYLES: Record<StatusCategory, { className: string; title: string }> = {
  hard: {
    className:
      'rounded bg-rose-500/15 px-0.5 font-semibold text-rose-600 dark:bg-rose-500/20 dark:text-rose-300',
    title: '硬控异常（睡眠 / 沉睡 / 冰冻 / 恐惧）',
  },
  soft: {
    className:
      'rounded bg-amber-500/15 px-0.5 font-semibold text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
    title: '软控异常（麻醉 / 麻痹 / 迷惑 / 混乱 / 束缚）',
  },
  dot: {
    className:
      'rounded bg-violet-500/15 px-0.5 font-semibold text-violet-600 dark:bg-violet-500/20 dark:text-violet-300',
    title: '掉血异常（烧伤 / 寄生 / 中毒 / 剧毒 / 诅咒）',
  },
};

const STATUS_KEYWORDS_BY_LENGTH = [...STATUS_KEYWORDS.map(item => item.word)].sort(
  (a, b) => b.length - a.length,
);

const highlightRegexCache = new Map<string, RegExp>();

function getHighlightRegex(query: string): RegExp {
  const cached = highlightRegexCache.get(query);
  if (cached) return cached;
  // 搜索词优先（保证搜索命中一定被 mark），其余按词长从长到短避免截断
  const tokens = [
    ...(query ? [query] : []),
    ...STATUS_KEYWORDS_BY_LENGTH,
  ].map(escapeRegExp);
  const regex = new RegExp(`(${tokens.join('|')})`, 'g');
  if (highlightRegexCache.size > 32) highlightRegexCache.clear();
  highlightRegexCache.set(query, regex);
  return regex;
}

/** 在文本中高亮搜索词，并给异常状态关键词上色；保留空白与换行排版 */
function HighlightText({ text, query }: { text: string; query?: string }) {
  const trimmed = query?.trim() ?? '';
  const parts = text.split(getHighlightRegex(trimmed));
  if (parts.length === 1) return <>{text}</>;
  return (
    <>
      {parts.map((part, index) => {
        if (!part) return null;
        if (trimmed && part === trimmed) {
          return (
            <mark
              key={index}
              className="rounded bg-amber-300/50 px-0.5 text-inherit dark:bg-amber-500/30"
            >
              {part}
            </mark>
          );
        }
        const category = STATUS_WORD_MAP.get(part);
        if (category) {
          const style = STATUS_STYLES[category];
          return (
            <span key={index} className={style.className} title={style.title}>
              {part}
            </span>
          );
        }
        return <React.Fragment key={index}>{part}</React.Fragment>;
      })}
    </>
  );
}

/** 高亮卡片冒泡到滚动容器时使用的 DOM id 前缀 */
const SKILL_CARD_ID_PREFIX = 'roco-skill-card-';
const TALENT_CARD_ID_PREFIX = 'roco-talent-card-';
function skillCardDomId(index: number): string {
  return `${SKILL_CARD_ID_PREFIX}${index}`;
}
function talentCardDomId(index: number): string {
  return `${TALENT_CARD_ID_PREFIX}${index}`;
}

/** 解析文本的段落排版：按正文统一排版（不做标题文本推断）。 */
function AnalysisBlocks({ blocks, query }: { blocks: string[]; query?: string }) {
  return (
    <div className="space-y-2.5">
      {blocks.map((block, index) => (
        <p key={index} className="whitespace-pre-wrap break-words text-[15px] leading-8 text-[var(--color-foreground)]">
          <HighlightText text={block} query={query} />
        </p>
      ))}
    </div>
  );
}

/** 属性图标：使用本地图标资源，标题显示属性名 */
function AttributeIcon({ attribute, className }: { attribute: string; className?: string }) {
  const url = getAttributeIconUrl(attribute);
  if (!url) return null;
  return (
    <img
      src={url}
      alt={`${attribute}属性`}
      title={`${attribute}属性`}
      loading="lazy"
      decoding="async"
      className={className}
    />
  );
}

/** 单个技能卡片：标题行 + 类型/威力/PP/先手值标签 + 效果段落 */
function SkillCard({
  skill,
  index,
  isHighlighted,
  cardId,
  searchQuery,
}: {
  skill: ParsedSkill;
  index: number;
  isHighlighted?: boolean;
  cardId?: string;
  searchQuery?: string;
}) {
  const attribute = getSkillAttribute(skill.category);
  const skillType = skill.category.match(/(物理|魔法|变化)$/)?.[1] ?? null;
  const attrPart = skill.category.replace(/(物理|魔法|变化)$/, '').trim();
  const attributeLabel = attribute ? `${attribute}系` : attrPart || skill.category;
  const skillTypeClass =
    skillType === '物理'
      ? 'border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400'
      : skillType === '魔法'
        ? 'border-violet-500/20 bg-violet-500/10 text-violet-600 dark:text-violet-400'
        : 'border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400';
  return (
    <section
      id={cardId}
      data-highlighted={isHighlighted ? 'true' : undefined}
      className={`overflow-hidden rounded-2xl border bg-[var(--color-card)]/70 shadow-[var(--shadow-card)] transition-shadow duration-200 ${
        isHighlighted
          ? 'border-[var(--color-primary)]/70 ring-2 ring-[var(--color-primary)]/50 ring-offset-2 ring-offset-[var(--color-card)] shadow-[var(--shadow-glow)]'
          : 'border-[var(--color-border)]'
      }`}
    >
      <header className="flex flex-wrap items-center gap-2 border-b border-[var(--color-border)] bg-[var(--color-muted)]/50 px-4 py-3 sm:px-5">
        <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg bg-[var(--color-primary)]/10 text-[11px] font-bold tabular-nums text-[var(--color-primary)]">
          {String(index).padStart(2, '0')}
        </span>
        <h4 className="text-base font-bold text-[var(--color-foreground)]">
          <HighlightText text={skill.name} query={searchQuery} />
        </h4>
        {skill.note && (
          <span className="text-xs text-[var(--color-muted-foreground)]">
            <HighlightText text={skill.note} query={searchQuery} />
          </span>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          <span
            className="inline-flex items-center gap-1 rounded-full bg-[var(--color-primary)]/10 px-2 py-0.5 text-[11px] font-medium text-[var(--color-primary)]"
            title={`技能属性：${attributeLabel}`}
          >
            {attribute && <AttributeIcon attribute={attribute} className="-my-0.5 h-4 w-4 object-contain" />}
            {attributeLabel}
          </span>
          {skillType && (
            <span
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${skillTypeClass}`}
              title={`技能类型：${skillType}`}
            >
              {skillType}
            </span>
          )}
          {skill.power && (
            <span className="rounded-full border border-orange-500/20 bg-orange-500/10 px-2 py-0.5 text-[11px] font-medium text-orange-600 dark:text-orange-400">
              威力 {skill.power}
            </span>
          )}
          <span className="rounded-full border border-[var(--color-border)] bg-[var(--color-card)] px-2 py-0.5 text-[11px] text-[var(--color-muted-foreground)]">
            PP {skill.pp}
          </span>
          <span className="rounded-full border border-[var(--color-border)] bg-[var(--color-card)] px-2 py-0.5 text-[11px] text-[var(--color-muted-foreground)]">
            先手 {skill.priority}
          </span>
        </div>
      </header>
      {/* 命中判定放到技能卡片最上方 */}
      {skill.accuracy && (
        <div
          className={`flex items-start gap-2 border-b border-[var(--color-border)] px-4 py-2.5 text-sm leading-6 sm:px-5 ${
            skill.accuracy.includes('非必中')
              ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
              : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          <span className="mt-0.5 flex-shrink-0 rounded bg-black/5 px-1.5 py-0.5 text-[11px] font-bold dark:bg-white/10">
            命中
          </span>
          <Info className="mt-1 h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" />
          <span className="whitespace-pre-wrap break-words font-medium">
            <HighlightText text={skill.accuracy} query={searchQuery} />
          </span>
        </div>
      )}
      <div className="px-4 py-4 sm:px-5">
        <AnalysisBlocks blocks={skill.blocks} query={searchQuery} />
      </div>
    </section>
  );
}

/** 血脉标题格式化：血脉：彻甲 -> 血脉 · 彻甲 */
function formatTalentTitle(title: string): string {
  if (title.startsWith('血脉：') || title.startsWith('血脉:')) {
    return `血脉 · ${title.slice(3).trim()}`;
  }
  return title;
}

/** 血脉标题 -> 本地 talentData 中的 id（兼容标题带注音括号） */
function resolveTalentId(title: string): number | undefined {
  if (title.startsWith('双血脉共有效果')) return undefined;
  const name = title.replace(/^血脉[：:]/, '').replace(/[（(].*$/, '').trim();
  return talentData.find(t => t.name === name)?.id;
}

/** 优先使用本地已有的血脉图标资源，加载失败再回退官方 CDN */
function TalentIcon({ talentId, className }: { talentId: number; className: string }) {
  const localUrl = localTalentIcon(talentId);
  const networkUrl = getTalentIconUrl(talentId);
  return (
    <img
      src={localUrl}
      alt="血脉图标"
      loading="lazy"
      decoding="async"
      onError={(e) => {
        const img = e.currentTarget;
        if (!img.dataset.fallback) {
          img.dataset.fallback = '1';
          img.src = networkUrl;
        }
      }}
      className={className}
    />
  );
}

/** 单条血脉卡片（含“双血脉共有效果”共有段落） */
function TalentCard({
  title,
  shared,
  blocks,
  talentId,
  sharedIcons,
  isHighlighted,
  cardId,
  searchQuery,
}: {
  title: string;
  shared: boolean;
  blocks: string[];
  talentId?: number;
  sharedIcons?: number[];
  isHighlighted?: boolean;
  cardId?: string;
  searchQuery?: string;
}) {
  return (
    <div
      id={cardId}
      data-highlighted={isHighlighted ? 'true' : undefined}
      className={`overflow-hidden rounded-2xl border shadow-[var(--shadow-card)] transition-shadow duration-200 ${
        isHighlighted
          ? 'border-[var(--color-primary)]/70 bg-purple-500/[0.06] ring-2 ring-[var(--color-primary)]/50 ring-offset-2 ring-offset-[var(--color-card)] shadow-[var(--shadow-glow)]'
          : 'border-purple-400/30 bg-purple-500/[0.04]'
      }`}
    >
      <header className="flex flex-wrap items-center gap-2.5 border-b border-purple-400/20 bg-purple-500/10 px-4 py-2.5 sm:px-5">
        {talentId !== undefined ? (
          <TalentIcon talentId={talentId} className="h-7 w-7 flex-shrink-0 rounded-lg object-cover" />
        ) : sharedIcons && sharedIcons.length > 0 ? (
          <div className="-space-x-1.5 flex flex-shrink-0">
            {sharedIcons.slice(0, 3).map(id => (
              <TalentIcon
                key={id}
                talentId={id}
                className="h-6 w-6 rounded-full bg-[var(--color-card)] object-cover ring-2 ring-[var(--color-card)]"
              />
            ))}
          </div>
        ) : null}
        <h4 className="text-[15px] font-bold text-purple-600 dark:text-purple-400">
          <HighlightText text={formatTalentTitle(title)} query={searchQuery} />
        </h4>
        {shared && (
          <span className="rounded-full bg-purple-500/15 px-2 py-0.5 text-[11px] font-medium text-purple-600 dark:text-purple-400">
            共有
          </span>
        )}
      </header>
      <div className="px-4 py-4 sm:px-5">
        <AnalysisBlocks blocks={blocks} query={searchQuery} />
      </div>
    </div>
  );
}

/** 解析内容头部：来源说明 + 论坛原帖链接 */
function AnalysisMeta({ label, analysisUrl, source }: { label: string; analysisUrl?: string; source?: PetAnalysisSource }) {
  const sourceLabel =
    source === 'miniapp'
      ? 'Roco攻略小程序'
      : source === 'merged'
        ? '洛克王国官方论坛 + Roco攻略小程序'
        : '洛克王国官方论坛';
  return (
    <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--color-border)]/60 bg-[var(--color-muted)]/30 px-3 py-2 text-xs text-[var(--color-muted-foreground)]">
      <span className="inline-flex items-center gap-1.5">
        <Info className="h-3.5 w-3.5 flex-shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
        {label}（来自{sourceLabel}）
      </span>
      {analysisUrl && (
        <a
          href={analysisUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex flex-shrink-0 items-center gap-1 font-medium text-[var(--color-primary)] transition-colors hover:brightness-105 hover:underline"
        >
          查看论坛原帖
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      )}
    </div>
  );
}

/** 血脉解析视图：仅展示该宠物拆出的各条血脉 */
function TalentAnalysisView({
  parsed,
  analysisUrl,
  analysisSource,
  highlightKey,
  searchQuery,
}: {
  parsed: ParsedAnalysis;
  analysisUrl?: string;
  analysisSource?: PetAnalysisSource;
  highlightKey?: string;
  searchQuery?: string;
}) {
  const talentCount = parsed.talents.filter(t => !t.shared).length || parsed.talents.length;
  const talentIcons = parsed.talents
    .map(t => (t.shared ? undefined : resolveTalentId(t.title)))
    .filter((id): id is number => typeof id === 'number');

  return (
    <div className="space-y-4">
      <AnalysisMeta
        label={`血脉解析${parsed.talents.length > 0 ? ` · 共 ${talentCount} 条血脉` : ''}`}
        analysisUrl={analysisUrl}
        source={analysisSource}
      />
      {parsed.talents.length > 0 ? (
        <div className="mx-auto max-w-4xl space-y-3">
          {parsed.talents.map((talent, index) => (
            <TalentCard
              key={`${talent.title}-${index}`}
              title={talent.title}
              shared={talent.shared}
              blocks={talent.blocks}
              talentId={talent.shared ? undefined : resolveTalentId(talent.title)}
              sharedIcons={talent.shared ? talentIcons : undefined}
              isHighlighted={!!highlightKey && talent.title === highlightKey}
              cardId={talentCardDomId(index)}
              searchQuery={searchQuery}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 py-16 text-center text-sm text-[var(--color-muted-foreground)]">
          <Sparkles className="h-8 w-8 opacity-50" aria-hidden="true" />
          <span>暂无该宠物的血脉解析</span>
        </div>
      )}
    </div>
  );
}

/** 技能解析视图：被动特性 + 每个技能独立卡片 */
function SkillAnalysisView({
  parsed,
  analysisUrl,
  analysisSource,
  highlightKey,
  searchQuery,
}: {
  parsed: ParsedAnalysis;
  analysisUrl?: string;
  analysisSource?: PetAnalysisSource;
  highlightKey?: string;
  searchQuery?: string;
}) {
  return (
    <div className="space-y-5">
      <AnalysisMeta
        label={`技能解析${parsed.skills.length > 0 ? ` · 共 ${parsed.skills.length} 个技能` : ''}`}
        analysisUrl={analysisUrl}
        source={analysisSource}
      />

      {/* 被动特性 / 其他被动效果 */}
      {parsed.intro.length > 0 && (
        <section className="mx-auto max-w-4xl rounded-2xl border border-[var(--color-border)] bg-[var(--color-muted)]/30 p-5 shadow-[var(--shadow-card)] sm:p-6">
          <h3 className="mb-3 inline-flex items-center gap-2 text-base font-bold text-[var(--color-primary)]">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            被动特性
          </h3>
          <AnalysisBlocks blocks={parsed.intro} query={searchQuery} />
        </section>
      )}

      {/* 技能解析（每个技能独立成卡） */}
      {parsed.skills.length > 0 ? (
        <section className="mx-auto max-w-4xl space-y-3">
          <h3 className="inline-flex items-center gap-2 text-base font-bold text-[var(--color-primary)]">
            <Swords className="h-4 w-4" aria-hidden="true" />
            技能解析
            <span className="ml-1 text-xs font-normal text-[var(--color-muted-foreground)]">
              共 {parsed.skills.length} 个技能
            </span>
          </h3>
          <div className="space-y-4">
            {parsed.skills.map((skill, index) => (
              <SkillCard
                key={`${skill.name}-${index}`}
                skill={skill}
                index={index + 1}
                isHighlighted={!!highlightKey && skill.name === highlightKey}
                cardId={skillCardDomId(index)}
                searchQuery={searchQuery}
              />
            ))}
          </div>
        </section>
      ) : (
        <div className="flex flex-col items-center gap-3 py-16 text-center text-sm text-[var(--color-muted-foreground)]">
          <BookOpen className="h-8 w-8 opacity-50" aria-hidden="true" />
          <span>暂无该宠物的技能解析</span>
        </div>
      )}

      {/* 尾部信息（上线时间等） */}
      {parsed.footer.length > 0 && (
        <div className="mx-auto max-w-4xl space-y-1 text-right text-xs text-[var(--color-muted-foreground)]">
          {parsed.footer.map((line, index) => (
            <p key={index}><HighlightText text={line} query={searchQuery} /></p>
          ))}
        </div>
      )}
    </div>
  );
}

/** 种族值：按资料卡的朴素两行表格样式展示（精力/物攻/物防/魔攻/魔防/速度） */
function PetStatsInline({ petId, onOpenCalc }: { petId: number; onOpenCalc: () => void }) {
  const stats = getPetStats(petId);
  if (!stats) return null;

  const items: Array<{ label: string; value: number }> = [
    { label: '精力', value: stats.hp },
    { label: '物攻', value: stats.atk },
    { label: '物防', value: stats.def },
    { label: '魔攻', value: stats.spAtk },
    { label: '魔防', value: stats.spDef },
    { label: '速度', value: stats.speed },
  ];

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <span className="shrink-0 rounded-md bg-[var(--color-muted)]/70 px-1.5 py-1 text-[11px] font-semibold tracking-wide text-[var(--color-muted-foreground)]">
        种族值
      </span>
      <div className="grid min-w-[240px] flex-1 grid-cols-6 gap-px overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-border)] text-center text-[11px]">
        {items.map(item => (
          <div key={item.label} className="bg-[var(--color-muted)]/70 px-1 py-1 font-medium text-[var(--color-muted-foreground)]">
            {item.label}
          </div>
        ))}
        {items.map(item => (
          <div key={`${item.label}-value`} className="bg-[var(--color-card)] px-1 py-1 font-semibold tabular-nums text-[var(--color-foreground)]">
            {item.value}
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={onOpenCalc}
        title="查看能力极限并计算自定义配置"
        className="ml-auto inline-flex h-7 flex-shrink-0 items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-2 text-[11px] font-semibold text-[var(--color-primary)] transition-all duration-150 hover:bg-[var(--color-primary)]/10 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
      >
        <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
        极限 / 计算
      </button>
    </div>
  );
}

export default function PetDetailPanel({
  pet,
  isDark,
  magicColor,
  tab,
  onTabChange,
  isOwned,
  inLineup,
  isBanned,
  isOfficialBanned,
  selectedSkinIndex,
  selectedTalentId,
  highlightKey,
  searchQuery,
  onAddToLineup,
  onRemoveFromLineup,
  onToggleBan,
  onToggleOwnership,
  onOpenSkin,
  onOpenTalent,
  onContextMenu,
}: PetDetailPanelProps) {
  const [zoomed, setZoomed] = useState(false);
  const [calcOpen, setCalcOpen] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // 切换宠物时关闭放大查看
  useEffect(() => {
    setZoomed(false);
    setCalcOpen(false);
  }, [pet?.id]);

  // 定位被搜索命中的技能/血脉卡片：只在详情内容区内滚动，避免带动整页滚动
  useEffect(() => {
    if (!highlightKey) return;
    const container = scrollAreaRef.current;
    if (!container) return;
    const target = container.querySelector<HTMLElement>('[data-highlighted="true"]');
    if (!target) return;
    const containerRect = container.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const delta = targetRect.top - containerRect.top - (containerRect.height - targetRect.height) / 2;
    container.scrollTo({ top: container.scrollTop + delta, behavior: 'smooth' });
  }, [highlightKey, tab, pet?.id]);

  if (!pet || !magicColor) {
    return (
      <div className="flex min-h-[60vh] flex-1 min-w-0 flex-col items-center justify-center gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)]/85 p-8 text-center shadow-[var(--shadow-card)] backdrop-blur-xl">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
          <IdCard className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="text-lg font-semibold text-[var(--color-foreground)]">选择一只宠物</p>
        <p className="text-sm text-[var(--color-muted-foreground)]">从左侧列表点击宠物即可查看资料卡与技能解析</p>
      </div>
    );
  }

  const imageId = pet.imageId || pet.id;
  const localIcon = localPetIcon(imageId);
  const link = getPetForumLink(pet.id);
  const cardUrl = link?.card;
  const cardSource = link?.cardSource;
  const hasCard = !!(cardUrl || cardSource);
  const analysisText = getPetAnalysisText(pet.id);
  const analysisUrl = getPetAnalysisUrl(pet.id);
  const analysisSource = getPetAnalysisSource(pet.id);
  const parsedAnalysis = analysisText ? parsePetAnalysis(analysisText, pet.name, link?.sectionNames) : undefined;
  const hasTalentTab = !!parsedAnalysis && parsedAnalysis.talents.length > 0;
  // 无血脉解析时自动隐藏该栏；若当前停留在已隐藏的血脉栏，则回退到资料卡
  const hiddenTab = tab === 'talent' && !hasTalentTab;
  const activeTab: PetDetailTab = hiddenTab ? 'card' : tab;
  const detailTabs: Array<{ key: PetDetailTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    ...(hasTalentTab ? [{ key: 'talent' as PetDetailTab, label: '血脉解析', icon: Sparkles }] : []),
    { key: 'analysis', label: '技能解析', icon: Swords },
    { key: 'card', label: '资料卡', icon: IdCard },
  ];

  const hasSkins = skinPets[pet.id] && skinPets[pet.id].length > 1;
  const petRaceStats = getPetStats(pet.id);
  const petTalents = getPetTalents(pet.id);
  const hasTalents = petTalents.length > 0;
  const petAttributeList = getPetAttributes(pet.id);
  const selectedSkinName = hasSkins ? skinPets[pet.id][selectedSkinIndex ?? 0] : undefined;
  const selectedTalentName = selectedTalentId && selectedTalentId !== 0
    ? talentData.find(t => t.id === selectedTalentId)?.name
    : undefined;

  /** 资料卡图片回退：本地图失败时切到官方论坛原图 */
  const handleCardImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (cardSource && img.src !== cardSource) img.src = cardSource;
  };

  return (
    <div className="flex flex-1 min-w-0 flex-col overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)]/85 shadow-[var(--shadow-card)] backdrop-blur-xl">
      {/* 宠物头部信息 */}
      <div
        className="relative overflow-hidden border-b border-[var(--color-border)] px-4 py-5 sm:px-6 sm:py-6"
        style={{
          background: `linear-gradient(135deg, color-mix(in srgb, ${magicColor.color} 14%, transparent), transparent 70%)`,
        }}
      >
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start">
          {/* 大头像 */}
          <div className="relative flex-shrink-0">
            <img
              src={getPetIconUrl(imageId)}
              alt={pet.name}
              onError={(e) => {
                const img = e.currentTarget;
                if (img.src !== localIcon) img.src = localIcon;
              }}
              className="h-24 w-24 rounded-2xl border-2 border-[var(--color-border)] object-cover shadow-[var(--shadow-card)] ring-4 ring-[var(--color-card)]/70"
            />
            <span className={`absolute -right-1.5 -top-1.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[var(--color-card)] text-xs font-bold shadow-lg ${magicColor.bg} ${magicColor.badge}`}>
              {pet.magic}
            </span>
          </div>

          {/* 名称 / 状态 / 元信息 / 操作，按层级自上而下分组 */}
          <div className="min-w-0 flex-1 space-y-3">
            {/* 1. 名称 + 状态标签 */}
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-extrabold tracking-tight text-[var(--color-foreground)] sm:text-[28px]">
                {pet.name}
              </h2>
              {(isOwned || inLineup || isBanned) && (
                <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-[var(--color-border)]/60 bg-[var(--color-card)]/60 px-1.5 py-1">
                  {isOwned && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-green-500/20 bg-green-500/10 px-2 py-0.5 text-[11px] font-semibold text-green-700 dark:text-green-400">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      已拥有
                    </span>
                  )}
                  {inLineup && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[var(--color-primary)]/25 bg-[var(--color-primary)]/10 px-2 py-0.5 text-[11px] font-semibold text-[var(--color-primary)]">
                      <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      已在阵容
                    </span>
                  )}
                  {isBanned && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-red-500/20 bg-red-500/10 px-2 py-0.5 text-[11px] font-semibold text-red-600 dark:text-red-400">
                      <ShieldBan className="h-3.5 w-3.5" aria-hidden="true" />
                      {isOfficialBanned ? '官方每周禁赛' : '已禁赛'}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* 2. 基础信息 chips：统一承载在一条浅色表面内 */}
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--color-border)]/50 bg-[var(--color-muted)]/40 p-1.5 text-xs text-[var(--color-muted-foreground)]">
              <span className="inline-flex items-center rounded-lg bg-[var(--color-card)]/80 px-2 py-1 font-medium shadow-sm">
                编号 #{pet.id}
              </span>
              <span className="inline-flex items-center rounded-lg bg-[var(--color-card)]/80 px-2 py-1 font-medium shadow-sm">
                魔力值 {pet.magic}
              </span>
              {petAttributeList.length > 0 && (
                <span className="inline-flex flex-wrap items-center gap-1">
                  {petAttributeList.map(attr => (
                    <span
                      key={attr}
                      className="inline-flex items-center gap-0.5 rounded-full bg-[var(--color-card)]/80 py-1 pl-0.5 pr-2 font-medium text-[var(--color-foreground)] shadow-sm"
                    >
                      <AttributeIcon attribute={attr} className="h-4 w-4 object-contain" />
                      {attr}
                    </span>
                  ))}
                </span>
              )}
              {hasSkins && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-card)]/80 px-2 py-1 font-medium shadow-sm">
                  <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                  外观 {skinPets[pet.id].length} 种
                </span>
              )}
              {hasTalents && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-card)]/80 px-2 py-1 font-medium shadow-sm">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  可选血脉 {petTalents.length} 种
                </span>
              )}
            </div>

            {/* 3. 种族值：独立分区，与元信息对齐 */}
            <div className="rounded-xl border border-[var(--color-border)]/50 bg-[var(--color-muted)]/25 px-2 py-2">
              <PetStatsInline petId={pet.id} onOpenCalc={() => setCalcOpen(true)} />
            </div>

            {/* 4. 操作按钮：主要操作与状态切换分组，尺寸统一 */}
            <div className="flex flex-wrap items-center gap-2 border-t border-[var(--color-border)]/60 pt-3">
              {/* 主要操作 */}
              <div className="flex flex-wrap items-center gap-2">
                {inLineup ? (
                  <button
                    type="button"
                    onClick={() => onRemoveFromLineup(pet.id)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-green-500/20 bg-green-500/10 px-3 text-xs font-semibold text-green-700 transition-all duration-150 hover:bg-green-500/15 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500/50 dark:text-green-400"
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                    移出阵容
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onAddToLineup(pet.id)}
                    disabled={isBanned}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-3 text-xs font-semibold text-[var(--color-primary-foreground)] shadow-[var(--shadow-glow)] transition-all duration-150 hover:brightness-105 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/50 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
                    title={isBanned ? '禁赛宠物无法加入阵容' : '加入阵容'}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    加入阵容
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onToggleBan(pet.id)}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${
                    isBanned
                      ? 'border-green-500/20 bg-green-500/10 text-green-700 hover:bg-green-500/15 dark:text-green-400'
                      : 'border-red-500/20 bg-red-500/10 text-red-600 hover:bg-red-500/15 dark:text-red-400'
                  }`}
                >
                  {isBanned ? <ShieldOff className="h-4 w-4" aria-hidden="true" /> : <ShieldBan className="h-4 w-4" aria-hidden="true" />}
                  {isBanned ? '移出禁赛' : '加入禁赛'}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleOwnership(pet.id)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--color-muted)] px-3 text-xs font-semibold text-[var(--color-foreground)] transition-all duration-150 hover:bg-[var(--color-accent)]/15 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
                >
                  {isOwned ? <BadgeX className="h-4 w-4" aria-hidden="true" /> : <BadgeCheck className="h-4 w-4" aria-hidden="true" />}
                  {isOwned ? '标记为未拥有' : '标记为已拥有'}
                </button>
              </div>

              <span className="hidden h-5 w-px bg-[var(--color-border)] sm:block" aria-hidden="true" />

              {/* 外观 / 血脉 / 更多 */}
              <div className="flex flex-wrap items-center gap-2">
                {hasSkins && (
                  <button
                    type="button"
                    onClick={() => onOpenSkin(pet.id)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 text-xs font-semibold text-amber-600 transition-all duration-150 hover:bg-amber-500/15 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/40 dark:text-amber-400"
                  >
                    <Palette className="h-4 w-4" aria-hidden="true" />
                    外观：{selectedSkinName || skinPets[pet.id][0]}
                  </button>
                )}
                {hasTalents && (
                  <button
                    type="button"
                    onClick={() => onOpenTalent(pet.id)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-purple-500/20 bg-purple-500/10 px-3 text-xs font-semibold text-purple-600 transition-all duration-150 hover:bg-purple-500/15 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500/40 dark:text-purple-400"
                  >
                    {selectedTalentId && selectedTalentId !== 0 && (
                      <TalentIcon talentId={selectedTalentId} className="h-4 w-4 rounded-full object-cover" />
                    )}
                    <span>血脉：{selectedTalentName || '未选择'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={(e) => onContextMenu(e, pet.id, 'list')}
                  aria-label="更多操作"
                  title="更多操作"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-muted)] text-[var(--color-muted-foreground)] transition-all duration-150 hover:bg-[var(--color-accent)]/15 hover:text-[var(--color-foreground)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
                >
                  <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 选项卡：分段控件 */}
      <div
        role="tablist"
        aria-label="宠物详情栏目"
        className="flex flex-shrink-0 gap-1 overflow-x-auto border-b border-[var(--color-border)] px-4 py-3 sm:px-6"
      >
        <div className="flex w-full min-w-max gap-1 rounded-xl bg-[var(--color-muted)]/60 p-1">
          {detailTabs.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onTabChange(item.key)}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/50 ${
                  isActive
                    ? 'bg-[var(--color-card)] text-[var(--color-primary)] shadow-sm'
                    : 'text-[var(--color-muted-foreground)] hover:bg-[var(--color-card)]/60 hover:text-[var(--color-foreground)]'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 内容区 */}
      <div ref={scrollAreaRef} className="min-h-[40vh] flex-1 overflow-y-auto p-4 sm:p-6">
        {activeTab === 'card' && (
          hasCard ? (
            <div className="mx-auto max-w-4xl space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-muted-foreground)]">
                <span className="inline-flex items-center gap-1.5">
                  <IdCard className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
                  宠物资料卡（图片来自洛克王国官方论坛）
                </span>
                {cardSource && (
                  <a
                    href={cardSource}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[var(--color-primary)] transition-colors hover:brightness-105 hover:underline"
                  >
                    查看原图
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
              <button
                type="button"
                onClick={() => setZoomed(true)}
                aria-label={`放大查看${pet.name}资料卡`}
                className="group relative block w-full overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-muted)]/40 shadow-[var(--shadow-card)] transition-all duration-200 hover:shadow-[var(--shadow-pop)]"
              >
                <img
                  src={cardUrl || cardSource || ''}
                  alt={`${pet.name} 资料卡`}
                  loading="lazy"
                  decoding="async"
                  onError={handleCardImageError}
                  className="mx-auto block h-auto w-full max-w-[720px]"
                />
                <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-slate-950/60 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg backdrop-blur-sm transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
                  <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                  点击放大
                </span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 py-16 text-center text-sm text-[var(--color-muted-foreground)]">
              <ImageOff className="h-8 w-8 opacity-50" aria-hidden="true" />
              <span>暂无该宠物的资料卡</span>
            </div>
          )
        )}

        {activeTab === 'talent' && hasTalentTab && parsedAnalysis && (
          <TalentAnalysisView
            parsed={parsedAnalysis}
            analysisUrl={analysisUrl}
            analysisSource={analysisSource}
            highlightKey={highlightKey}
            searchQuery={searchQuery}
          />
        )}

        {activeTab === 'analysis' && (
          parsedAnalysis ? (
            <SkillAnalysisView
              parsed={parsedAnalysis}
              analysisUrl={analysisUrl}
              analysisSource={analysisSource}
              highlightKey={highlightKey}
              searchQuery={searchQuery}
            />
          ) : (
            <div className="flex flex-col items-center gap-3 py-16 text-center text-sm text-[var(--color-muted-foreground)]">
              <BookOpen className="h-8 w-8 opacity-50" aria-hidden="true" />
              <span>暂无该宠物的技能解析</span>
            </div>
          )
        )}
      </div>

      {/* 资料卡放大查看：共享 Modal 外壳 */}
      <Modal
        open={zoomed}
        onClose={() => setZoomed(false)}
        title={`${pet.name} · 资料卡`}
        description="图片来自洛克王国官方论坛"
        icon={<IdCard className="h-5 w-5" aria-hidden="true" />}
        size="3xl"
        bodyClassName="bg-[var(--color-muted)]/30"
        footer={
          cardSource || cardUrl ? (
            <a
              href={cardSource || cardUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--color-muted)] px-3 text-xs font-semibold text-[var(--color-foreground)] transition-all duration-150 hover:bg-[var(--color-accent)]/15"
            >
              查看原图
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ) : undefined
        }
      >
        <div className="flex justify-center rounded-xl bg-[var(--color-muted)]/40 p-2">
          <img
            src={cardUrl || cardSource || ''}
            alt={`${pet.name} 资料卡`}
            loading="lazy"
            decoding="async"
            onError={handleCardImageError}
            className="mx-auto block h-auto w-full rounded-lg"
          />
        </div>
      </Modal>

      {/* 能力极限 & 计算器 */}
      {calcOpen && petRaceStats && (
        <StatsCalculatorModal
          key={pet.id}
          open={calcOpen}
          onClose={() => setCalcOpen(false)}
          petName={pet.name}
          raceStats={petRaceStats}
        />
      )}
    </div>
  );
}
