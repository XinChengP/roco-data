'use client';

import { localPetIcon, localTalentIcon } from '../../localIcons';
import React from 'react';
import { Info, Shield } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import { exclusiveGroups, getPetById } from '@/data/rocoPets';
import { getPetIconUrl } from '../../petAssets';

interface RulesModalProps {
  isDark: boolean;
  onClose: () => void;
}

export default function RulesModal({ isDark, onClose }: RulesModalProps) {
  return (
    <Modal
      open
      onClose={onClose}
      className="roco-scope rounded-lg!"
      title="互斥规则说明"
      description="同一互斥组内的宠物不可同时参赛"
      icon={<Shield className="h-5 w-5" aria-hidden="true" />}
      size="xl"
    >
      <div className="space-y-3">
        {/* 互斥组 - 发丝线卡片，成员以浅底 chip 排列 */}
        {exclusiveGroups.map((group, index) => (
          <div key={index} className="rounded-md border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2.5">
            <div className="mb-1.5 text-[15px] font-semibold text-[var(--color-foreground)]">互斥组 {index + 1}</div>
            <div className="flex flex-wrap gap-1.5">
              {group.map(petId => {
                const pet = getPetById(petId);
                if (!pet) return null;
                const localIcon = localPetIcon(pet.imageId || pet.id);
                return (
                  <span key={petId} className="flex h-7 items-center gap-1.5 rounded bg-[var(--color-muted)] pl-1 pr-2 text-[13px] text-[var(--color-foreground)]">
                    <img
                      src={getPetIconUrl(pet.imageId || pet.id)}
                      alt={pet.name}
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (img.src !== localIcon) img.src = localIcon;
                      }}
                      className="h-5 w-5 rounded-sm object-cover"
                    />
                    {pet.name}
                  </span>
                );
              })}
            </div>
            <p className="mt-1.5 text-xs text-[var(--color-muted-foreground)]">这些宠物不可同时参赛</p>
          </div>
        ))}
        {/* 规则说明 - 中性提示框：发丝线 + 浅底，不铺彩色底 */}
        <div className="flex items-start gap-2 rounded-md border border-[var(--color-border)] bg-[var(--color-muted)] px-3 py-2">
          <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-[var(--color-muted-foreground)]" aria-hidden="true" />
          <p className="text-[13px] leading-5 text-[var(--color-foreground)]">
            <strong>规则说明：</strong>同一互斥组内的宠物不可同时出现在阵容中。当您尝试添加互斥宠物时，系统会提示冲突信息。
          </p>
        </div>
      </div>
    </Modal>
  );
}
