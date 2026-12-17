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
  const hasAnalysis = !!(forumLink && forumLink.analysisPostId);
  let hasTalentAnalysis = false;
  if (petId && hasAnalysis) {
    const pet = getPetById(petId);
    const analysisText = getPetAnalysisText(petId);
    if (pet && analysisText) {
      hasTalentAnalysis = parsePetAnalysis(analysisText, pet.name, forumLink?.sectionNames).talents.length > 0;
    }
  }

  const itemClass = 'flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition-colors hover:bg-[var(--color-accent)]/20';

  return (
    <>
      {/* 右键菜单 - 使用主题卡片色，菜单项hover保留语义色 */}
      {petId && (
        <div
          role="menu"
          className="fixed z-50 min-w-[160px] rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] py-1.5 shadow-xl"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={onHide}
        >
          {hasCard && (
            <button
              type="button"
              role="menuitem"
              onClick={() => onOpenCard(petId)}
              className={`${itemClass} text-[var(--color-primary)]`}
            >
              <IdCard className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
              查看资料卡
            </button>
          )}
          {hasTalentAnalysis && (
            <button
              type="button"
              role="menuitem"
              onClick={() => onOpenTalentAnalysis(petId)}
              className={`${itemClass} text-purple-600 dark:text-purple-400`}
            >
              <Sparkles className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
              查看血脉解析
            </button>
          )}
          {hasAnalysis && (
            <button
              type="button"
              role="menuitem"
              onClick={() => onOpenAnalysis(petId)}
              className={`${itemClass} text-[var(--color-primary)]`}
            >
              <Sparkles className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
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
              className={`${itemClass} text-red-500 hover:bg-red-500/10`}
            >
              <Ban className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
              加入禁赛
            </button>
          )}
          {contextMenu.context === 'banned' || allBannedPets.includes(petId) ? (
            // 官方项与用户自定义项均可移出；官方项移除后可通过面板的「恢复」按钮找回
            <button
              type="button"
              role="menuitem"
              onClick={() => onToggleBan(petId)}
              className={`${itemClass} text-green-500 hover:bg-green-500/10`}
            >
              <CircleMinus className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
              移出禁赛
            </button>
          ) : null}
          <div className="my-1 h-px bg-[var(--color-border)]" />
          {contextMenu.context !== 'lineup' && !lineup.includes(petId) && (
            <button
              type="button"
              role="menuitem"
              onClick={() => onAddToLineup(petId)}
              className={`${itemClass} text-green-500 hover:bg-green-500/10`}
            >
              <CirclePlus className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
              加入阵容
            </button>
          )}
          {contextMenu.context === 'lineup' || lineup.includes(petId) ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => onRemoveFromLineup(petId)}
              className={`${itemClass} text-orange-500 hover:bg-orange-500/10`}
            >
              <CircleMinus className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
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
                className={`${itemClass} text-orange-500 hover:bg-orange-500/10`}
              >
                <Palette className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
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
                className={`${itemClass} text-purple-500 hover:bg-purple-500/10`}
              >
                <Dna className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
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
                  className={`${itemClass} text-red-500 hover:bg-red-500/10`}
                >
                  <CircleMinus className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                  标记为未拥有
                </button>
              ) : (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => onMarkOwned(petId)}
                  className={`${itemClass} text-green-500 hover:bg-green-500/10`}
                >
                  <Check className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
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
