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

// 统一的操作按钮外形：h-7、小圆角、发丝边框；底色与文字色由各按钮自行指定，避免同名工具类互相覆盖
const buttonBase =
  'inline-flex h-7 items-center justify-center gap-1 rounded border px-2 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 disabled:opacity-50';
// 常规态：纸面底 + 墨色字，悬停换浅底
const buttonIdle = `${buttonBase} border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-foreground)] hover:bg-[var(--color-muted)]`;
// 开启态（显示外观）：主题色边框 + 浅底 + 墨色主题字
const buttonOn = `${buttonBase} border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary-ink)]`;
// 危险操作（清空）：仅文字为红色
const buttonDanger = `${buttonBase} border-[var(--color-border)] bg-[var(--color-card)] text-red-600 hover:bg-[var(--color-muted)] dark:text-red-400`;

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
      className="rounded-md border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2"
    >
      {/* 单行工具条：标题 → 总魔力 → 6 个槽位（占满剩余宽度）→ 操作按钮（窄屏整体换行；sm 以下槽位独占一行） */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h3 className="flex-shrink-0 whitespace-nowrap text-[13px] font-semibold text-[var(--color-foreground)]">
          阵容 <span className="tabular-nums text-[var(--color-muted-foreground)]">{lineup.length}/6</span>
        </h3>

        {/* 总魔力：标签 + 数值 + 细进度条（超限时数值与填充条转红） */}
        <div className="flex flex-shrink-0 items-center gap-1.5">
          <span className="text-xs text-[var(--color-muted-foreground)]">总魔力</span>
          <span
            className={`text-xs font-bold tabular-nums ${
              overLimit ? 'text-red-600 dark:text-red-400' : 'text-[var(--color-foreground)]'
            }`}
          >
            {totalMagic}/16
          </span>
          <div
            role="progressbar"
            aria-label="总魔力"
            aria-valuenow={totalMagic}
            aria-valuemin={0}
            aria-valuemax={16}
            className="h-1 w-20 overflow-hidden rounded-sm bg-[var(--color-muted)]"
          >
            <div
              className={`h-full ${overLimit ? 'bg-red-500' : 'bg-[var(--color-primary)]'}`}
              style={{ width: `${magicPercent}%` }}
            />
          </div>
        </div>

        {/* 6 个阵容槽位：40×40，可拖拽排序，悬停显示移除 */}
        <div
          className="flex w-full flex-none flex-wrap items-center gap-1.5 sm:min-w-0 sm:w-auto sm:flex-1"
          aria-label="阵容槽位"
        >
          {Array.from({ length: 6 }).map((_, index) => {
            const petId = lineup[index];
            if (petId === undefined) {
              return (
                <div
                  key={`empty-${index}`}
                  aria-label={`空槽位 ${index + 1}`}
                  className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded border border-dashed border-[var(--color-border-strong)]"
                >
                  <span className="text-[10px] tabular-nums text-[var(--color-muted-foreground)]">
                    {index + 1}
                  </span>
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
                className={`group relative h-10 w-10 flex-shrink-0 cursor-grab rounded transition-colors duration-150 hover:z-10 active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${
                  isDragged ? 'opacity-40' : ''
                } ${isDragOver ? 'ring-2 ring-[var(--color-primary)]' : ''}`}
              >
                <img
                  src={imageUrl}
                  alt={pet.name}
                  draggable={false}
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (img.src !== localUrl) img.src = localUrl;
                  }}
                  className={`h-10 w-10 rounded border object-cover ${color.border}`}
                />
                {/* 魔力角标：右上角的方形小标 */}
                <span
                  className={`absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-sm px-0.5 text-[10px] font-bold leading-none tabular-nums ${color.bg} ${color.badge}`}
                >
                  {pet.magic}
                </span>
                {/* 血脉标记 */}
                {selectedTalentId !== undefined && selectedTalentId !== 0 && (
                  <span className="absolute -bottom-1 -left-1 flex h-4 w-4 items-center justify-center overflow-hidden rounded-sm border border-orange-400 bg-[var(--color-card)]">
                    <img
                      src={getTalentIconUrl(selectedTalentId)}
                      alt="血脉"
                      draggable={false}
                      onError={(e) => {
                        const img = e.currentTarget;
                        const talentLocal = localTalentIcon(selectedTalentId);
                        if (img.src !== talentLocal) img.src = talentLocal;
                      }}
                      className="h-3 w-3 rounded-[2px]"
                    />
                  </span>
                )}
                {/* 悬停遮罩：提示点击移除 */}
                <span
                  aria-hidden="true"
                  className="absolute inset-0 flex items-center justify-center rounded bg-slate-950/50 opacity-0 group-hover:opacity-100"
                >
                  <X className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                </span>
              </div>
            );
          })}
        </div>

        {/* 操作按钮：贴右对齐，放不下时整体换到下一行，窄屏时组内自行折行 */}
        <div className="ml-auto flex max-w-full flex-shrink-0 flex-wrap items-center gap-1.5">
          <button type="button" onClick={onOpenExpanded} className={buttonIdle} title="放大查看阵容">
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            放大
          </button>
          <button type="button" onClick={onOpenBatchLineup} className={buttonIdle} title="批量添加阵容">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            批量添加
          </button>
          <button type="button" onClick={onOpenCustomPet} className={buttonIdle} title="添加自定义宠物">
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            自定义
          </button>
          <button
            type="button"
            onClick={onToggleShowSkinButton}
            aria-pressed={showSkinButton}
            className={showSkinButton ? buttonOn : buttonIdle}
            title="在列表中显示外观切换按钮"
          >
            <Palette className="h-3.5 w-3.5" aria-hidden="true" />
            {showSkinButton ? '隐藏外观' : '显示外观'}
          </button>
          <button type="button" onClick={onOpenRules} className={buttonIdle} title="查看互斥规则">
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
            互斥规则
          </button>
          <button type="button" onClick={onClearLineup} className={buttonDanger} title="清空阵容">
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            清空
          </button>
        </div>
      </div>

      {/* 超限提示：仅用红色文字表达 */}
      {overLimit && (
        <p
          role="status"
          className="mt-1.5 flex items-center gap-1 text-xs text-red-600 dark:text-red-400"
        >
          <TriangleAlert className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
          魔力值超限（上限 16）
        </p>
      )}
    </section>
  );
}
