'use client';

import { localPetIcon, localTalentIcon } from '../../localIcons';
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  BookOpen,
  GripVertical,
  Inbox,
  Palette,
  Plus,
  ShieldBan,
  Sparkles,
  Swords,
  TriangleAlert,
  Users,
  X,
} from 'lucide-react';
import Modal from '@/components/ui/Modal';
import { getPetIconUrlWithSkin, getTalentIconUrl } from '../../petAssets';
import { getPetById, getPetTalents, skinPets } from '@/data/rocoPets';
import { getPetAnalysisText, getPetForumLink } from '@/data/rocoForumData';
import { parsePetAnalysis } from '../../analysis';
import type { CustomPetInfo, ExpandedContextMenuState, MagicColorSet } from '../../types';

interface ExpandedLineupModalProps {
  isDark: boolean;
  lineup: number[];
  customPets: Record<number, CustomPetInfo>;
  selectedSkins: Record<number, number>;
  selectedTalents: Record<number, number>;
  totalMagic: number;
  draggedIndex: number | null;
  dragOverIndex: number | null;
  getMagicColor: (magic: number) => MagicColorSet;
  onClose: () => void;
  onLineupCardClick: (petId: number) => void;
  onDragStart: (index: number) => void;
  onDragOver: (e: React.DragEvent, index: number) => void;
  onDrop: (e: React.DragEvent, dropIndex: number) => void;
  onDragEnd: () => void;
  onOpenSkin: (petId: number) => void;
  onOpenTalent: (petId: number) => void;
  onOpenCard: (petId: number) => void;
  onOpenTalentAnalysis: (petId: number) => void;
  onOpenAnalysis: (petId: number) => void;
}

// 右键菜单项：小圆角 + 悬停浅底；墨色文字，语义只落在图标颜色上
const menuItemBase =
  'flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[13px] transition-colors duration-150 hover:bg-[var(--color-muted)]';

