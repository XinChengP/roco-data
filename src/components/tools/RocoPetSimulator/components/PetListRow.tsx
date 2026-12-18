'use client';

import { localPetIcon, localTalentIcon } from '../localIcons';
import React from 'react';
import { Check, Minus, Palette, Plus, X } from 'lucide-react';
import { getPetIconUrlWithSkin, getTalentIconUrl } from '../petAssets';
import { getPetStats, getPetStatsTotal } from '@/data/rocoPetStats';
import { skinPets, type Pet } from '@/data/rocoPets';
import type { ContextMenuContext, MagicColorSet, StatSortKey } from '../types';

interface PetListRowProps {
  pet: Pet;
  magicColor: MagicColorSet;
  isSelected: boolean;
  isOwned: boolean;
  inLineup: boolean;
  isBanned: boolean;
  isOfficialBanned: boolean;
  isHiddenPet?: boolean;
  isBatchMode: boolean;
  isBatchSelected: boolean;
  selectedSkinIndex?: number;
  selectedTalentId?: number;
  showSkinButton: boolean;
  showStats?: boolean;
  statSortKey?: StatSortKey;
  onSelect: (petId: number) => void;
  onToggleLineup: (petId: number) => void;
  onToggleBatchSelect: (petId: number) => void;
  onOpenSkin: (petId: number) => void;
  onContextMenu: (e: React.MouseEvent, petId: number, context: ContextMenuContext) => void;
}

const statLabels: Record<Exclude<StatSortKey, 'total'>, string> = {
  hp: '精力',
  atk: '物攻',
  def: '物防',
  spAtk: '魔攻',
  spDef: '魔防',
  speed: '速度',
};

