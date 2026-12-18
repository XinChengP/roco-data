'use client';

import React from 'react';
import {
  Ban,
  Check,
  CircleMinus,
  CirclePlus,
  Dna,
  IdCard,
  Palette,
  Sparkles,
} from 'lucide-react';
import { getPetById, getPetTalents, skinPets } from '@/data/rocoPets';
import { getPetAnalysisText, getPetForumLink } from '@/data/rocoForumData';
import { parsePetAnalysis } from '../analysis';
import type { ContextMenuState } from '../types';

interface PetContextMenuProps {
  contextMenu: ContextMenuState;
  allBannedPets: number[];
  lineup: number[];
  isOwned: boolean;
  onHide: () => void;
  onToggleBan: (petId: number) => void;
  onAddToLineup: (petId: number) => void;
  onRemoveFromLineup: (petId: number) => void;
  onOpenSkin: (petId: number) => void;
  onOpenTalent: (petId: number) => void;
  onOpenCard: (petId: number) => void;
  onOpenTalentAnalysis: (petId: number) => void;
  onOpenAnalysis: (petId: number) => void;
  onMarkOwned: (petId: number) => void;
  onMarkUnowned: (petId: number) => void;
}

export default function PetContextMenu({
  contextMenu,
  allBannedPets,
  lineup,
  isOwned,
  onHide,
  onToggleBan,
  onAddToLineup,
  onRemoveFromLineup,
  onOpenSkin,
  onOpenTalent,
  onOpenCard,
  onOpenTalentAnalysis,
  onOpenAnalysis,
  onMarkOwned,
  onMarkUnowned,
}: PetContextMenuProps) {
  if (!contextMenu.visible) return null;

  const petId = contextMenu.petId;
  const forumLink = petId ? getPetForumLink(petId) : undefined;
  const hasCard = !!(forumLink && (forumLink.card || forumLink.cardSource));
  const analysisText = petId ? getPetAnalysisText(petId) : undefined;
  const hasAnalysis = !!analysisText;
  let hasTalentAnalysis = false;
  if (petId && analysisText) {
    const pet = getPetById(petId);
    if (pet) {
      hasTalentAnalysis = parsePetAnalysis(analysisText, pet.name, forumLink?.sectionNames).talents.length > 0;
    }
  }

  // 菜单项：小圆角 + 悬停浅底；墨色文字，语义只落在图标颜色与危险项文字上
  const itemClass =
    'flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[13px] transition-colors duration-150 hover:bg-[var(--color-muted)]';
  const itemIconClass = 'h-3.5 w-3.5 flex-shrink-0';
  const dangerClass = 'text-red-600 dark:text-red-400';

  return (
    <>
      {/* 右键菜单 - 不透明纸面 + 发丝线 + 浮层投影，无玻璃模糊 */}
      {petId && (
        <div
          role="menu"
          className="fixed z-50 min-w-[160px] rounded-md border border-[var(--color-border)] bg-[var(--color-card)] p-1 shadow-[var(--shadow-pop)]"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={onHide}
        >
          {hasCard && (
            <button
              type="button"
              role="menuitem"
              onClick={() => onOpenCard(petId)}
              className={`${itemClass} text-[var(--color-primary-ink)]`}
            >
              <IdCard className={itemIconClass} aria-hidden="true" />
              查看资料卡
            </button>
          )}
          {hasTalentAnalysis && (
            <button
              type="button"
              role="menuitem"
              onClick={() => onOpenTalentAnalysis(petId)}
              className={`${itemClass} text-[var(--color-foreground)]`}
            >
              <Sparkles className={`${itemIconClass} text-purple-600 dark:text-purple-400`} aria-hidden="true" />
              查看血脉解析
            </button>
          )}
          {hasAnalysis && (
            <button
              type="button"
              role="menuitem"
              onClick={() => onOpenAnalysis(petId)}
              className={`${itemClass} text-[var(--color-primary-ink)]`}
            >
              <Sparkles className={itemIconClass} aria-hidden="true" />
              查看技能解析
            </button>
          )}
          {(hasCard || hasAnalysis) && (
            <div className="my-1 h-px bg-[var(--color-border)]" />
          )}
          {contextMenu.context !== 'banned' && !allBannedPets.includes(petId) && (
            <button
              type="button"
              role="menuitem"
              onClick={() => onToggleBan(petId)}
              className={`${itemClass} ${dangerClass}`}
            >
              <Ban className={itemIconClass} aria-hidden="true" />
              加入禁赛
            </button>
          )}
          {contextMenu.context === 'banned' || allBannedPets.includes(petId) ? (
            // 官方项与用户自定义项均可移出；官方项移除后可通过面板的「恢复」按钮找回
            <button
              type="button"
              role="menuitem"
              onClick={() => onToggleBan(petId)}
              className={`${itemClass} text-[var(--color-foreground)]`}
            >
              <CircleMinus className={`${itemIconClass} text-green-600 dark:text-green-400`} aria-hidden="true" />
              移出禁赛
            </button>
          ) : null}
          <div className="my-1 h-px bg-[var(--color-border)]" />
          {contextMenu.context !== 'lineup' && !lineup.includes(petId) && (
            <button
              type="button"
              role="menuitem"
              onClick={() => onAddToLineup(petId)}
              className={`${itemClass} text-[var(--color-foreground)]`}
            >
              <CirclePlus className={`${itemIconClass} text-green-600 dark:text-green-400`} aria-hidden="true" />
              加入阵容
            </button>
          )}
          {contextMenu.context === 'lineup' || lineup.includes(petId) ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => onRemoveFromLineup(petId)}
              className={`${itemClass} text-[var(--color-foreground)]`}
            >
              <CircleMinus className={`${itemIconClass} text-orange-500 dark:text-orange-400`} aria-hidden="true" />
              移出阵容
            </button>
          ) : null}
          {skinPets[petId] && skinPets[petId].length > 1 && (
            <>
              <div className="my-1 h-px bg-[var(--color-border)]" />
              <button
                type="button"
                role="menuitem"
                onClick={() => onOpenSkin(petId)}
                className={`${itemClass} text-[var(--color-foreground)]`}
              >
                <Palette className={`${itemIconClass} text-amber-600 dark:text-amber-400`} aria-hidden="true" />
                切换外观
              </button>
            </>
          )}
          {getPetTalents(petId).length > 0 && (
            <>
              <div className="my-1 h-px bg-[var(--color-border)]" />
              <button
                type="button"
                role="menuitem"
                onClick={() => onOpenTalent(petId)}
                className={`${itemClass} text-[var(--color-foreground)]`}
              >
                <Dna className={`${itemIconClass} text-purple-600 dark:text-purple-400`} aria-hidden="true" />
                选择血脉
              </button>
            </>
          )}
          {/* 标记拥有状态 */}
          {(contextMenu.context === 'list' || contextMenu.context === 'hidden') && (
            <>
              <div className="my-1 h-px bg-[var(--color-border)]" />
              {isOwned ? (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => onMarkUnowned(petId)}
                  className={`${itemClass} ${dangerClass}`}
                >
                  <CircleMinus className={itemIconClass} aria-hidden="true" />
                  标记为未拥有
                </button>
              ) : (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => onMarkOwned(petId)}
                  className={`${itemClass} text-[var(--color-foreground)]`}
                >
                  <Check className={`${itemIconClass} text-green-600 dark:text-green-400`} aria-hidden="true" />
                  标记为已拥有
                </button>
              )}
            </>
          )}
        </div>
      )}

      {/* 点击其他地方隐藏右键菜单 */}
      <div className="fixed inset-0 z-40" onClick={onHide} />
    </>
  );
}