export default function ExpandedLineupModal({
  isDark,
  lineup,
  customPets,
  selectedSkins,
  selectedTalents,
  totalMagic,
  draggedIndex,
  dragOverIndex,
  getMagicColor,
  onClose,
  onLineupCardClick,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onOpenSkin,
  onOpenTalent,
  onOpenCard,
  onOpenTalentAnalysis,
  onOpenAnalysis,
}: ExpandedLineupModalProps) {
  // 放大视图专用的右键菜单状态
  const [expandedContextMenu, setExpandedContextMenu] = useState<ExpandedContextMenuState>({
    visible: false,
    x: 0,
    y: 0,
    petId: null,
  });

  const overLimit = totalMagic > 16;
  const magicPercent = Math.min(100, (totalMagic / 16) * 100);

  return (
    <>
      <Modal
        onClose={onClose}
        size="3xl"
        className="roco-scope rounded-lg!"
        icon={<Users className="h-4 w-4" aria-hidden="true" />}
        title="阵容详情"
        description="点击移除 · 拖拽排序 · 右键更多操作"
        headerActions={
          <span className="inline-flex h-6 items-center rounded-sm bg-[var(--color-muted)] px-2 text-[11px] font-medium tabular-nums text-[var(--color-foreground)]">
            {lineup.length}/6
          </span>
        }
        zIndex={50}
      >
        {/* 魔力值统计 - 放大版：不透明纸面，进度条纯色（超限为语义红），无渐变 */}
        <div className="mb-3 rounded-md border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--color-muted-foreground)]">
              <Swords className="h-3.5 w-3.5" aria-hidden="true" />
              总魔力
            </div>
            <div className="flex items-baseline gap-1">
              <span
                className={`text-xl font-semibold tabular-nums ${
                  overLimit ? 'text-red-600 dark:text-red-400' : 'text-[var(--color-foreground)]'
                }`}
              >
                {totalMagic}
              </span>
              <span className="text-xs text-[var(--color-muted-foreground)]">/ 16</span>
            </div>
          </div>
          <div
            role="progressbar"
            aria-label="总魔力"
            aria-valuenow={totalMagic}
            aria-valuemin={0}
            aria-valuemax={16}
            className="mt-2 h-1.5 overflow-hidden rounded-sm bg-[var(--color-muted)]"
          >
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${magicPercent}%` }}
              className={`h-full ${overLimit ? 'bg-red-500' : 'bg-[var(--color-primary)]'}`}
              transition={{ duration: 0.5 }}
            />
          </div>
          {overLimit && (
            <p className="mt-1.5 flex items-center justify-center gap-1.5 text-xs text-red-600 dark:text-red-400">
              <TriangleAlert className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
              魔力值超限（上限 16）
            </p>
          )}
        </div>

        {/* 阵容宠物展示 - 固定 6 槽布局：发丝线卡片，无入场/悬停缩放动画 */}
        {lineup.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-[var(--color-border)] py-10 text-center">
            <span className="mb-2 flex h-9 w-9 items-center justify-center rounded-md bg-[var(--color-muted)] text-[var(--color-muted-foreground)]">
              <Inbox className="h-4 w-4" aria-hidden="true" />
            </span>
            <p className="text-[13px] font-medium text-[var(--color-foreground)]">阵容为空</p>
            <p className="mt-1 text-xs text-[var(--color-muted-foreground)]">点击宠物添加到阵容</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6 sm:gap-2">
            {Array.from({ length: 6 }).map((_, index) => {
              const petId = lineup[index];

              // 空槽位占位，保持布局稳定
              if (petId === undefined) {
                return (
                  <div
                    key={`expanded-empty-${index}`}
                    aria-label={`空槽位 ${index + 1}`}
                    className="flex min-h-[112px] flex-col items-center justify-center rounded-md border border-dashed border-[var(--color-border)] transition-colors duration-150 hover:border-[var(--color-border-strong)] hover:bg-[var(--color-muted)] sm:min-h-[124px]"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded bg-[var(--color-muted)] text-[var(--color-muted-foreground)]">
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span className="mt-1.5 text-[11px] text-[var(--color-muted-foreground)]">空槽位 {index + 1}</span>
                  </div>
                );
              }

              // 尝试从数据中获取宠物，如果不存在则使用自定义宠物信息
              let pet = getPetById(petId);
              if (!pet) {
                // 使用已保存的自定义宠物信息，或创建默认对象
                const customPetInfo = customPets[petId];
                pet = {
                  id: petId,
                  name: customPetInfo?.name || `宠物#${petId}`,
                  magic: customPetInfo?.magic || 1,
                };
              }

              // 处理阵容宠物图片加载失败
              const handleLineupPetImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
                const img = e.currentTarget;
                const localUrl = localPetIcon(pet.imageId || pet.id);
                if (img.src !== localUrl) {
                  img.src = localUrl;
                }
              };

              // 处理阵容宠物血脉图片加载失败
              const selectedTalentId = selectedTalents[pet.id];
              const handleLineupTalentImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
                const img = e.currentTarget;
                const localUrl = localTalentIcon(selectedTalentId);
                if (img.src !== localUrl) {
                  img.src = localUrl;
                }
              };

              // 获取宠物图片URL
              const getLineupPetImageUrl = () => {
                const skinIndex = selectedSkins[pet.id];
                const imageId = pet.imageId || pet.id;
                return getPetIconUrlWithSkin(imageId, pet.id, skinIndex, !!skinPets[pet.id]);
              };

              const isDragged = draggedIndex === index;
              const isDragOver = dragOverIndex === index;
              const color = getMagicColor(pet.magic);

              return (
                <motion.div
                  key={`expanded-lineup-${pet.id}`}
                  layout
                  role="button"
                  tabIndex={0}
                  draggable
                  aria-label={`${pet.name}，${pet.magic} 魔力，点击移除，拖拽排序，右键更多操作`}
                  title="点击移除，右键切换外观/血脉，拖拽调整顺序"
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
                  onContextMenu={(e) => {
                    e.preventDefault();
                    // 只有有外观、血脉或技能解析资料时才显示右键菜单
                    const forumLink = getPetForumLink(pet.id);
                    const hasForumData = !!(forumLink && (forumLink.card || forumLink.cardSource)) || !!getPetAnalysisText(pet.id);
                    if ((skinPets[pet.id] && skinPets[pet.id].length > 1) || getPetTalents(pet.id).length > 0 || hasForumData) {
                      // 菜单尺寸估算
                      const menuWidth = 150;
                      const menuHeight = 100;

                      // 边界检测
                      let x = e.clientX;
                      let y = e.clientY;

                      if (x + menuWidth > window.innerWidth) {
                        x = x - menuWidth;
                      }
                      if (y + menuHeight > window.innerHeight) {
                        y = y - menuHeight;
                      }

                      setExpandedContextMenu({
                        visible: true,
                        x,
                        y,
                        petId: pet.id,
                      });
                    }
                  }}
                  className={`group relative flex cursor-grab flex-col items-center justify-center rounded-md border border-[var(--color-border)] bg-[var(--color-card)] px-1.5 py-2 transition-colors duration-150 hover:bg-[var(--color-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/50 active:cursor-grabbing sm:px-2 ${
                    isDragged ? 'opacity-50' : ''
                  } ${isDragOver ? 'ring-2 ring-[var(--color-primary)] ring-offset-2 ring-offset-[var(--color-card)]' : ''}`}
                >
                  {/* 宠物图片 - 放大版：小圆角 + 1px 魔力色内描边（border-box 下与 inset ring 等效） */}
                  <div className="relative flex-shrink-0">
                    <img
                      src={getLineupPetImageUrl()}
                      alt={pet.name}
                      draggable={false}
                      onError={handleLineupPetImageError}
                      className={`h-14 w-14 rounded-md border object-cover sm:h-16 sm:w-16 md:h-20 md:w-20 ${color.border}`}
                    />
                    {/* 魔力值角标 - 放大版：方形小标，配色沿用游戏语义（无投影/光晕） */}
                    <span
                      className={`absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-sm px-1 text-[11px] font-semibold leading-none tabular-nums md:h-5 md:min-w-5 ${color.bg} ${color.badge}`}
                    >
                      {pet.magic}
                    </span>
                    {/* 血脉标记 - 放大版 */}
                    {selectedTalentId !== undefined && selectedTalentId !== 0 && (
                      <span className="absolute -bottom-1 -left-1 flex h-4 w-4 items-center justify-center overflow-hidden rounded-sm border border-[var(--color-border)] bg-[var(--color-card)] md:h-5 md:w-5">
                        <img
                          src={getTalentIconUrl(selectedTalentId)}
                          alt="血脉"
                          draggable={false}
                          onError={handleLineupTalentImageError}
                          className="h-3 w-3 rounded-sm md:h-3.5 md:w-3.5"
                        />
                      </span>
                    )}
                    {/* 拖拽提示 */}
                    <GripVertical
                      className="absolute -right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-muted-foreground)] opacity-0 group-hover:opacity-70"
                      aria-hidden="true"
                    />
                  </div>
                  {/* 宠物名称 - 放大版 */}
                  <span className="mt-1.5 block w-full truncate px-0.5 text-center text-[13px] font-medium text-[var(--color-foreground)]">
                    {pet.name}
                  </span>
                  {/* 移除提示 */}
                  <span className="mt-1 inline-flex items-center gap-1 text-[11px] text-[var(--color-muted-foreground)] opacity-0 group-hover:opacity-100">
                    <X className="h-3 w-3 text-red-600 dark:text-red-400" aria-hidden="true" />
                    点击移除
                  </span>
                </motion.div>
              );
            })}
          </div>
        )}
      </Modal>

      {/* 放大模态框专用的右键菜单 - 不透明纸面 + 发丝线 + 浮层投影，无玻璃模糊 */}
      {expandedContextMenu.visible && expandedContextMenu.petId && (() => {
        const menuPetId = expandedContextMenu.petId;
        const forumLink = getPetForumLink(menuPetId);
        const hasCard = !!(forumLink && (forumLink.card || forumLink.cardSource));
        const menuPet = getPetById(menuPetId);
        const menuAnalysisText = getPetAnalysisText(menuPetId);
        const hasAnalysis = !!menuAnalysisText;
        const hasTalentAnalysis = !!(menuPet && menuAnalysisText && parsePetAnalysis(menuAnalysisText, menuPet.name, forumLink?.sectionNames).talents.length > 0);
        const closeMenu = () => setExpandedContextMenu(prev => ({ ...prev, visible: false }));
        return (
          <>
            <div
              role="menu"
              className="fixed z-[70] min-w-[150px] rounded-md border border-[var(--color-border)] bg-[var(--color-card)] p-1 shadow-[var(--shadow-pop)]"
              style={{ left: expandedContextMenu.x, top: expandedContextMenu.y }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* 查看资料卡选项 */}
              {hasCard && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onOpenCard(menuPetId);
                    closeMenu();
                  }}
                  className={`${menuItemBase} text-[var(--color-primary-ink)]`}
                >
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  查看资料卡
                </button>
              )}
              {/* 查看血脉解析选项 */}
              {hasTalentAnalysis && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onOpenTalentAnalysis(menuPetId);
                    closeMenu();
                  }}
                  className={`${menuItemBase} text-[var(--color-foreground)]`}
                >
                  <Sparkles className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" aria-hidden="true" />
                  查看血脉解析
                </button>
              )}
              {/* 查看技能解析选项 */}
              {hasAnalysis && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onOpenAnalysis(menuPetId);
                    closeMenu();
                  }}
                  className={`${menuItemBase} text-[var(--color-primary-ink)]`}
                >
                  <Swords className="h-3.5 w-3.5" aria-hidden="true" />
                  查看技能解析
                </button>
              )}
              {/* 切换外观选项 */}
              {skinPets[menuPetId] && skinPets[menuPetId].length > 1 && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onOpenSkin(menuPetId);
                    closeMenu();
                  }}
                  className={`${menuItemBase} text-[var(--color-foreground)]`}
                >
                  <Palette className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  切换外观
                </button>
              )}
              {/* 选择血脉选项 */}
              {getPetTalents(menuPetId).length > 0 && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onOpenTalent(menuPetId);
                    closeMenu();
                  }}
                  className={`${menuItemBase} text-[var(--color-foreground)]`}
                >
                  <ShieldBan className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" aria-hidden="true" />
                  选择血脉
                </button>
              )}
            </div>
            {/* 点击其他地方隐藏右键菜单 */}
            <div
              className="fixed inset-0 z-[65]"
              onClick={closeMenu}
            />
          </>
        );
      })()}
    </>
  );
}
