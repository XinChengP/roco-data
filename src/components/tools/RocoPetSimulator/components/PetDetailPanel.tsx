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
import { getPetStats, getPetStatsTotal } from '@/data/rocoPetStats';
import { parsePetAnalysis, type ParsedAnalysis, type ParsedSkill } from '../analysis';
import { getPetAttributes, getAttributeInnateImmunities, sortStatuses } from '@/data/rocoPetAttributes';
import { petProfiles } from '@/data/rocoPetProfiles';
import { getPetIconUrlWithSkin, getTalentIconUrl, getAttributeIconUrl, getSkillAttribute } from '../petAssets';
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
  /** 在资料卡档案中直接切换外观 / 血脉（不弹窗） */
  onSelectSkin: (petId: number, skinIndex: number) => void;
  onSelectTalent: (petId: number, talentId: number) => void;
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

/** 键盘聚焦环：各按钮 / 选项卡统一使用 */
const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/50';

/** 描边按钮：发丝边框 + 纸面底 + 墨色字，悬停换浅底 */
const OUTLINE_BUTTON = `inline-flex items-center gap-1 rounded border border-[var(--color-border)] bg-[var(--color-card)] font-medium text-[var(--color-foreground)] transition-colors duration-150 hover:bg-[var(--color-muted)] ${FOCUS_RING}`;
/** 次级按钮（h-7）：头部操作组、“极限 / 计算”等 */
const OUTLINE_BUTTON_SM = `${OUTLINE_BUTTON} h-7 px-2.5 text-xs`;
/** 次级按钮（h-8）：弹窗底部的操作 */
const OUTLINE_BUTTON_MD = `${OUTLINE_BUTTON} h-8 px-3 text-xs`;

/** 内容区空状态：图标 + 一行文字，留白收紧 */
function EmptyHint({ icon: Icon, text }: { icon: React.ComponentType<{ className?: string }>; text: string }) {
  return (
    <div className="flex flex-col items-center gap-2 py-10 text-center text-[13px] text-[var(--color-muted-foreground)]">
      <Icon className="h-6 w-6 opacity-50" aria-hidden="true" />
      <span>{text}</span>
    </div>
  );
}

