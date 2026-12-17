'use client';

import { localPetIcon, localTalentIcon } from '../localIcons';
import React from 'react';
import {
  Info,
  Maximize2,
  Palette,
  Plus,
  Trash2,
  TriangleAlert,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { getPetById, skinPets } from '@/data/rocoPets';
import { getPetIconUrlWithSkin, getTalentIconUrl } from '../petAssets';
import type { CustomPetInfo, MagicColorSet } from '../types';

interface LineupBarProps {
  isDark: boolean;
  lineup: number[];
  customPets: Record<number, CustomPetInfo>;
  selectedSkins: Record<number, number>;
  selectedTalents: Record<number, number>;
  totalMagic: number;
  showSkinButton: boolean;
  getMagicColor: (magic: number) => MagicColorSet;
  draggedIndex: number | null;
  dragOverIndex: number | null;
  onOpenExpanded: () => void;
  onOpenBatchLineup: () => void;
  onOpenCustomPet: () => void;
  onClearLineup: () => void;
  onToggleShowSkinButton: () => void;
  onOpenRules: () => void;
  onLineupCardClick: (petId: number) => void;
  onDragStart: (index: number) => void;
  onDragOver: (e: React.DragEvent, index: number) => void;
  onDrop: (e: React.DragEvent, dropIndex: number) => void;
  onDragEnd: () => void;
}

const buttonBase =
  'inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-all duration-200 hover:brightness-105 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 disabled:opacity-50';

export default function LineupBar({
  isDark,
  lineup,
  customPets,
  selectedSkins,
  selectedTalents,
  totalMagic,
  showSkinButton,
  getMagicColor,
  draggedIndex,
  dragOverIndex,
  onOpenExpanded,
  onOpenBatchLineup,
  onOpenCustomPet,
  onClearLineup,
  onToggleShowSkinButton,
  onOpenRules,
  onLineupCardClick,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: LineupBarProps) {
  const overLimit = totalMagic > 16;
  const magicPercent = Math.min(100, (totalMagic / 16) * 100);

  return (
    <section
      aria-label="当前阵容"
      className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)]/85 p-4 backdrop-blur-xl shadow-[var(--shadow-card)] transition-colors"
    >
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center">
        {/* 标题 + 魔力值 */}
        <div className="flex flex-shrink-0 flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
              <Users className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h3 className="flex items-center gap-2 whitespace-nowrap text-sm font-bold text-[var(--color-foreground)]">
                当前阵容
                <span className="inline-flex h-5 min-w-[34px] items-center justify-center rounded-full bg-[var(--color-primary-soft)] px-1.5 text-[11px] font-bold text-[var(--color-primary)]">
                  {lineup.length}/6
                </span>
              </h3>
              <p className="mt-0.5 text-[11px] text-[var(--color-muted-foreground)]">组建你的 6 只出战宠物</p>
            </div>
          </div>

          <div className="w-full min-w-[136px] sm:w-32">
            <div className="mb-1.5 flex items-center justify-between text-[11px]">
              <span className="text-[var(--color-muted-foreground)]">总魔力</span>
              <span className={`font-bold tabular-nums ${overLimit ? 'text-red-500' : 'text-[var(--color-primary)]'}`}>
                {totalMagic}/16
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="总魔力"
              aria-valuenow={totalMagic}
              aria-valuemin={0}
              aria-valuemax={16}
              className="h-1.5 overflow-hidden rounded-full bg-[var(--color-muted)]"
            >
              <div
                className={`h-full rounded-full transition-[width] duration-500 ease-out ${
                  overLimit
                    ? 'bg-gradient-to-r from-red-400 to-red-600'
                    : 'bg-gradient-to-r from-green-400 to-emerald-500'
                }`}
                style={{ width: `${magicPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* 6 个阵容槽位 */}
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2" aria-label="阵容槽位">
          {Array.from({ length: 6 }).map((_, index) => {
            const petId = lineup[index];
            if (petId === undefined) {
              return (
                <div
                  key={`empty-${index}`}
                  aria-label={`空槽位 ${index + 1}`}
                  className="group flex h-[52px] w-[52px] flex-shrink-0 flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--color-border)] transition-all duration-200 hover:border-[var(--color-primary)]/60 hover:bg-[var(--color-primary-soft)]/40"
                >
                  <span className="text-[10px] font-medium text-[var(--color-muted-foreground)] transition-colors group-hover:text-[var(--color-primary)]">
                    {index + 1}
                  </span>
                  <Plus className="mt-0.5 h-3 w-3 text-[var(--color-muted-foreground)] opacity-50 transition-opacity group-hover:opacity-100 group-hover:text-[var(--color-primary)]" aria-hidden="true" />
                </div>
              );
            }

            let pet = getPetById(petId);
            if (!pet) {
              const customPetInfo = customPets[petId];
              pet = {
                id: petId,
                name: customPetInfo?.name || `宠物#${petId}`,
                magic: customPetInfo?.magic || 1,
              };
            }

            const selectedTalentId = selectedTalents[pet.id];
            const skinIndex = selectedSkins[pet.id];
            const imageUrl = getPetIconUrlWithSkin(pet.imageId || pet.id, pet.id, skinIndex, !!skinPets[pet.id]);
            const localUrl = localPetIcon(pet.imageId || pet.id);
            const isDragged = draggedIndex === index;
            const isDragOver = dragOverIndex === index;
            const color = getMagicColor(pet.magic);

            return (
              <div
                key={`slot-${pet.id}`}
                role="button"
                tabIndex={0}
                draggable
                aria-label={`${pet.name}，${pet.magic} 魔力，点击移除，拖拽排序`}
                title={`${pet.name} · ${pet.magic}魔力（点击移除，拖拽排序）`}
                onDragStart={() => onDragStart(index)}
                onDragOver={(e) => onDragOver(e, index)}
                onDrop={(e) => onDrop(e, index)}
                onDragEnd={onDragEnd}
                onClick={() => onLineupCardClick(pet.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onLineupCardClick(pet.id);
                  }
                }}
                className={`group relative h-[52px] w-[52px] flex-shrink-0 cursor-grab rounded-xl transition-all duration-200 hover:z-10 hover:-translate-y-0.5 hover:scale-105 active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/50 ${
                  isDragged ? 'opacity-40' : ''
                } ${isDragOver ? 'ring-2 ring-[var(--color-primary)] ring-offset-2 ring-offset-[var(--color-card)]' : ''}`}
              >
                <img
                  src={imageUrl}
                  alt={pet.name}
                  draggable={false}
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (img.src !== localUrl) img.src = localUrl;
                  }}
                  className={`h-[52px] w-[52px] rounded-xl object-cover shadow-sm ring-2 ring-inset ${color.border}`}
                />
                <span
                  className={`absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-0.5 text-[11px] font-bold shadow-sm ${color.bg} ${color.badge}`}
                >
                  {pet.magic}
                </span>
                {selectedTalentId !== undefined && selectedTalentId !== 0 && (
                  <span className="absolute -bottom-1 -left-1 flex h-[18px] w-[18px] items-center justify-center overflow-hidden rounded-full border border-orange-400 bg-[var(--color-card)] shadow-sm">
                    <img
                      src={getTalentIconUrl(selectedTalentId)}
                      alt="血脉"
                      draggable={false}
                      onError={(e) => {
                        const img = e.currentTarget;
                        const talentLocal = localTalentIcon(selectedTalentId);
                        if (img.src !== talentLocal) img.src = talentLocal;
                      }}
                      className="h-3.5 w-3.5 rounded-full"
                    />
                  </span>
                )}
                <span
                  aria-hidden="true"
                  className="absolute inset-0 flex items-center justify-center rounded-xl bg-slate-950/45 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-white shadow-md">
                    <X className="h-3 w-3" aria-hidden="true" />
                  </span>
                </span>
              </div>
            );
          })}
          {lineup.length === 0 && (
            <p className="w-full pt-1 text-[11px] text-[var(--color-muted-foreground)]">
              从左侧宠物列表添加，或使用「批量添加」快速组建阵容
            </p>
          )}
        </div>

        {/* 操作按钮 */}
        <div className="flex flex-shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenExpanded}
            className={`${buttonBase} bg-[var(--color-primary)] text-[var(--color-primary-foreground)] shadow-[var(--shadow-glow)]`}
            title="放大查看阵容"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            放大
          </button>
          <button
            type="button"
            onClick={onOpenBatchLineup}
            className={`${buttonBase} border border-green-500/20 bg-green-500/10 text-green-700 hover:bg-green-500/15 dark:text-green-400`}
            title="批量添加阵容"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            批量添加
          </button>
          <span className="hidden h-5 w-px bg-[var(--color-border)] xl:block" aria-hidden="true" />
          <button
            type="button"
            onClick={onOpenCustomPet}
            className={`${buttonBase} bg-[var(--color-muted)] text-[var(--color-foreground)] hover:bg-[var(--color-accent)]/15`}
            title="添加自定义宠物"
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            自定义
          </button>
          <button
            type="button"
            onClick={onToggleShowSkinButton}
            aria-pressed={showSkinButton}
            className={`${buttonBase} ${
              showSkinButton
                ? 'border border-amber-500/25 bg-amber-500/15 text-amber-700 dark:text-amber-400'
                : 'bg-[var(--color-muted)] text-[var(--color-muted-foreground)] hover:bg-[var(--color-accent)]/15 hover:text-[var(--color-foreground)]'
            }`}
            title="在列表中显示外观切换按钮"
          >
            <Palette className="h-3.5 w-3.5" aria-hidden="true" />
            {showSkinButton ? '隐藏外观' : '显示外观'}
          </button>
          <button
            type="button"
            onClick={onOpenRules}
            className={`${buttonBase} bg-[var(--color-muted)] text-[var(--color-muted-foreground)] hover:bg-[var(--color-accent)]/15 hover:text-[var(--color-foreground)]`}
            title="查看互斥规则"
          >
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
            互斥规则
          </button>
          <button
            type="button"
            onClick={onClearLineup}
            className={`${buttonBase} border border-red-500/20 bg-red-500/10 text-red-600 hover:bg-red-500/15 dark:text-red-400`}
            title="清空阵容"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            清空
          </button>
        </div>
      </div>

      {overLimit && (
        <p
          role="status"
          className="mt-3 flex items-center gap-1.5 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400"
        >
          <TriangleAlert className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
          魔力值超限（上限 16）
        </p>
      )}
    </section>
  );
}
