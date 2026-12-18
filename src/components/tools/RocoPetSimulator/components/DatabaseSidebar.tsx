'use client';

import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowDownUp,
  ArrowUp,
  Ban,
  Check,
  ChevronDown,
  Download,
  Eye,
  ListChecks,
  Search,
  X,
} from 'lucide-react';
import { isPetHidden, type Pet } from '@/data/rocoPets';
import { MAGIC_FILTERS } from '../constants';
import PetListRow from './PetListRow';
import type { MagicColorSet, OwnershipFilter, StatSort, StatSortKey } from '../types';

interface DatabaseSidebarProps {
  statSort: StatSort | null;
  sortedPets: Pet[] | null;
  onStatSortChange: (sort: StatSort | null) => void;
  searchQuery: string;
  magicFilter: string;
  ownershipFilter: OwnershipFilter;
  isBatchMode: boolean;
  showHiddenPets: boolean;
  filteredPetsByMagic: Record<number, Pet[]>;
  hasSearchResults: boolean;
  selectedPetId: number | null;
  allBannedPets: number[];
  activeOfficialBannedPets: number[];
  lineup: number[];
  selectedBatchPets: number[];
  selectedSkins: Record<number, number>;
  selectedTalents: Record<number, number>;
  showSkinButton: boolean;
  ownershipVersion: number;
  getMagicColor: (magic: number) => MagicColorSet;
  isOwned: (petId: number) => boolean;
  onSelectPet: (petId: number) => void;
  onSearchQueryChange: (value: string) => void;
  onMagicFilterChange: (value: string) => void;
  onToggleOwnershipFilter: (kind: 'owned' | 'unowned') => void;
  onToggleBatchMode: () => void;
  onOpenImportExport: () => void;
  onShowHiddenPetsChange: (show: boolean) => void;
  onToggleLineup: (petId: number) => void;
  onToggleBatchSelect: (petId: number) => void;
  onOpenSkin: (petId: number) => void;
  onContextMenu: (e: React.MouseEvent, petId: number, context: 'list' | 'banned' | 'lineup') => void;
  onOpenBannedPanel: () => void;
}

// ==================== 展示用样式常量（4px 栅格 / 发丝线 / 小圆角） ====================

// 筛选区的每一行：固定 2 字宽的纯文字行首标签 + 控件
const groupRow = 'flex min-w-0 items-center gap-2';
const rowLabel = 'w-8 flex-shrink-0 text-[11px] text-[var(--color-muted-foreground)]';

// chip 的统一外形；配色与左右内边距由各处拼接，避免同名工具类互相覆盖
const chipBase =
  'inline-flex h-6 items-center justify-center gap-1 rounded text-[11px] font-medium leading-none transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40';
// 未选中的壳：发丝边框 + 纸面底，悬停换浅底（文字色由各 chip 自行指定）
const chipShell =
  'border border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-muted)]';
// 常规未选中：次级文字，悬停转墨色
const chipIdleSkin = `${chipShell} text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]`;
const chipIdle = `${chipBase} px-2 ${chipIdleSkin}`;
// 通用选中态（已拥有 / 未拥有 / 批量）：实心主题色
const chipActive = `${chipBase} px-2 border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)]`;
// 排序按钮的选中态：主题色边框 + 浅底 + 墨色主题字
const chipSoftActive = `${chipBase} px-2 border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary-ink)]`;

// 纯文字链接（分组标题右侧的展开/收起、排序说明条内的操作）
const textLink =
  'rounded text-[11px] text-[var(--color-primary-ink)] transition-colors duration-150 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40';

// 20px 的图标小按钮（清空搜索、清除排序）
const iconButton =
  'flex h-5 w-5 flex-shrink-0 items-center justify-center rounded text-[var(--color-muted-foreground)] transition-colors duration-150 hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40';

// 次级按钮（h-7）：发丝边框 + 纸面底 + 墨色字
const secondaryButton =
  'inline-flex h-7 items-center justify-center gap-1 rounded border border-[var(--color-border)] bg-[var(--color-card)] px-2 text-xs font-medium text-[var(--color-foreground)] transition-colors duration-150 hover:bg-[var(--color-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40';