/** 解析文本的段落排版：按正文统一排版（不做标题文本推断），段落间距收紧。 */
function AnalysisBlocks({ blocks, query }: { blocks: string[]; query?: string }) {
  return (
    <div className="space-y-1.5">
      {blocks.map((block, index) => (
        <p key={index} className="whitespace-pre-wrap break-words text-[14px] leading-[26px] text-[var(--color-foreground)]">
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

/** 单个技能卡片：标题行（序号 / 技能名 / 注音 / 规格）+ 命中判定条 + 效果段落 */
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
  // 技能类型：只描边 + 同色文字，不铺底色
  const skillTypeClass =
    skillType === '物理'
      ? 'border-rose-500/40 text-rose-600 dark:text-rose-400'
      : skillType === '魔法'
        ? 'border-violet-500/40 text-violet-600 dark:text-violet-400'
        : 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400';
  const isNonMustHit = !!skill.accuracy?.includes('非必中');
  // 命中判定开头的「必中 / 非必中」已由结论词表达，正文中不再重复
  const accuracyDetail = skill.accuracy?.replace(/^\s*(?:非)?必中\s*[。，,；;：:]?\s*/, '') ?? '';
  // 威力 / PP / 先手：纯文字键值对（变化技能通常没有威力）
  const specPairs: Array<{ label: string; value: string }> = [
    ...(skill.power ? [{ label: '威力', value: skill.power }] : []),
    { label: 'PP', value: skill.pp },
    { label: '先手', value: skill.priority },
  ];
  return (
    <section
      id={cardId}
      data-highlighted={isHighlighted ? 'true' : undefined}
      className={`overflow-hidden rounded-md border bg-[var(--color-card)] transition-colors duration-150 ${
        isHighlighted
          ? 'border-[var(--color-primary)] ring-1 ring-[var(--color-primary)]'
          : 'border-[var(--color-border)]'
      }`}
    >
      <header className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-[var(--color-border)] bg-[var(--color-muted)] px-3 py-2">
        <span className="font-mono text-[11px] tabular-nums text-[var(--color-muted-foreground)]">
          {String(index).padStart(2, '0')}
        </span>
        <h4 className="text-[15px] font-semibold text-[var(--color-foreground)]">
          <HighlightText text={skill.name} query={searchQuery} />
        </h4>
        {skill.note && (
          <span className="min-w-0 text-xs text-[var(--color-muted-foreground)]">
            <HighlightText text={skill.note} query={searchQuery} />
          </span>
        )}
        {/* 规格区：属性 / 类型为描边小方标，数值为“muted 标签 + 墨色数值”的文字对 */}
        <div className="ml-auto flex flex-wrap items-center gap-x-2 gap-y-1">
          <span
            className="inline-flex h-5 items-center gap-1 rounded border border-[var(--color-border)] bg-[var(--color-card)] px-1.5 text-[11px] font-medium text-[var(--color-foreground)]"
            title={`技能属性：${attributeLabel}`}
          >
            {attribute && <AttributeIcon attribute={attribute} className="h-3.5 w-3.5 object-contain" />}
            {attributeLabel}
          </span>
          {skillType && (
            <span
              className={`inline-flex h-5 items-center rounded border px-1.5 text-[11px] font-medium ${skillTypeClass}`}
              title={`技能类型：${skillType}`}
            >
              {skillType}
            </span>
          )}
          <span className="inline-flex items-center gap-2">
            {specPairs.map((pair, pairIndex) => (
              <React.Fragment key={pair.label}>
                {pairIndex > 0 && (
                  <span className="h-3.5 w-px bg-[var(--color-border-strong)]" aria-hidden="true" />
                )}
                <span className="inline-flex items-baseline gap-1 whitespace-nowrap text-[11px] text-[var(--color-muted-foreground)]">
                  {pair.label}
                  <span className="text-[13px] font-semibold tabular-nums text-[var(--color-foreground)]">
                    {pair.value}
                  </span>
                </span>
              </React.Fragment>
            ))}
          </span>
        </div>
      </header>
      {/* 命中判定：置于技能最上方，左侧竖条 + 结论词区分必中 / 非必中 */}
      {skill.accuracy && (
        <div
          className={`flex items-start gap-2 border-b border-l-2 border-[var(--color-border)] px-3 py-2 text-[13px] leading-5 ${
            isNonMustHit
              ? 'border-l-amber-500 bg-amber-500/5 text-amber-700 dark:text-amber-300'
              : 'border-l-emerald-500 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          <span className="flex-shrink-0 font-semibold">{isNonMustHit ? '非必中' : '必中'}</span>
          {accuracyDetail && (
            <span className="min-w-0 whitespace-pre-wrap break-words">
              <HighlightText text={accuracyDetail} query={searchQuery} />
            </span>
          )}
        </div>
      )}
      <div className="px-3 py-2.5">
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
      className={`overflow-hidden rounded-md border bg-[var(--color-card)] transition-colors duration-150 ${
        isHighlighted
          ? 'border-[var(--color-primary)] ring-1 ring-[var(--color-primary)]'
          : 'border-[var(--color-border)]'
      }`}
    >
      <header className="flex flex-wrap items-center gap-2 border-b border-[var(--color-border)] bg-[var(--color-muted)] px-3 py-2">
        {talentId !== undefined ? (
          <TalentIcon talentId={talentId} className="h-6 w-6 flex-shrink-0 rounded-sm object-cover" />
        ) : sharedIcons && sharedIcons.length > 0 ? (
          <div className="-space-x-1.5 flex flex-shrink-0">
            {sharedIcons.slice(0, 3).map(id => (
              <TalentIcon
                key={id}
                talentId={id}
                className="h-6 w-6 rounded-sm object-cover ring-1 ring-[var(--color-muted)]"
              />
            ))}
          </div>
        ) : null}
        <h4 className="text-[15px] font-semibold text-[var(--color-foreground)]">
          <HighlightText text={formatTalentTitle(title)} query={searchQuery} />
        </h4>
        {shared && (
          <span className="inline-flex h-5 items-center rounded border border-[var(--color-border)] bg-[var(--color-card)] px-1.5 text-[11px] font-medium text-[var(--color-muted-foreground)]">
            共有
          </span>
        )}
      </header>
      <div className="px-3 py-2.5">
        <AnalysisBlocks blocks={blocks} query={searchQuery} />
      </div>
    </div>
  );
}

/** 解析来源的可读名称（未标注来源时按官方论坛计） */
function getAnalysisSourceLabel(source?: PetAnalysisSource): string {
  if (source === 'miniapp') return 'Roco攻略小程序';
  if (source === 'merged') return '洛克王国官方论坛 + Roco攻略小程序';
  return '洛克王国官方论坛';
}

/** 解析内容头部：单行来源说明 + 论坛原帖链接 */
function AnalysisMeta({ label, analysisUrl, source }: { label: string; analysisUrl?: string; source?: PetAnalysisSource }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-muted-foreground)]">
      <span className="inline-flex items-center gap-1.5">
        <Info className="h-3.5 w-3.5 flex-shrink-0 text-[var(--color-primary-ink)]" aria-hidden="true" />
        {label}（来自{getAnalysisSourceLabel(source)}）
      </span>
      {analysisUrl && (
        <a
          href={analysisUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex flex-shrink-0 items-center gap-1 rounded text-[var(--color-primary-ink)] hover:underline ${FOCUS_RING}`}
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
  // 双血脉：共有效果单独占一行置顶，各血脉自有效果在其下左右分列（保留原索引供卡片 id / 高亮定位使用）
  const indexedTalents = parsed.talents.map((talent, index) => ({ talent, index }));
  const sharedTalents = indexedTalents.filter(item => item.talent.shared);
  const ownTalents = indexedTalents.filter(item => !item.talent.shared);
  const talentIcons = ownTalents
    .map(item => resolveTalentId(item.talent.title))
    .filter((id): id is number => typeof id === 'number');

  return (
    <div className="space-y-3">
      <AnalysisMeta
        label={`血脉解析${parsed.talents.length > 0 ? ` · 共 ${talentCount} 条血脉` : ''}`}
        analysisUrl={analysisUrl}
        source={analysisSource}
      />
      {parsed.talents.length > 0 ? (
        <>
          {/* 双血脉共有效果：占满整行 */}
          {sharedTalents.map(({ talent, index }) => (
            <TalentCard
              key={`${talent.title}-${index}`}
              title={talent.title}
              shared
              blocks={talent.blocks}
              sharedIcons={talentIcons}
              isHighlighted={!!highlightKey && talent.title === highlightKey}
              cardId={talentCardDomId(index)}
              searchQuery={searchQuery}
            />
          ))}

          {/* 各血脉自有效果：两条及以上时左右分列 */}
          <div className={`grid gap-3 ${ownTalents.length > 1 ? 'grid-cols-1 @3xl:grid-cols-2' : 'grid-cols-1'}`}>
            {ownTalents.map(({ talent, index }) => (
              <TalentCard
                key={`${talent.title}-${index}`}
                title={talent.title}
                shared={false}
                blocks={talent.blocks}
                talentId={resolveTalentId(talent.title)}
                isHighlighted={!!highlightKey && talent.title === highlightKey}
                cardId={talentCardDomId(index)}
                searchQuery={searchQuery}
              />
            ))}
          </div>
        </>
      ) : (
        <EmptyHint icon={Sparkles} text="暂无该宠物的血脉解析" />
      )}
    </div>
  );
}

/** 技能解析视图：被动特性 + 每个技能独立卡片（容器足够宽时两栏） */
/** 解析“免疫A、B”形式的纯状态列表；不是纯列表（含其他说明）时返回 null */
function parseImmunityList(text: string): string[] | null {
  const match = text.trim().match(/^免疫(.+)$/);
  if (!match) return null;
  const items = match[1].split(/[、，,]/).map(item => item.trim());
  if (items.some(item => !item || /[\s。；;：:]/.test(item))) return null;
  return items;
}

function SkillAnalysisView({
  parsed,
  analysisUrl,
  analysisSource,
  highlightKey,
  searchQuery,
  innateImmunities,
}: {
  parsed: ParsedAnalysis;
  analysisUrl?: string;
  analysisSource?: PetAnalysisSource;
  highlightKey?: string;
  searchQuery?: string;
  /** 系别自带的免疫异常，并入首行的“免疫A、B”列表 */
  innateImmunities: string[];
}) {
  // 免疫一行：宠物自身的“免疫A、B”与系别固有免疫合并，按固定顺序排列
  let immunityLine = innateImmunities.length > 0 ? `免疫${innateImmunities.join('、')}` : '';
  const introBlocks = parsed.intro
    .map((block, index) => {
      if (index !== 0) return block;
      const body = block.replace(/^被动特性[：:]\s*/, '');
      const list = parseImmunityList(body);
      if (!list) return body;
      immunityLine = `免疫${sortStatuses([...new Set([...list, ...innateImmunities])]).join('、')}`;
      return '';
    })
    .filter(Boolean);
  const passiveBlocks = immunityLine ? [immunityLine, ...introBlocks] : introBlocks;

  return (
    <div className="space-y-3">
      <AnalysisMeta
        label={`技能解析${parsed.skills.length > 0 ? ` · 共 ${parsed.skills.length} 个技能` : ''}`}
        analysisUrl={analysisUrl}
        source={analysisSource}
      />

      {/* 被动特性：免疫一行在前，其后是宠物自身的其余被动说明 */}
      {passiveBlocks.length > 0 && (
        <section className="rounded-md border border-[var(--color-border)] px-3 py-2.5">
          <h3 className="mb-1.5 flex items-center gap-1.5 text-[13px] font-semibold text-[var(--color-foreground)]">
            <Sparkles className="h-3.5 w-3.5 flex-shrink-0 text-[var(--color-primary-ink)]" aria-hidden="true" />
            被动特性
          </h3>
          <AnalysisBlocks blocks={passiveBlocks} query={searchQuery} />
        </section>
      )}

      {/* 技能解析（每个技能独立成卡；数量已在 AnalysisMeta 中说明，不再重复标题） */}
      {parsed.skills.length > 0 ? (
        <section className="grid grid-cols-1 gap-3 @3xl:grid-cols-2">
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
        </section>
      ) : (
        <EmptyHint icon={BookOpen} text="暂无该宠物的技能解析" />
      )}

      {/* 尾部信息（上线时间等） */}
      {parsed.footer.length > 0 && (
        <div className="space-y-0.5 text-right text-xs text-[var(--color-muted-foreground)]">
          {parsed.footer.map((line, index) => (
            <p key={index}><HighlightText text={line} query={searchQuery} /></p>
          ))}
        </div>
      )}
    </div>
  );
}

/** 种族值：发丝线网格（精力/物攻/物防/魔攻/魔防/速度 + 总和），末格为“极限 / 计算”入口；无数据时不渲染 */
function PetStatsInline({ petId, onOpenCalc }: { petId: number; onOpenCalc: () => void }) {
  const stats = getPetStats(petId);
  const total = getPetStatsTotal(petId);
  if (!stats || total === undefined) return null;

  const items: Array<{ label: string; value: number }> = [
    { label: '精力', value: stats.hp },
    { label: '物攻', value: stats.atk },
    { label: '物防', value: stats.def },
    { label: '魔攻', value: stats.spAtk },
    { label: '魔防', value: stats.spDef },
    { label: '速度', value: stats.speed },
  ];

  return (
    <div className="grid grid-cols-[repeat(7,minmax(0,1fr))_auto] overflow-hidden rounded-md border border-[var(--color-border)] bg-[var(--color-card)] text-center">
      {items.map(item => (
        <div key={item.label} className="min-w-0 border-r border-[var(--color-border)] px-2 py-1">
          <span className="block text-[11px] text-[var(--color-muted-foreground)]">{item.label}</span>
          <span className="block text-[15px] font-bold leading-5 tabular-nums text-[var(--color-foreground)]">
            {item.value}
          </span>
        </div>
      ))}
      <div className="min-w-0 border-r border-[var(--color-border)] px-2 py-1">
        <span className="block text-[11px] text-[var(--color-muted-foreground)]">总和</span>
        <span className="block text-[15px] font-bold leading-5 tabular-nums text-[var(--color-primary-ink)]">
          {total}
        </span>
      </div>
      <div className="flex items-center">
        <button
          type="button"
          onClick={onOpenCalc}
          title="查看能力极限并计算自定义配置"
          aria-label="极限 / 计算"
          className={`${OUTLINE_BUTTON_SM} m-1`}
        >
          <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
          {/* 窄屏只留图标，给 7 个数值格让出宽度 */}
          <span className="hidden sm:inline">极限 / 计算</span>
        </button>
      </div>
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
  onSelectSkin,
  onSelectTalent,
  onContextMenu,
}: PetDetailPanelProps) {
  const [zoomed, setZoomed] = useState(false);
  const [calcOpen, setCalcOpen] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // 切换宠物时关闭放大查看并回到页面顶部（整页滚动模式下避免停在上一只宠物的解析中段）
  useEffect(() => {
    setZoomed(false);
    setCalcOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pet?.id]);

  // 定位被搜索命中的技能/血脉卡片：随整页滚动把卡片带到视口中间
  useEffect(() => {
    if (!highlightKey) return;
    const container = scrollAreaRef.current;
    if (!container) return;
    const target = container.querySelector<HTMLElement>('[data-highlighted="true"]');
    if (!target) return;
    const targetRect = target.getBoundingClientRect();
    const delta = targetRect.top - (window.innerHeight - targetRect.height) / 2;
    window.scrollBy({ top: delta, behavior: 'smooth' });
  }, [highlightKey, tab, pet?.id]);

  if (!pet || !magicColor) {
    return (
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-md border border-[var(--color-border)] bg-[var(--color-card)] max-lg:min-h-[60vh]">
        <div className="flex flex-1 flex-col items-center justify-center gap-1 px-4 py-10 text-center">
          <IdCard className="mb-1 h-6 w-6 text-[var(--color-muted-foreground)] opacity-70" aria-hidden="true" />
          <p className="text-[13px] font-medium text-[var(--color-foreground)]">选择一只宠物</p>
          <p className="text-xs text-[var(--color-muted-foreground)]">从左侧列表点击宠物即可查看资料卡与技能解析</p>
        </div>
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
  // 无对应数据时隐藏栏目：无血脉解析隐藏「血脉解析」，无资料卡隐藏「资料卡」
  const detailTabs: Array<{ key: PetDetailTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    ...(hasTalentTab ? [{ key: 'talent' as PetDetailTab, label: '血脉解析', icon: Sparkles }] : []),
    { key: 'analysis', label: '技能解析', icon: Swords },
    ...(hasCard ? [{ key: 'card' as PetDetailTab, label: '资料卡', icon: IdCard }] : []),
  ];
  // 当前停留的栏目被隐藏时，回退到第一个可用栏目
  const activeTab: PetDetailTab = detailTabs.some(item => item.key === tab) ? tab : detailTabs[0]?.key ?? 'analysis';

  const hasSkins = skinPets[pet.id] && skinPets[pet.id].length > 1;
  const petRaceStats = getPetStats(pet.id);
  const statsTotal = getPetStatsTotal(pet.id);
  const petTalents = getPetTalents(pet.id);
  const hasTalents = petTalents.length > 0;
  const petAttributeList = getPetAttributes(pet.id);
  const profile = petProfiles[pet.id];
  const skillTotal = parsedAnalysis?.skills.length ?? 0;
  // 系别自带的免疫异常（如火系免疫烧伤）：并入被动特性的免疫一行和档案的免疫异常
  const innateImmunities = getAttributeInnateImmunities(petAttributeList);
  // 档案里的免疫异常：宠物自身 + 系别固有，去重并按固定顺序排列
  const immuneList = sortStatuses([...new Set([...(profile?.immune ?? []), ...innateImmunities])]);
  // 种族值最高项（精力 / 物攻 / 物防 / 魔攻 / 魔防 / 速度）
  const topStat = petRaceStats
    ? (
        [
          ['精力', petRaceStats.hp],
          ['物攻', petRaceStats.atk],
          ['物防', petRaceStats.def],
          ['魔攻', petRaceStats.spAtk],
          ['魔防', petRaceStats.spDef],
          ['速度', petRaceStats.speed],
        ] as Array<[string, number]>
      ).reduce<[string, number] | null>((best, current) => (!best || current[1] > best[1] ? current : best), null)
    : null;
  const selectedSkinName = hasSkins ? skinPets[pet.id][selectedSkinIndex ?? 0] : undefined;
  const selectedTalentName = selectedTalentId && selectedTalentId !== 0
    ? talentData.find(t => t.id === selectedTalentId)?.name
    : undefined;
  // 头部第二行的元信息项（渲染时以“·”分隔）
  const metaItems: React.ReactNode[] = [
    <span key="id" className="tabular-nums">编号 #{pet.id}</span>,
    <span key="magic" className="tabular-nums">{pet.magic} 魔力</span>,
    ...petAttributeList.map(attr => (
      <span key={attr} className="inline-flex items-center gap-1 text-[var(--color-foreground)]">
        <AttributeIcon attribute={attr} className="h-3.5 w-3.5 object-contain" />
        {attr}
      </span>
    )),
    ...(hasSkins ? [<span key="skins" className="tabular-nums">外观 {skinPets[pet.id].length} 种</span>] : []),
    ...(hasTalents ? [<span key="talents" className="tabular-nums">可选血脉 {petTalents.length} 种</span>] : []),
  ];

  /** 资料卡图片回退：本地图失败时切到官方论坛原图 */
  const handleCardImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (cardSource && img.src !== cardSource) img.src = cardSource;
  };

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-md border border-[var(--color-border)] bg-[var(--color-card)] max-lg:min-h-[60vh]">
      {/* 头部：行 1（头像 + 名称/元信息 + 操作）与行 2（种族值） */}
      <div className="flex flex-shrink-0 flex-col gap-2.5 border-b border-[var(--color-border)] px-4 pb-3 pt-3">
        {/* 行 1：窄屏时操作按钮组整体换到头像/信息下方 */}
        <div className="flex flex-wrap items-start gap-x-3 gap-y-2 sm:flex-nowrap">
          {/* 头像：1px 魔力值配色描边，右上角为魔力角标 */}
          <div className="relative flex-shrink-0">
            <img
              src={getPetIconUrlWithSkin(imageId, pet.id, selectedSkinIndex, !!skinPets[pet.id])}
              alt={pet.name}
              onError={(e) => {
                const img = e.currentTarget;
                if (img.src !== localIcon) img.src = localIcon;
              }}
              className={`h-14 w-14 rounded-md border object-cover ${magicColor.border}`}
            />
            <span
              className={`absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-sm px-0.5 text-[11px] font-bold tabular-nums ${magicColor.bg} ${magicColor.badge}`}
            >
              {pet.magic}
            </span>
          </div>

          {/* 名称 / 状态 / 元信息 */}
          <div className="min-w-0 flex-1 sm:min-w-48">
            <div className="flex min-h-7 flex-wrap items-center gap-x-2 gap-y-1">
              <h2 className="text-xl font-semibold leading-6 tracking-tight text-[var(--color-foreground)]">
                {pet.name}
              </h2>
              {isOwned && (
                <span className="inline-flex h-5 items-center gap-1 rounded border border-green-500/40 px-1.5 text-[11px] font-medium text-green-600 dark:text-green-400">
                  <Check className="h-3 w-3" aria-hidden="true" />
                  已拥有
                </span>
              )}
              {inLineup && (
                <span className="inline-flex h-5 items-center gap-1 rounded border border-[var(--color-primary)] px-1.5 text-[11px] font-medium text-[var(--color-primary-ink)]">
                  <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                  已在阵容
                </span>
              )}
              {isBanned && (
                <span className="inline-flex h-5 items-center gap-1 rounded border border-red-500/40 px-1.5 text-[11px] font-medium text-red-600 dark:text-red-400">
                  <ShieldBan className="h-3 w-3" aria-hidden="true" />
                  {isOfficialBanned ? '官方每周禁赛' : '已禁赛'}
                </span>
              )}
            </div>
            {/* 元信息：分隔符跟随前一项，换行时不会孤立在行首 */}
            <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[var(--color-muted-foreground)]">
              {metaItems.map((item, index) => (
                <span key={index} className="inline-flex items-center gap-1.5">
                  {item}
                  {index < metaItems.length - 1 && (
                    <span className="text-[var(--color-border-strong)]" aria-hidden="true">·</span>
                  )}
                </span>
              ))}
            </div>
          </div>

          {/* 操作按钮：仅“加入阵容”为实心主题色，其余统一描边；语义只用文字颜色表达 */}
          <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-1.5">
            {inLineup ? (
              <button
                type="button"
                onClick={() => onRemoveFromLineup(pet.id)}
                className={`${OUTLINE_BUTTON_SM} text-green-600 dark:text-green-400`}
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                移出阵容
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onAddToLineup(pet.id)}
                disabled={isBanned}
                className={`inline-flex h-7 items-center gap-1 rounded bg-[var(--color-primary)] px-2.5 text-xs font-medium text-[var(--color-primary-foreground)] transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_RING}`}
                title={isBanned ? '禁赛宠物无法加入阵容' : '加入阵容'}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                加入阵容
              </button>
            )}
            <button
              type="button"
              onClick={() => onToggleBan(pet.id)}
              className={`${OUTLINE_BUTTON_SM} ${
                isBanned ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
              }`}
            >
              {isBanned ? <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" /> : <ShieldBan className="h-3.5 w-3.5" aria-hidden="true" />}
              {isBanned ? '移出禁赛' : '加入禁赛'}
            </button>
            <button
              type="button"
              onClick={() => onToggleOwnership(pet.id)}
              className={OUTLINE_BUTTON_SM}
            >
              {isOwned ? <BadgeX className="h-3.5 w-3.5" aria-hidden="true" /> : <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />}
              {isOwned ? '标记为未拥有' : '标记为已拥有'}
            </button>
            {hasSkins && (
              <button
                type="button"
                onClick={() => onOpenSkin(pet.id)}
                className={OUTLINE_BUTTON_SM}
              >
                <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                外观：{selectedSkinName || skinPets[pet.id][0]}
              </button>
            )}
            {hasTalents && (
              <button
                type="button"
                onClick={() => onOpenTalent(pet.id)}
                className={OUTLINE_BUTTON_SM}
              >
                {selectedTalentId && selectedTalentId !== 0 && (
                  <TalentIcon talentId={selectedTalentId} className="h-3.5 w-3.5 flex-shrink-0 rounded-sm object-cover" />
                )}
                <span>血脉：{selectedTalentName || '未选择'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={(e) => onContextMenu(e, pet.id, 'list')}
              aria-label="更多操作"
              title="更多操作"
              className={OUTLINE_BUTTON_SM}
            >
              更多
              <MoreHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 行 2：种族值（无数据时整条不渲染） */}
        <PetStatsInline petId={pet.id} onOpenCalc={() => setCalcOpen(true)} />
      </div>

      {/* 选项卡：下划线式 */}
      <div className="flex flex-shrink-0 items-center gap-4 border-b border-[var(--color-border)] px-4">
        <div role="tablist" aria-label="宠物详情栏目" className="flex items-center gap-4">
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
                className={`-mb-px inline-flex flex-shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-0.5 py-2 text-[13px] font-medium transition-colors duration-150 ${FOCUS_RING} ${
                  isActive
                    ? 'border-[var(--color-primary)] text-[var(--color-primary-ink)]'
                    : 'border-transparent text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </div>
        <span className="ml-auto hidden whitespace-nowrap text-xs text-[var(--color-muted-foreground)] sm:inline">
          数据来自{getAnalysisSourceLabel(analysisSource)}
        </span>
      </div>

      {/* 内容区：随整页滚动自然撑开，容器查询供卡片区在 ≥768px 时切两栏 */}
      <div ref={scrollAreaRef} className="@container px-4 py-3">
        {activeTab === 'card' && (
          <div className="flex flex-col gap-4 @3xl:flex-row @3xl:items-start">
            {/* 左：资料卡图片（点击放大） */}
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              {hasCard ? (
                <>
                  <div className="flex items-center gap-1.5 text-xs text-[var(--color-muted-foreground)]">
                    <IdCard className="h-3.5 w-3.5 flex-shrink-0 text-[var(--color-primary-ink)]" aria-hidden="true" />
                    宠物资料卡 · 图片来自洛克王国官方论坛
                  </div>
                  <div className="rounded-md border border-[var(--color-border)] bg-[var(--color-muted)] p-1">
                    <button
                      type="button"
                      onClick={() => setZoomed(true)}
                      aria-label={`放大查看${pet.name}资料卡`}
                      className={`group relative block w-full overflow-hidden rounded-sm ${FOCUS_RING}`}
                    >
                      <img
                        src={cardUrl || cardSource || ''}
                        alt={`${pet.name} 资料卡`}
                        loading="lazy"
                        decoding="async"
                        onError={handleCardImageError}
                        className="block h-auto w-full"
                      />
                      <span className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-sm bg-slate-950/70 px-2 py-1 text-[11px] text-white opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100">
                        <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                        点击放大
                      </span>
                    </button>
                  </div>
                </>
              ) : (
                <EmptyHint icon={ImageOff} text="暂无该宠物的资料卡" />
              )}
            </div>

            {/* 右：档案（简介 + 基础信息 + 免疫 / 技能 + 可选血脉 / 外观 + 链接） */}
            <section aria-label="宠物档案" className="w-full shrink-0 @3xl:w-[272px] @5xl:w-[300px]">
              {profile?.intro && (
                <p className="mb-3 border-l-2 border-[var(--color-border-strong)] pl-2.5 text-[13px] leading-6 text-[var(--color-muted-foreground)]">
                  {profile.intro}
                </p>
              )}
              <dl className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)] text-[13px]">
                <div className="flex items-center justify-between gap-2 py-1.5">
                  <dt className="flex-shrink-0 text-[var(--color-muted-foreground)]">编号</dt>
                  <dd className="tabular-nums text-[var(--color-foreground)]">#{pet.id}</dd>
                </div>
                <div className="flex items-center justify-between gap-2 py-1.5">
                  <dt className="flex-shrink-0 text-[var(--color-muted-foreground)]">魔力值</dt>
                  <dd className="flex items-center gap-1.5 tabular-nums text-[var(--color-foreground)]">
                    <span className={`h-2 w-2 rounded-[2px] ${magicColor.bg}`} aria-hidden="true" />
                    {pet.magic}
                  </dd>
                </div>
                {petAttributeList.length > 0 && (
                  <div className="flex items-center justify-between gap-2 py-1.5">
                    <dt className="flex-shrink-0 text-[var(--color-muted-foreground)]">属性</dt>
                    <dd className="flex flex-wrap items-center justify-end gap-x-1.5 gap-y-0.5 text-[var(--color-foreground)]">
                      {petAttributeList.map(attr => (
                        <span key={attr} className="inline-flex items-center gap-1">
                          <AttributeIcon attribute={attr} className="h-3.5 w-3.5 object-contain" />
                          {attr}
                        </span>
                      ))}
                    </dd>
                  </div>
                )}
                {statsTotal !== undefined && (
                  <div className="flex items-center justify-between gap-2 py-1.5">
                    <dt className="flex-shrink-0 text-[var(--color-muted-foreground)]">种族值总和</dt>
                    <dd className="font-semibold tabular-nums text-[var(--color-primary-ink)]">{statsTotal}</dd>
                  </div>
                )}
                {topStat && (
                  <div className="flex items-center justify-between gap-2 py-1.5">
                    <dt className="flex-shrink-0 text-[var(--color-muted-foreground)]">最高种族值</dt>
                    <dd className="text-[var(--color-foreground)]">
                      {topStat[0]} <span className="font-semibold tabular-nums">{topStat[1]}</span>
                    </dd>
                  </div>
                )}
                {immuneList.length > 0 && (
                  <div className="flex items-baseline justify-between gap-3 py-1.5">
                    <dt className="flex-shrink-0 text-[var(--color-muted-foreground)]">免疫异常</dt>
                    <dd className="text-right text-[var(--color-foreground)]">{immuneList.join('、')}</dd>
                  </div>
                )}
                {parsedAnalysis && (
                  <div className="flex items-center justify-between gap-2 py-1.5">
                    <dt className="flex-shrink-0 text-[var(--color-muted-foreground)]">技能解析</dt>
                    <dd className="tabular-nums text-[var(--color-foreground)]">{skillTotal} 个技能</dd>
                  </div>
                )}
              </dl>

              {hasTalents && (
                <div className="mt-3">
                  <div className="text-xs font-semibold text-[var(--color-muted-foreground)]">
                    <span className="tabular-nums">可选血脉 · {petTalents.length}</span>
                  </div>
                  <div className="mt-1.5 grid grid-cols-2 gap-1">
                    {petTalents.map(id => {
                      const isSelected = id === selectedTalentId;
                      const name = talentData.find(t => t.id === id)?.name ?? `血脉#${id}`;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onSelectTalent(pet.id, id)}
                          aria-pressed={isSelected}
                          title={isSelected ? `当前血脉：${name}` : `点击切换血脉：${name}`}
                          className={`flex w-full items-center gap-1.5 rounded border px-1.5 py-1 text-left text-xs transition-colors duration-150 ${FOCUS_RING} ${
                            isSelected
                              ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary-ink)]'
                              : 'border-[var(--color-border)] text-[var(--color-foreground)] hover:bg-[var(--color-muted)]'
                          }`}
                        >
                          <TalentIcon talentId={id} className="h-4 w-4 flex-shrink-0 rounded-sm object-cover" />
                          <span className="truncate">{name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {hasSkins && (
                <div className="mt-3">
                  <div className="text-xs font-semibold text-[var(--color-muted-foreground)]">
                    <span className="tabular-nums">外观 · {skinPets[pet.id].length}</span>
                  </div>
                  <div className="mt-1.5 grid grid-cols-2 gap-1">
                    {skinPets[pet.id].map((skinName, skinIndex) => {
                      const isSelected = skinIndex === (selectedSkinIndex ?? 0);
                      return (
                        <button
                          key={skinName}
                          type="button"
                          onClick={() => onSelectSkin(pet.id, skinIndex)}
                          aria-pressed={isSelected}
                          title={isSelected ? `当前外观：${skinName}` : `点击切换外观：${skinName}`}
                          className={`flex w-full items-center gap-1.5 rounded border px-1.5 py-1 text-left text-xs transition-colors duration-150 ${FOCUS_RING} ${
                            isSelected
                              ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary-ink)]'
                              : 'border-[var(--color-border)] text-[var(--color-foreground)] hover:bg-[var(--color-muted)]'
                          }`}
                        >
                          <img
                            src={getPetIconUrlWithSkin(imageId, pet.id, skinIndex, true)}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            onError={(e) => {
                              const img = e.currentTarget;
                              if (img.src !== localIcon) img.src = localIcon;
                            }}
                            className="h-4 w-4 flex-shrink-0 rounded-sm border border-[var(--color-border)] object-cover"
                          />
                          <span className="truncate">{skinName}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {(cardSource || analysisUrl) && (
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  {cardSource && (
                    <a
                      href={cardSource}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-1 rounded text-xs text-[var(--color-primary-ink)] hover:underline ${FOCUS_RING}`}
                    >
                      查看论坛原图
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                  {analysisUrl && (
                    <a
                      href={analysisUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-1 rounded text-xs text-[var(--color-primary-ink)] hover:underline ${FOCUS_RING}`}
                    >
                      查看论坛原帖
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              )}
            </section>
          </div>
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
              innateImmunities={innateImmunities}
            />
          ) : (
            <EmptyHint icon={BookOpen} text="暂无该宠物的技能解析" />
          )
        )}
      </div>

      {/* 资料卡放大查看：共享 Modal 外壳。弹窗挂在 portal 下，需手动带上 roco-scope 作用域配色 */}
      <Modal
        open={zoomed}
        onClose={() => setZoomed(false)}
        title={`${pet.name} · 资料卡`}
        description="图片来自洛克王国官方论坛"
        icon={<IdCard className="h-5 w-5" aria-hidden="true" />}
        size="3xl"
        className="roco-scope rounded-md!"
        footer={
          cardSource || cardUrl ? (
            <a
              href={cardSource || cardUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={OUTLINE_BUTTON_MD}
            >
              查看原图
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ) : undefined
        }
      >
        <div className="flex justify-center rounded-md border border-[var(--color-border)] bg-[var(--color-muted)] p-1.5">
          <img
            src={cardUrl || cardSource || ''}
            alt={`${pet.name} 资料卡`}
            loading="lazy"
            decoding="async"
            onError={handleCardImageError}
            className="block h-auto w-full"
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