export default function PetListRow({
  pet,
  magicColor,
  isSelected,
  isOwned,
  inLineup,
  isBanned,
  isOfficialBanned,
  isHiddenPet = false,
  isBatchMode,
  isBatchSelected,
  selectedSkinIndex,
  selectedTalentId,
  showSkinButton,
  showStats = false,
  statSortKey = 'total',
  onSelect,
  onToggleLineup,
  onToggleBatchSelect,
  onOpenSkin,
  onContextMenu,
}: PetListRowProps) {
  const imageId = pet.imageId || pet.id;
  const networkUrl = getPetIconUrlWithSkin(imageId, pet.id, selectedSkinIndex, !!skinPets[pet.id]);
  const localUrl = localPetIcon(imageId);
  const hasSkins = skinPets[pet.id] && skinPets[pet.id].length > 1;
  const highlighted = isSelected || (isBatchMode && isBatchSelected);

  let statBadge: { label: string; value: number } | null = null;
  if (showStats) {
    if (statSortKey === 'total') {
      const total = getPetStatsTotal(pet.id);
      if (total !== undefined) statBadge = { label: '总和', value: total };
    } else {
      const stats = getPetStats(pet.id);
      if (stats) statBadge = { label: statLabels[statSortKey], value: stats[statSortKey] };
    }
  }

  // 禁赛：头像变灰压暗 + 左上角小角标（官方每周禁赛「禁」/ 手动禁赛「✕」），不挡头像中间的脸。
  // 左边缘竖条只表示其余状态：阵容 > 已拥有
  const statusDot = inLineup
    ? { className: 'bg-[var(--color-primary)]', title: '已在阵容' }
    : isOwned
    ? { className: 'bg-green-500', title: '已拥有' }
    : null;

  const handleClick = () => {
    if (isBatchMode) onToggleBatchSelect(pet.id);
    else onSelect(pet.id);
  };

  const stateLabel = [
    pet.name,
    isHiddenPet ? '隐藏' : '',
    isBanned ? (isOfficialBanned ? '官方禁赛' : '已禁赛') : '',
    inLineup ? '已在阵容' : '',
    isOwned ? '已拥有' : '',
  ].filter(Boolean).join('，');

  // 单元格：选中 / 批量选中 = 主题色浅底 + 底边 2px 实心选中条；未选中只有悬停浅底
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${stateLabel}，${isBatchMode ? (isBatchSelected ? '已选中，点击取消' : '点击选中') : '点击查看详情'}`}
      aria-pressed={isBatchMode ? isBatchSelected : undefined}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleClick();
        }
      }}
      onContextMenu={(e) => onContextMenu(e, pet.id, 'list')}
      className={`group relative isolate flex min-w-0 flex-col items-center gap-1 rounded px-0 py-1 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${
        highlighted
          ? 'bg-[var(--color-primary-soft)] shadow-[inset_0_-2px_0_var(--color-primary)]'
          : 'hover:bg-[var(--color-muted)]'
      }`}
    >
      {/* 批量选择复选框 */}
      {isBatchMode && (
        <span
          className={`absolute left-1 top-1 z-10 flex h-4 w-4 items-center justify-center rounded-sm border transition-colors duration-150 ${
            isBatchSelected
              ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
              : 'border-[var(--color-border)] bg-[var(--color-card)]'
          }`}
          aria-hidden="true"
        >
          {isBatchSelected && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
        </span>
      )}

      {/* 状态标记：贴左边缘的细竖条（阵容 > 已拥有），不占名字宽度 */}
      {statusDot && (
        <span
          className={`absolute bottom-1.5 left-0 top-1.5 w-[2px] rounded-full ${statusDot.className}`}
          title={statusDot.title}
          aria-hidden="true"
        />
      )}

      {/* 头像 */}
      <div className="relative w-full max-w-[48px]">
        <div className="relative aspect-square w-full">
          <img
            src={networkUrl}
            alt={pet.name}
            loading="lazy"
            decoding="async"
            onError={(e) => {
              const img = e.currentTarget;
              if (img.src !== localUrl) img.src = localUrl;
            }}
            className={`h-full w-full rounded border object-cover ${magicColor.border} ${
              isBanned ? 'grayscale opacity-60' : ''
            }`}
          />
          {/* 禁赛：头像已变灰压暗，这里只在左上角加小角标（官方每周禁赛「禁」/ 手动禁赛「✕」）；
              点击仍冒泡到格子，详情与资料卡照常查看 */}
          {isBanned && (
            <span
              className="absolute -left-1 -top-1 z-[5] flex h-[18px] min-w-[18px] items-center justify-center rounded-sm bg-red-500 px-0.5 text-[11px] font-bold leading-none text-white"
              title={isOfficialBanned ? '官方每周禁赛' : '已禁赛'}
            >
              {isOfficialBanned ? (
                '禁'
              ) : (
                <X className="h-2.5 w-2.5" strokeWidth={3} aria-hidden="true" />
              )}
            </span>
          )}
          {/* 魔力角标：右上角的方形小标 */}
          <span
            className={`absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-sm px-0.5 text-[10px] font-bold leading-none tabular-nums ${magicColor.bg} ${magicColor.badge}`}
            aria-label={`${pet.magic} 魔力`}
          >
            {pet.magic}
          </span>
          {/* 血脉标记 */}
          {selectedTalentId && selectedTalentId !== 0 && (
            <span
              className="absolute -bottom-1 left-0 flex h-4 w-4 items-center justify-center overflow-hidden rounded-sm border border-orange-400 bg-[var(--color-card)]"
              title="已选血脉"
            >
              <img
                src={localTalentIcon(selectedTalentId)}
                alt="血脉"
                loading="lazy"
                decoding="async"
                onError={(e) => {
                  const img = e.currentTarget;
                  if (!img.dataset.fallback) {
                    img.dataset.fallback = '1';
                    img.src = getTalentIconUrl(selectedTalentId);
                  }
                }}
                className="h-3 w-3 rounded-[2px] object-cover"
              />
            </span>
          )}
          {/* 外观切换（禁赛宠物的左上角让给禁赛角标，外观仍可在详情面板或右键菜单里切换） */}
          {hasSkins && showSkinButton && !isBanned && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenSkin(pet.id);
              }}
              onKeyDown={(e) => e.stopPropagation()}
              className="absolute -left-1 -top-1 z-10 flex h-4 w-4 items-center justify-center rounded-sm bg-orange-500 text-white transition-colors duration-150 hover:bg-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
              title="切换外观"
              aria-label={`切换外观：${pet.name}`}
            >
              <Palette className="h-2.5 w-2.5" strokeWidth={2.5} aria-hidden="true" />
            </button>
          )}
          {/* 快捷加入/移出阵容：右下角小方钮，已在阵容时为实心主题色 */}
          {!isBatchMode && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleLineup(pet.id);
              }}
              onKeyDown={(e) => e.stopPropagation()}
              title={inLineup ? '移出阵容' : '加入阵容'}
              aria-label={inLineup ? `移出阵容：${pet.name}` : `加入阵容：${pet.name}`}
              className={`absolute bottom-0 right-0 z-10 flex h-[18px] w-[18px] items-center justify-center rounded-sm opacity-70 transition-colors duration-150 group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${
                inLineup
                  ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                  : 'bg-[var(--color-card)] text-[var(--color-muted-foreground)] ring-1 ring-inset ring-[var(--color-border)] hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)]'
              }`}
            >
              {inLineup ? (
                <Minus className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
              ) : (
                <Plus className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* 名字（状态由左边缘竖条表示） */}
      <div className="flex w-full min-w-0 items-center justify-center">
        <span
          className={`min-w-0 truncate text-center text-[11px] leading-4 ${
            highlighted ? 'font-semibold text-[var(--color-primary-ink)]' : 'text-[var(--color-foreground)]'
          }`}
        >
          {pet.name}
        </span>
      </div>

      {/* 排序数值 */}
      {statBadge && (
        <span className="w-full truncate text-center text-[9px] tabular-nums leading-none text-[var(--color-muted-foreground)]">
          {statBadge.label} {statBadge.value}
        </span>
      )}
    </div>
  );
}