// 排序下拉的菜单项
const menuItem =
  'flex w-full items-center rounded px-2 py-1 text-left text-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40';
const menuItemIdle =
  'text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)]';
const menuItemActive = 'bg-[var(--color-muted)] text-[var(--color-foreground)]';

// 列表网格：窄屏 6 列，sm/md 借整行宽度铺到 8/10 列，lg 起回到侧栏宽度下的 6 列
const gridCols = 'grid grid-cols-6 gap-1 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-5 xl:grid-cols-6';

export default function DatabaseSidebar({
  statSort,
  sortedPets,
  onStatSortChange,
  searchQuery,
  magicFilter,
  ownershipFilter,
  isBatchMode,
  showHiddenPets,
  filteredPetsByMagic,
  hasSearchResults,
  selectedPetId,
  allBannedPets,
  activeOfficialBannedPets,
  lineup,
  selectedBatchPets,
  selectedSkins,
  selectedTalents,
  showSkinButton,
  ownershipVersion,
  getMagicColor,
  isOwned,
  onSelectPet,
  onSearchQueryChange,
  onMagicFilterChange,
  onToggleOwnershipFilter,
  onToggleBatchMode,
  onOpenImportExport,
  onShowHiddenPetsChange,
  onToggleLineup,
  onToggleBatchSelect,
  onOpenSkin,
  onContextMenu,
  onOpenBannedPanel,
}: DatabaseSidebarProps) {
  // ownershipVersion is passed through so parent-driven ownership recalculations stay observable.
  void ownershipVersion;

  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const isSearching = searchQuery.trim().length > 0;

  const sortedHiddenCount = sortedPets ? sortedPets.filter((pet) => isPetHidden(pet.id)).length : 0;
  const showHiddenInSorted = showHiddenPets || isSearching;
  const displayedSortedPets = sortedPets
    ? showHiddenInSorted
      ? sortedPets
      : sortedPets.filter((pet) => !isPetHidden(pet.id))
    : null;

  const statSortLabels: Record<StatSortKey, string> = {
    total: '总和',
    hp: '精力',
    atk: '物攻',
    def: '物防',
    spAtk: '魔攻',
    spDef: '魔防',
    speed: '速度',
  };
  const statSortKeys: StatSortKey[] = ['total', 'hp', 'atk', 'def', 'spAtk', 'spDef', 'speed'];

  const chooseSort = (key: StatSortKey) => {
    if (statSort?.key === key) {
      onStatSortChange({ key, direction: statSort.direction === 'desc' ? 'asc' : 'desc' });
    } else {
      onStatSortChange({ key, direction: 'desc' });
    }
    setSortMenuOpen(false);
  };

  const renderRow = (pet: Pet, isHiddenPet: boolean) => (
    <PetListRow
      key={`${isHiddenPet ? 'hidden' : 'list'}-${pet.id}`}
      pet={pet}
      magicColor={getMagicColor(pet.magic)}
      isSelected={selectedPetId === pet.id}
      isOwned={isOwned(pet.id)}
      inLineup={lineup.includes(pet.id)}
      isBanned={allBannedPets.includes(pet.id)}
      isOfficialBanned={activeOfficialBannedPets.includes(pet.id)}
      isHiddenPet={isHiddenPet}
      isBatchMode={isBatchMode}
      isBatchSelected={selectedBatchPets.includes(pet.id)}
      selectedSkinIndex={selectedSkins[pet.id]}
      selectedTalentId={selectedTalents[pet.id]}
      showSkinButton={showSkinButton}
      showStats={!!statSort}
      statSortKey={statSort?.key}
      onSelect={onSelectPet}
      onToggleLineup={onToggleLineup}
      onToggleBatchSelect={onToggleBatchSelect}
      onOpenSkin={onOpenSkin}
      onContextMenu={onContextMenu}
    />
  );

  // 侧栏：lg 及以上吸顶并占满视口高度，列表在自身内部独立滚动（不随整页滚动搬走）
  return (
    <aside
      aria-label="宠物数据库"
      className="flex w-full flex-shrink-0 flex-col overflow-hidden rounded-md border border-[var(--color-border)] bg-[var(--color-card)] max-h-[52vh] lg:sticky lg:top-3 lg:h-[calc(100vh-1.5rem)] lg:max-h-none lg:w-[300px] xl:w-[324px]"
    >
      {/* 筛选区：搜索 → 魔力 → 拥有 → 操作 → 排序，一行一个控件组 */}
      <div className="flex-shrink-0 space-y-1.5 border-b border-[var(--color-border)] p-2.5">
        {/* 搜索 */}
        <div className={groupRow}>
          <span className={rowLabel} aria-hidden="true">
            搜索
          </span>
          <div className="relative min-w-0 flex-1">
            <label htmlFor="pet-search" className="sr-only">
              搜索宠物名称或编号
            </label>
            <Search
              className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-muted-foreground)]"
              aria-hidden="true"
            />
            <input
              id="pet-search"
              type="text"
              role="searchbox"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              spellCheck={false}
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="搜索宠物名称或编号..."
              className="h-7 w-full rounded border border-[var(--color-border)] bg-[var(--color-card)] pl-7 pr-7 text-xs text-[var(--color-foreground)] transition-colors duration-150 placeholder:text-[var(--color-muted-foreground)] focus:border-[var(--color-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchQueryChange('')}
                className={`absolute right-1 top-1/2 -translate-y-1/2 ${iconButton}`}
                title="清空搜索"
                aria-label="清空搜索"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            ) : (
              <kbd
                className="pointer-events-none absolute right-1 top-1/2 flex h-4 min-w-4 -translate-y-1/2 items-center justify-center rounded-sm border border-[var(--color-border)] bg-[var(--color-muted)] px-1 text-[10px] text-[var(--color-muted-foreground)]"
                aria-hidden="true"
              >
                /
              </kbd>
            )}
          </div>
        </div>

        {/* 魔力筛选：标签压缩为数字，未选中时用 8px 色块标示该档魔力的颜色（“全部”不带） */}
        <fieldset className={groupRow}>
          <legend className="sr-only">魔力筛选</legend>
          <span className={rowLabel} aria-hidden="true">
            魔力
          </span>
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
            {MAGIC_FILTERS.map((filter) => {
              const active = magicFilter === filter.value;
              const isAll = filter.value === 'all';
              return (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => onMagicFilterChange(filter.value)}
                  aria-pressed={active}
                  aria-label={filter.label}
                  title={isAll ? '全部魔力' : `${filter.value} 魔力`}
                  className={`${chipBase} px-1.5 ${
                    active ? `${filter.color.light} ${filter.badge.light}` : chipIdleSkin
                  }`}
                >
                  {!active && !isAll && (
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 flex-shrink-0 rounded-[2px]"
                      style={{ backgroundColor: getMagicColor(Number(filter.value)).color }}
                    />
                  )}
                  {isAll ? '全部' : filter.value}
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* 拥有状态筛选 */}
        <div className={groupRow}>
          <span className={rowLabel} aria-hidden="true">
            拥有
          </span>
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => onToggleOwnershipFilter('owned')}
              aria-pressed={ownershipFilter === 'owned'}
              className={ownershipFilter === 'owned' ? chipActive : chipIdle}
              title={ownershipFilter === 'owned' ? '显示全部宠物' : '只显示已拥有的宠物'}
            >
              <Check className="h-3 w-3" aria-hidden="true" />
              已拥有
            </button>
            <button
              type="button"
              onClick={() => onToggleOwnershipFilter('unowned')}
              aria-pressed={ownershipFilter === 'unowned'}
              className={ownershipFilter === 'unowned' ? chipActive : chipIdle}
              title={ownershipFilter === 'unowned' ? '显示全部宠物' : '只显示未拥有的宠物'}
            >
              <X className="h-3 w-3" aria-hidden="true" />
              未拥有
            </button>
          </div>
        </div>

        {/* 操作：批量 / 导入导出 / 禁赛（禁赛仅用红色文字表达语义） */}
        <div className={groupRow}>
          <span className={rowLabel} aria-hidden="true">
            操作
          </span>
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={onToggleBatchMode}
              aria-pressed={isBatchMode}
              className={isBatchMode ? chipActive : chipIdle}
              title="批量选择宠物"
            >
              <ListChecks className="h-3 w-3" aria-hidden="true" />
              批量
            </button>
            <button type="button" onClick={onOpenImportExport} className={chipIdle} title="导入/导出宠物列表">
              <Download className="h-3 w-3" aria-hidden="true" />
              导入/导出
            </button>
            <button
              type="button"
              onClick={onOpenBannedPanel}
              className={`${chipBase} px-2 ${chipShell} text-red-600 dark:text-red-400`}
              title="查看/管理禁赛名单"
            >
              <Ban className="h-3 w-3" aria-hidden="true" />
              禁赛 <span className="tabular-nums">{allBannedPets.length}</span>
            </button>
          </div>
        </div>

        {/* 排序：按种族值，下拉选择字段 */}
        <div className={`${groupRow} relative`}>
          <span className={rowLabel} aria-hidden="true">
            排序
          </span>
          <button
            type="button"
            onClick={() => setSortMenuOpen((open) => !open)}
            aria-haspopup="listbox"
            aria-expanded={sortMenuOpen}
            className={`${statSort ? chipSoftActive : chipIdle} relative z-30 min-w-0 max-w-full`}
            title="按种族值排序"
          >
            <ArrowDownUp className="h-3 w-3 flex-shrink-0" aria-hidden="true" />
            {statSort ? (
              <span className="inline-flex items-center gap-1 tabular-nums">
                {statSortLabels[statSort.key]}
                {statSort.direction === 'desc' ? (
                  <ArrowDown className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <ArrowUp className="h-3 w-3" aria-hidden="true" />
                )}
              </span>
            ) : (
              '默认排序'
            )}
            <ChevronDown className="h-3 w-3 flex-shrink-0 opacity-60" aria-hidden="true" />
          </button>

          {sortMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-20"
                aria-hidden="true"
                onClick={() => setSortMenuOpen(false)}
              />
              {/* 下拉浮层：唯一保留投影的地方 */}
              <div
                role="listbox"
                aria-label="种族值排序方式"
                className="absolute right-0 top-full z-30 mt-1 w-36 rounded-md border border-[var(--color-border)] bg-[var(--color-card)] p-1 shadow-[var(--shadow-pop)]"
              >
                {statSortKeys.map((key) => {
                  const active = statSort?.key === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => chooseSort(key)}
                      className={`${menuItem} justify-between ${active ? menuItemActive : menuItemIdle}`}
                    >
                      <span>{statSortLabels[key]}</span>
                      {active &&
                        (statSort?.direction === 'asc' ? (
                          <ArrowUp className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <ArrowDown className="h-3 w-3" aria-hidden="true" />
                        ))}
                    </button>
                  );
                })}
                <div className="my-1 h-px bg-[var(--color-border)]" />
                <button
                  type="button"
                  role="option"
                  aria-selected={!statSort}
                  onClick={() => {
                    onStatSortChange(null);
                    setSortMenuOpen(false);
                  }}
                  className={`${menuItem} ${!statSort ? menuItemActive : menuItemIdle}`}
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                  默认排序
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* 宠物列表：侧栏内滚动 */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5" aria-label="宠物列表">
        {(
          isSearching && !hasSearchResults
        ) || (
          statSort && sortedPets && sortedPets.length === 0
        ) ? (
          <div className="py-10 text-center text-[var(--color-muted-foreground)]">
            <Search className="mx-auto mb-2 h-6 w-6 opacity-50" aria-hidden="true" />
            <p className="text-[13px]">未找到匹配的宠物</p>
            <p className="mt-1 text-xs">请尝试其他关键词</p>
          </div>
        ) : statSort && sortedPets && displayedSortedPets ? (
          <div className="space-y-2">
            {/* 排序说明条：吸顶的单行，说明当前排序与数量 */}
            <div className="sticky top-0 z-20 flex h-7 items-center gap-1.5 rounded border border-[var(--color-border)] bg-[var(--color-card)] px-2">
              <ArrowDownUp className="h-3.5 w-3.5 flex-shrink-0 text-[var(--color-primary-ink)]" aria-hidden="true" />
              <span className="truncate text-[11px] text-[var(--color-foreground)]">
                按 {statSortLabels[statSort.key]} {statSort.direction === 'desc' ? '降序' : '升序'}
                <span className="ml-1 tabular-nums text-[var(--color-muted-foreground)]">· {displayedSortedPets.length} 只</span>
              </span>
              <div className="ml-auto flex flex-shrink-0 items-center gap-1">
                {sortedHiddenCount > 0 && !isSearching && (
                  <button
                    type="button"
                    onClick={() => onShowHiddenPetsChange(!showHiddenPets)}
                    title={showHiddenPets ? '收起隐藏宠物' : '显示隐藏宠物'}
                    aria-pressed={showHiddenPets}
                    className={textLink}
                  >
                    {showHiddenPets ? (
                      '收起隐藏'
                    ) : (
                      <>
                        隐藏 <span className="tabular-nums">{sortedHiddenCount}</span>
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onStatSortChange(null)}
                  title="清除排序"
                  aria-label="清除排序"
                  className={iconButton}
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            </div>
            {displayedSortedPets.length === 0 ? (
              <div className="py-10 text-center text-xs text-[var(--color-muted-foreground)]">
                <p>匹配的 {sortedPets.length} 只宠物都在隐藏宠物中</p>
                <button type="button" onClick={() => onShowHiddenPetsChange(true)} className={`mt-2 ${secondaryButton}`}>
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  展开隐藏宠物
                </button>
              </div>
            ) : (
              <div className={gridCols}>
                {displayedSortedPets.map((pet) => renderRow(pet, isPetHidden(pet.id)))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {[5, 4, 3, 2, 1].map((magic) => {
              const magicPets = filteredPetsByMagic[magic] || [];
              const visiblePets = isSearching ? magicPets : magicPets.filter((p) => !isPetHidden(p.id));
              const hiddenMagicPets = !isSearching && magic === 1 ? magicPets.filter((p) => isPetHidden(p.id)) : [];

              if (visiblePets.length === 0 && hiddenMagicPets.length === 0) return null;

              const groupColor = getMagicColor(magic);
              return (
                <section key={magic} aria-label={`${magic} 魔力宠物`}>
                  {/* 分组标题：吸顶的一行；负外边距让纸面底与发丝线铺满列表内边距，滚动时内容从线下方穿过 */}
                  <div className="sticky top-0 z-20 -mx-1.5 flex h-6 items-center gap-1.5 border-b border-[var(--color-border)] bg-[var(--color-card)] px-2 text-[11px]">
                    <span
                      className={`h-2 w-2 flex-shrink-0 rounded-[2px] ${groupColor.bg}`}
                      aria-hidden="true"
                    />
                    <h3 className="font-semibold text-[var(--color-foreground)]">{magic} 魔力</h3>
                    <span className="tabular-nums text-[var(--color-muted-foreground)]">
                      {visiblePets.length}
                    </span>
                    {magic === 1 && hiddenMagicPets.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onShowHiddenPetsChange(!showHiddenPets)}
                        aria-expanded={showHiddenPets}
                        className={`${textLink} ml-auto`}
                      >
                        {showHiddenPets ? (
                          '收起隐藏宠物'
                        ) : (
                          <>
                            展开隐藏 (<span className="tabular-nums">{hiddenMagicPets.length}</span>)
                          </>
                        )}
                      </button>
                    )}
                  </div>
                  <div className={gridCols}>
                    {visiblePets.map((pet) => renderRow(pet, isPetHidden(pet.id)))}
                    {magic === 1 && showHiddenPets && hiddenMagicPets.map((pet) => renderRow(pet, true))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
