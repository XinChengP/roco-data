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
  const actionButtonClass = 'inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-white transition-colors';

  return (
    <Modal
      open
      onClose={onClose}
      title={
        <>
          禁赛名单 <span className="text-red-500">({allBannedPets.length})</span>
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
              className={`${actionButtonClass} bg-[var(--color-primary)] hover:opacity-90`}
              title={`恢复官方每周禁赛（已移除 ${excludedOfficialBansCount} 个）`}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              恢复官方
            </button>
          )}
          <button
            type="button"
            onClick={onOpenBatchBan}
            className={`${actionButtonClass} bg-green-500 hover:bg-green-600`}
          >
            <ListPlus className="h-3.5 w-3.5" aria-hidden="true" />
            批量添加
          </button>
          <button
            type="button"
            onClick={onClearBanned}
            className={`${actionButtonClass} bg-red-500 hover:bg-red-600`}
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
          className="inline-flex items-center gap-1 text-xs text-[var(--color-primary)] underline transition-colors hover:text-[var(--color-accent)] hover:no-underline"
        >
          查看官方每周更新
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      }
    >
      {allBannedPets.length === 0 ? (
        <p className="py-10 text-center text-sm text-[var(--color-muted-foreground)]">暂无禁赛宠物</p>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
          {allBannedPets.map(petId => {
            const pet = getPetById(petId);
            if (!pet) return null;
            const isOfficial = activeOfficialBannedPets.includes(petId);
            const imageId = pet.imageId || pet.id;
            const localUrl = localPetIcon(imageId);
            return (
              <div
                key={petId}
                className="flex items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)]/30 p-2"
              >
                <img
                  src={getPetIconUrl(imageId)}
                  alt={pet.name}
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (img.src !== localUrl) img.src = localUrl;
                  }}
                  className="h-9 w-9 flex-shrink-0 rounded-md border-2 border-red-400/60 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-[var(--color-foreground)]">{pet.name}</div>
                  <div className="text-[10px] text-[var(--color-muted-foreground)]">
                    #{pet.id}{isOfficial ? ' · 官方' : ' · 手动'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveBan(petId)}
                  className="flex flex-shrink-0 items-center gap-0.5 rounded bg-red-500/10 px-1.5 py-1 text-[11px] text-red-500 transition-colors hover:bg-red-500/20"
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
