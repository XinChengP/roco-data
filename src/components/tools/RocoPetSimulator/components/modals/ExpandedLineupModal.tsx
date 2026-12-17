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

const menuItemBase =
  'flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium transition-colors hover:bg-[var(--color-accent)]/15';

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
        icon={<Users className="h-4 w-4" aria-hidden="true" />}
        title="阵容详情"
        description="点击移除 · 拖拽排序 · 右键更多操作"
        headerActions={
          <span className="inline-flex h-6 items-center rounded-full bg-[var(--color-primary-soft)] px-2.5 text-[11px] font-bold text-[var(--color-primary)]">
            {lineup.length}/6
          </span>
        }
        zIndex={50}
      >
        {/* 魔力值统计 - 放大版 */}
        <div className="mb-6 rounded-2xl border border-[var(--color-border)] bg-[var(--color-muted)]/35 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)]">
              <Swords className="h-4 w-4" aria-hidden="true" />
              总魔力
            </div>
            <div className="flex items-baseline gap-1">
              <span className={`text-3xl font-black tabular-nums ${overLimit ? 'text-red-500' : 'text-[var(--color-primary)]'}`}>
                {totalMagic}
              </span>
              <span className="text-sm font-semibold text-[var(--color-muted-foreground)]">/ 16</span>
            </div>
          </div>
          <div
            role="progressbar"
            aria-label="总魔力"
            aria-valuenow={totalMagic}
            aria-valuemin={0}
            aria-valuemax={16}
            className="mt-3 h-3 overflow-hidden rounded-full bg-[var(--color-muted)]"
          >
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${magicPercent}%` }}
              className={`h-full rounded-full ${
                overLimit
                  ? 'bg-gradient-to-r from-red-400 to-red-600'
                  : 'bg-gradient-to-r from-green-400 to-emerald-500'
              }`}
              transition={{ duration: 0.5 }}
            />
          </div>
          {overLimit && (
            <p className="mt-2 flex items-center justify-center gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400">
              <TriangleAlert className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
              魔力值超限（上限 16）
            </p>
          )}
        </div>

        {/* 阵容宠物展示 - 固定 6 槽布局 */}
        {lineup.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--color-border)] py-14 text-center">
            <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-muted)] text-[var(--color-muted-foreground)]">
              <Inbox className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="text-sm font-semibold text-[var(--color-foreground)]">阵容为空</p>
            <p className="mt-1 text-xs text-[var(--color-muted-foreground)]">点击宠物添加到阵容</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 sm:gap-3">
            {Array.from({ length: 6 }).map((_, index) => {
              const petId = lineup[index];

              // 空槽位占位，保持布局稳定
              if (petId === undefined) {
                return (
                  <div
                    key={`expanded-empty-${index}`}
                    aria-label={`空槽位 ${index + 1}`}
                    className="flex min-h-[124px] flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--color-border)] transition-colors hover:border-[var(--color-primary)]/50 hover:bg-[var(--color-primary-soft)]/30 sm:min-h-[138px]"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-muted)] text-[var(--color-muted-foreground)]">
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
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.05 }}
                  whileHover={{ scale: 1.05 }}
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
                    // 只有有外观、血脉或论坛资料时才显示右键菜单
                    const forumLink = getPetForumLink(pet.id);
                    const hasForumData = !!(forumLink && (forumLink.analysisPostId || forumLink.card || forumLink.cardSource));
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
                  className={`group relative flex cursor-grab flex-col items-center justify-center rounded-xl border border-transparent px-1.5 py-2 transition-colors hover:border-[var(--color-border)] hover:bg-[var(--color-accent)]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/50 active:cursor-grabbing sm:px-2 sm:py-3 ${
                    isDragged ? 'opacity-50' : ''
                  } ${isDragOver ? 'ring-2 ring-[var(--color-primary)] ring-offset-2 ring-offset-[var(--color-card)]' : ''}`}
                >
                  {/* 宠物图片 - 放大版 */}
                  <div className="relative flex-shrink-0">
                    <img
                      src={getLineupPetImageUrl()}
                      alt={pet.name}
                      draggable={false}
                      onError={handleLineupPetImageError}
                      className={`h-14 w-14 rounded-xl object-cover shadow-sm ring-2 ring-inset sm:h-16 sm:w-16 md:h-20 md:w-20 ${color.border}`}
                    />
                    {/* 魔力值徽章 - 放大版 */}
                    <span
                      className={`absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full px-0.5 text-[11px] font-bold shadow-md sm:-right-1 sm:-top-1 md:h-6 md:min-w-6 ${color.bg} ${color.badge}`}
                    >
                      {pet.magic}
                    </span>
                    {/* 血脉标记 - 放大版 */}
                    {selectedTalentId !== undefined && selectedTalentId !== 0 && (
                      <span className="absolute -bottom-0.5 -left-0.5 flex h-4 w-4 items-center justify-center overflow-hidden rounded-full border border-orange-400 bg-[var(--color-card)] shadow-md sm:-bottom-1 sm:-left-1 md:h-5 md:w-5">
                        <img
                          src={getTalentIconUrl(selectedTalentId)}
                          alt="血脉"
                          draggable={false}
                          onError={handleLineupTalentImageError}
                          className="h-3 w-3 rounded-full md:h-3.5 md:w-3.5"
                        />
                      </span>
                    )}
                    {/* 拖拽提示 */}
                    <GripVertical
                      className="absolute -right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-muted-foreground)] opacity-0 transition-opacity group-hover:opacity-70"
                      aria-hidden="true"
                    />
                  </div>
                  {/* 宠物名称 - 放大版 */}
                  <span className="mt-2 flex w-full justify-center whitespace-nowrap px-0.5 text-[11px] font-semibold text-[var(--color-foreground)] sm:text-xs">
                    {pet.name}
                  </span>
                  {/* 移除提示 */}
                  <span className="mt-1 inline-flex items-center gap-1 text-[10px] text-[var(--color-muted-foreground)] opacity-0 transition-opacity group-hover:opacity-100">
                    <X className="h-3 w-3 text-red-500" aria-hidden="true" />
                    点击移除
                  </span>
                </motion.div>
              );
            })}
          </div>
        )}
      </Modal>

      {/* 放大模态框专用的右键菜单 */}
      {expandedContextMenu.visible && expandedContextMenu.petId && (() => {
        const menuPetId = expandedContextMenu.petId;
        const forumLink = getPetForumLink(menuPetId);
        const hasCard = !!(forumLink && (forumLink.card || forumLink.cardSource));
        const hasAnalysis = !!(forumLink && forumLink.analysisPostId);
        const menuPet = getPetById(menuPetId);
        const menuAnalysisText = getPetAnalysisText(menuPetId);
        const hasTalentAnalysis = !!(menuPet && menuAnalysisText && parsePetAnalysis(menuAnalysisText, menuPet.name, forumLink?.sectionNames).talents.length > 0);
        const closeMenu = () => setExpandedContextMenu(prev => ({ ...prev, visible: false }));
        return (
          <>
            <div
              role="menu"
              className="fixed z-[70] min-w-[150px] rounded-xl border border-[var(--color-border)] bg-[var(--color-card)]/95 py-1.5 shadow-[var(--shadow-pop)] backdrop-blur-xl"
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
                  className={`${menuItemBase} text-[var(--color-primary)]`}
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
                  className={`${menuItemBase} text-purple-600 dark:text-purple-400`}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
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
                  className={`${menuItemBase} text-[var(--color-primary)]`}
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
                  className={`${menuItemBase} text-amber-600 hover:bg-amber-500/10 dark:text-amber-400`}
                >
                  <Palette className="h-3.5 w-3.5" aria-hidden="true" />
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
                  className={`${menuItemBase} text-purple-600 hover:bg-purple-500/10 dark:text-purple-400`}
                >
                  <ShieldBan className="h-3.5 w-3.5" aria-hidden="true" />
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
