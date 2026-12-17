'use client';

import { localPetIcon, localTalentIcon } from '../localIcons';
import React from 'react';
import { Check, Minus, Palette, Plus, ShieldBan } from 'lucide-react';
import { getPetIconUrlWithSkin, getTalentIconUrl, getAttributeIconUrl } from '../petAssets';
import { getPetAttributes } from '@/data/rocoPetAttributes';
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
      if (stats) {
        const labels: Record<Exclude<StatSortKey, 'total'>, string> = {
          hp: '精力',
          atk: '物攻',
          def: '物防',
          spAtk: '魔攻',
          spDef: '魔防',
          speed: '速度',
        };
        statBadge = { label: labels[statSortKey], value: stats[statSortKey] };
      }
    }
  }

  const handleClick = () => {
    if (isBatchMode) {
      onToggleBatchSelect(pet.id);
    } else {
      onSelect(pet.id);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${pet.name}，${isBatchMode ? (isBatchSelected ? '已选中，点击取消' : '点击选中') : isSelected ? '当前查看' : '点击查看详情'}`}
      aria-pressed={isBatchMode ? isBatchSelected : undefined}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleClick();
        }
      }}
      onContextMenu={(e) => onContextMenu(e, pet.id, 'list')}
      className={`group relative flex items-center gap-2 rounded-xl border px-1.5 py-1.5 transition-all duration-200 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${
        highlighted
          ? 'border-[var(--color-primary)]/60 bg-[var(--color-primary)]/10 shadow-[var(--shadow-glow)]'
          : 'border-transparent hover:border-[var(--color-border)] hover:bg-[var(--color-muted)]'
      }`}
    >
      {highlighted && (
        <span
          className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-[var(--color-primary)]"
          aria-hidden="true"
        />
      )}
      {/* 批量选择复选框 */}
      {isBatchMode && (
        <span
          className={`flex h-4 w-4 flex-shrink-0 items-center justify-center rounded border transition-colors ${
            isBatchSelected
              ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
              : 'border-[var(--color-border)] bg-[var(--color-card)]'
          }`}
          aria-hidden="true"
        >
          {isBatchSelected && <Check className="h-3 w-3" strokeWidth={3} />}
        </span>
      )}

      {/* 图标 + 魔力徽章 */}
      <div className="relative h-10 w-10 flex-shrink-0">
        <img
          src={networkUrl}
          alt={pet.name}
          loading="lazy"
          decoding="async"
          onError={(e) => {
            const img = e.currentTarget;
            if (img.src !== localUrl) img.src = localUrl;
          }}
          className={`h-10 w-10 rounded-lg object-cover ring-1 ring-inset ${magicColor.border}`}
        />
        <span
          className={`absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold ${magicColor.bg} ${magicColor.badge}`}
          aria-label={`${pet.magic} 魔力`}
        >
          {pet.magic}
        </span>
        {/* 已选血脉的图标标记（使用本地血脉图标资源） */}
        {selectedTalentId && selectedTalentId !== 0 && (
          <span
            className="absolute -bottom-1 -left-1 flex h-4 w-4 items-center justify-center overflow-hidden rounded-full border border-orange-400 bg-[var(--color-card)]"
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
              className="h-3 w-3 rounded-full object-cover"
            />
          </span>
        )}
        {hasSkins && showSkinButton && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenSkin(pet.id);
            }}
            onKeyDown={(e) => e.stopPropagation()}
            className="absolute -left-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-orange-500 text-white transition-colors hover:bg-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
            title="切换外观"
            aria-label={`切换外观：${pet.name}`}
          >
            <Palette className="h-2.5 w-2.5" strokeWidth={2.5} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* 名称与状态 */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span
            className={`truncate text-sm font-medium ${highlighted ? 'text-[var(--color-primary)]' : 'text-[var(--color-foreground)]'}`}
          >
            {pet.name}
          </span>
          {isOwned && (
            <span className="flex-shrink-0 rounded bg-green-500/15 px-1 text-[10px] font-medium text-green-600 dark:text-green-400">
              已有
            </span>
          )}
          {inLineup && (
            <span className="flex-shrink-0 rounded bg-green-500/15 px-1 text-[10px] font-medium text-green-600 dark:text-green-400">
              阵容
            </span>
          )}
          {isBanned && (
            <span className="inline-flex flex-shrink-0 items-center gap-0.5 rounded bg-red-500/15 px-1 text-[10px] font-medium text-red-500">
              <ShieldBan className="h-2.5 w-2.5" aria-hidden="true" />
              {isOfficialBanned ? '官方禁' : '禁'}
            </span>
          )}
        </div>
        <div className="mt-0.5 flex items-center gap-1 text-[10px] leading-tight text-[var(--color-muted-foreground)]">
          <span>
            #{pet.id}
            {isHiddenPet ? ' · 隐藏' : ''}
          </span>
          {getPetAttributes(pet.id).map((attr) => {
            const iconUrl = getAttributeIconUrl(attr);
            return iconUrl ? (
              <img
                key={attr}
                src={iconUrl}
                alt={`${attr}属性`}
                title={`${attr}属性`}
                loading="lazy"
                decoding="async"
                className="h-3.5 w-3.5 flex-shrink-0 object-contain"
              />
            ) : null;
          })}
          {statBadge && (
            <span className="ml-auto flex-shrink-0 rounded-md bg-[var(--color-muted)] px-1.5 py-px text-[10px] font-medium tabular-nums text-[var(--color-muted-foreground)] ring-1 ring-inset ring-[var(--color-border)]/60">
              {statBadge.label} {statBadge.value}
            </span>
          )}
        </div>
      </div>

      {/* 快捷加入/移出阵容 */}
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
          className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${
            inLineup
              ? 'bg-green-500 text-white hover:bg-green-600'
              : 'bg-[var(--color-muted)] text-[var(--color-muted-foreground)] hover:bg-[var(--color-primary)] hover:text-[var(--color-primary-foreground)]'
          }`}
        >
          {inLineup ? (
            <Minus className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
          ) : (
            <Plus className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
          )}
        </button>
      )}
    </div>
  );
}
