'use client';

import { localPetIcon, localTalentIcon } from '../localIcons';
import React from 'react';
import { Ban, ExternalLink, ListPlus, RotateCcw, Trash2, X } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import { getPetById } from '@/data/rocoPets';
import { getPetIconUrl } from '../petAssets';

interface BannedModalProps {
  allBannedPets: number[];
  activeOfficialBannedPets: number[];
  excludedOfficialBansCount: number;
  onRestoreOfficialBans: () => void;
  onOpenBatchBan: () => void;
  onClearBanned: () => void;
  onRemoveBan: (petId: number) => void;
  onClose: () => void;
}

export default function BannedModal({
  allBannedPets,
  activeOfficialBannedPets,
  excludedOfficialBansCount,
  onRestoreOfficialBans,
  onOpenBatchBan,
  onClearBanned,
  onRemoveBan,
  onClose,
}: BannedModalProps) {
  // 标题栏次级按钮：发丝边框 + 纸面底 + 墨色字；危险动作只把文字设为语义红
  const actionButtonClass =
    'inline-flex h-7 items-center gap-1 rounded border border-[var(--color-border)] bg-[var(--color-card)] px-2.5 text-xs font-medium text-[var(--color-foreground)] transition-colors duration-150 hover:bg-[var(--color-muted)]';

  return (
    <Modal
      open
      onClose={onClose}
      className="roco-scope rounded-lg!"
      title={
        <>
          禁赛名单 <span className="tabular-nums text-red-600 dark:text-red-400">({allBannedPets.length})</span>
        </>
      }
      description="管理禁赛宠物，官方禁赛与手动禁赛均可在下方移出"
      icon={<Ban className="h-5 w-5" aria-hidden="true" />}
      size="xl"
      headerActions={
        <div className="flex flex-shrink-0 items-center gap-1.5">
          {excludedOfficialBansCount > 0 && (
            <button
              type="button"
              onClick={onRestoreOfficialBans}
              className={actionButtonClass}
              title={`恢复官方每周禁赛（已移除 ${excludedOfficialBansCount} 个）`}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              恢复官方
            </button>
          )}
          {/* 本弹窗唯一的实心主按钮 */}
          <button
            type="button"
            onClick={onOpenBatchBan}
            className="inline-flex h-8 items-center gap-1 rounded bg-[var(--color-primary)] px-2.5 text-xs font-semibold text-[var(--color-primary-foreground)] transition-colors duration-150 hover:opacity-90"
          >
            <ListPlus className="h-3.5 w-3.5" aria-hidden="true" />
            批量添加
          </button>
          <button
            type="button"
            onClick={onClearBanned}
            className={`${actionButtonClass} text-red-600 dark:text-red-400`}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            清空
          </button>
        </div>
      }
      footer={
        <a
          href="https://roco.qq.com/webplat/info/news_version3/397/11016/11018/m8583/list_1.shtml"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs text-[var(--color-primary-ink)] underline transition-colors duration-150 hover:text-[var(--color-foreground)] hover:no-underline"
        >
          查看官方每周更新
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      }
    >
      {allBannedPets.length === 0 ? (
        <p className="py-10 text-center text-[13px] text-[var(--color-muted-foreground)]">暂无禁赛宠物</p>
      ) : (
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-4">
          {allBannedPets.map(petId => {
            const pet = getPetById(petId);
            if (!pet) return null;
            const isOfficial = activeOfficialBannedPets.includes(petId);
            const imageId = pet.imageId || pet.id;
            const localUrl = localPetIcon(imageId);
            return (
              <div
                key={petId}
                className="flex items-center gap-2 rounded-md border border-[var(--color-border)] bg-[var(--color-card)] px-2 py-1.5"
              >
                {/* 头像：小圆角 + 1px 语义红描边表示“禁赛中” */}
                <img
                  src={getPetIconUrl(imageId)}
                  alt={pet.name}
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (img.src !== localUrl) img.src = localUrl;
                  }}
                  className="h-9 w-9 flex-shrink-0 rounded-md border border-red-400 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-medium text-[var(--color-foreground)]">{pet.name}</div>
                  <div className="text-[11px] text-[var(--color-muted-foreground)]">
                    <span className="tabular-nums">#{pet.id}</span>{isOfficial ? ' · 官方' : ' · 手动'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveBan(petId)}
                  className="flex h-6 flex-shrink-0 items-center gap-0.5 rounded border border-[var(--color-border)] bg-[var(--color-card)] px-1.5 text-[11px] text-red-600 transition-colors duration-150 hover:bg-[var(--color-muted)] dark:text-red-400"
                  title="移出禁赛"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                  移出
                </button>
              </div>
            );
          })}
        </div>
      )}
    </Modal>
  );
}
