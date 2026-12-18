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
  EyeOff,
  Layers3,
  ListChecks,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { isPetHidden, type Pet } from '@/data/rocoPets';
import { getPetStats, getPetStatsTotal } from '@/data/rocoPetStats';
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

const chipBase =
  'inline-flex h-6 items-center justify-center gap-1 rounded-full px-2 text-[11px] font-medium leading-none transition-all duration-200 hover:brightness-105 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40';
const chipIdle =
  'bg-[var(--color-muted)] text-[var(--color-muted-foreground)] hover:bg-[var(--color-accent)]/20';

// 统一的小标签样式：图标 + 大写文字，作为每个控件组的行首提示。
const SortIcon = ArrowDownUp;
const groupLabel =
  'flex w-11 flex-shrink-0 items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-muted-foreground)]';
const groupRow = 'flex items-center gap-2';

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

  return (
    <aside
      aria-label="宠物数据库"
      className="flex max-h-[52vh] w-full flex-shrink-0 flex-col overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)]/70 shadow-[var(--shadow-card)] backdrop-blur-xl transition-colors lg:sticky lg:top-4 lg:h-[calc(100vh-2rem)] lg:max-h-none lg:w-[330px] xl:w-[360px]"
    >
      {/* 搜索与筛选（紧凑分组：搜索 → 筛选 → 操作 → 排序） */}
      <div className="flex-shrink-0 space-y-2 border-b border-[var(--color-border)] bg-[var(--color-card)]/60 p-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-foreground)]">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
            <Layers3 className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2>宠物数据库</h2>
        </div>

        {/* 搜索 */}
        <div className={groupRow}>
          <span className={groupLabel} aria-hidden="true">
            <Search className="h-3 w-3" />
            搜索
          </span>
          <div className="relative min-w-0 flex-1">
            <label htmlFor="pet-search" className="sr-only">
              搜索宠物名称或编号
            </label>
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-muted-foreground)]"
              aria-hidden="true"
            />
            <input
              id="pet-search"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="搜索宠物名称或编号..."
              className="h-8 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] pl-8 pr-8 text-xs text-[var(--color-foreground)] placeholder:text-[var(--color-muted-foreground)] transition-colors focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchQueryChange('')}
                className="absolute right-1 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--color-muted)] text-[var(--color-muted-foreground)] transition-colors hover:bg-[var(--color-accent)]/20 hover:text-[var(--color-foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
                title="清空搜索"
                aria-label="清空搜索"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <kbd
                className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-[var(--color-border)] bg-[var(--color-muted)] px-1 text-[10px] leading-4 text-[var(--color-muted-foreground)]"
                aria-hidden="true"
              >
                /
              </kbd>
            )}
          </div>
        </div>

        {/* 筛选：魔力 + 拥有状态 */}
        <div className="space-y-1.5 border-t border-[var(--color-border)]/70 pt-2">
          <fieldset className={groupRow}>
            <legend className="sr-only">魔力筛选</legend>
            <span className={groupLabel} aria-hidden="true">
              <Sparkles className="h-3 w-3" />
              魔力
            </span>
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
              {MAGIC_FILTERS.map((filter) => {
                const active = magicFilter === filter.value;
                return (
                  <button
                    key={filter.value}
                    type="button"
                    onClick={() => onMagicFilterChange(filter.value)}
                    aria-pressed={active}
                    className={`${chipBase} ${
                      active
                        ? `${filter.color.light} ${filter.badge.light} shadow-[var(--shadow-glow)]`
                        : chipIdle
                    }`}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <div className={groupRow}>
            <span className={groupLabel} aria-hidden="true">
              <SlidersHorizontal className="h-3 w-3" />
              拥有
            </span>
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => onToggleOwnershipFilter('owned')}
                aria-pressed={ownershipFilter === 'owned'}
                className={`${chipBase} ${
                  ownershipFilter === 'owned'
                    ? 'bg-green-500 text-white shadow-[var(--shadow-glow)]'
                    : chipIdle
                }`}
                title={ownershipFilter === 'owned' ? '显示全部宠物' : '只显示已拥有的宠物'}
              >
                <Check className="h-3 w-3" aria-hidden="true" />
                已拥有
              </button>
              <button
                type="button"
                onClick={() => onToggleOwnershipFilter('unowned')}
                aria-pressed={ownershipFilter === 'unowned'}
                className={`${chipBase} ${
                  ownershipFilter === 'unowned'
                    ? 'bg-red-500 text-white shadow-[var(--shadow-glow)]'
                    : chipIdle
                }`}
                title={ownershipFilter === 'unowned' ? '显示全部宠物' : '只显示未拥有的宠物'}
              >
                <X className="h-3 w-3" aria-hidden="true" />
                未拥有
              </button>
            </div>
          </div>
        </div>

        {/* 操作：批量 / 导入导出 / 禁赛 */}
        <div className={`${groupRow} border-t border-[var(--color-border)]/70 pt-2`}>
          <span className={groupLabel} aria-hidden="true">
            <ListChecks className="h-3 w-3" />
            操作
          </span>
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={onToggleBatchMode}
              aria-pressed={isBatchMode}
              className={`${chipBase} ${
                isBatchMode
                  ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)] shadow-[var(--shadow-glow)]'
                  : chipIdle
              }`}
              title="批量选择宠物"
            >
              <ListChecks className="h-3 w-3" aria-hidden="true" />
              批量
            </button>
            <button type="button" onClick={onOpenImportExport} className={`${chipBase} ${chipIdle}`} title="导入/导出宠物列表">
              <Download className="h-3 w-3" aria-hidden="true" />
              导入/导出
            </button>
            <button
              type="button"
              onClick={onOpenBannedPanel}
              className={`${chipBase} bg-red-500/10 text-red-500 hover:bg-red-500/20`}
              title="查看/管理禁赛名单"
            >
              <Ban className="h-3 w-3" aria-hidden="true" />
              禁赛 {allBannedPets.length}
            </button>
          </div>
        </div>

        {/* 排序 */}
        <div className={`${groupRow} relative border-t border-[var(--color-border)]/70 pt-2`}>
          <span className={groupLabel} aria-hidden="true">
            <SortIcon className="h-3 w-3" />
            排序
          </span>
          <button
            type="button"
            onClick={() => setSortMenuOpen((open) => !open)}
            aria-haspopup="listbox"
            aria-expanded={sortMenuOpen}
            className={`${chipBase} relative z-30 min-w-0 max-w-full ${statSort ? 'bg-[var(--color-primary)]/15 text-[var(--color-primary)]' : chipIdle}`}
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
              <div
                role="listbox"
                aria-label="种族值排序方式"
                className="absolute right-0 top-full z-30 mt-1 w-36 overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-1 shadow-[var(--shadow-pop)] backdrop-blur-xl"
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
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${
                        active
                          ? 'bg-[var(--color-primary)]/15 text-[var(--color-primary)]'
                          : 'text-[var(--color-foreground)] hover:bg-[var(--color-muted)]'
                      }`}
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
                  className={`flex w-full items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${
                    !statSort
                      ? 'bg-[var(--color-primary)]/15 text-[var(--color-primary)]'
                      : 'text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)]'
                  }`}
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                  默认排序
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* 宠物列表 */}
      <div className="min-h-0 flex-1 overflow-y-auto p-1.5" aria-label="宠物列表">
        {(
          isSearching && !hasSearchResults
        ) || (
          statSort && sortedPets && sortedPets.length === 0
        ) ? (
          <div className="py-12 text-center text-sm text-[var(--color-muted-foreground)]">
            <Search className="mx-auto mb-3 h-8 w-8 opacity-50" aria-hidden="true" />
            <p>未找到匹配的宠物</p>
            <p className="mt-1 text-xs">请尝试其他关键词</p>
          </div>
        ) : statSort && sortedPets && displayedSortedPets ? (
          <div className="space-y-2">
            <div className="sticky top-0 z-20 flex items-center gap-2 rounded-xl border border-[var(--color-border)]/70 bg-[var(--color-card)]/95 px-2.5 py-1.5 shadow-sm backdrop-blur-sm">
              <SortIcon className="h-3.5 w-3.5 flex-shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
              <span className="truncate text-[11px] font-medium text-[var(--color-foreground)]">
                按 {statSortLabels[statSort.key]} {statSort.direction === 'desc' ? '降序' : '升序'}
                <span className="ml-1 font-normal tabular-nums text-[var(--color-muted-foreground)]">· {displayedSortedPets.length} 只</span>
              </span>
              <div className="ml-auto flex flex-shrink-0 items-center gap-1">
                {sortedHiddenCount > 0 && !isSearching && (
                  <button
                    type="button"
                    onClick={() => onShowHiddenPetsChange(!showHiddenPets)}
                    title={showHiddenPets ? '收起隐藏宠物' : '显示隐藏宠物'}
                    aria-pressed={showHiddenPets}
                    className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary)]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
                  >
                    {showHiddenPets ? (
                      <EyeOff className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <Eye className="h-3 w-3" aria-hidden="true" />
                    )}
                    {showHiddenPets ? '收起隐藏' : `隐藏 ${sortedHiddenCount}`}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onStatSortChange(null)}
                  title="清除排序"
                  aria-label="清除排序"
                  className="inline-flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-[var(--color-muted-foreground)] transition-colors hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
            {displayedSortedPets.length === 0 ? (
              <div className="py-10 text-center text-xs text-[var(--color-muted-foreground)]">
                <p>匹配的 {sortedPets.length} 只宠物都在隐藏宠物中</p>
                <button
                  type="button"
                  onClick={() => onShowHiddenPetsChange(true)}
                  className="mt-2 inline-flex items-center gap-1 rounded-full bg-[var(--color-primary)]/10 px-2.5 py-1 text-[11px] font-medium text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary)]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
                >
                  <Eye className="h-3 w-3" aria-hidden="true" />
                  展开隐藏宠物
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-1 sm:grid-cols-5">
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
                  <div className="sticky top-0 z-20 flex items-center gap-2 rounded-lg bg-[var(--color-card)]/95 px-2 py-2 backdrop-blur-sm">
                    <span
                      className={`h-2 w-2 rounded-full ${groupColor.bg}`}
                      aria-hidden="true"
                    />
                    <h3 className={`text-xs font-bold ${groupColor.text}`}>{magic} 魔力</h3>
                    <span className="rounded-full bg-[var(--color-muted)] px-1.5 py-0.5 text-[10px] text-[var(--color-muted-foreground)]">
                      {visiblePets.length}
                    </span>
                    {magic === 1 && hiddenMagicPets.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onShowHiddenPetsChange(!showHiddenPets)}
                        aria-expanded={showHiddenPets}
                        className="ml-auto inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary)]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
                      >
                        {showHiddenPets ? (
                          <EyeOff className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <Eye className="h-3 w-3" aria-hidden="true" />
                        )}
                        {showHiddenPets ? '收起隐藏宠物' : `展开隐藏 (${hiddenMagicPets.length})`}
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-4 gap-1 sm:grid-cols-5">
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
