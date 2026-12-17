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
      title="互斥规则说明"
      description="同一互斥组内的宠物不可同时参赛"
      icon={<Shield className="h-5 w-5" aria-hidden="true" />}
      size="xl"
    >
      <div className="space-y-4">
        {exclusiveGroups.map((group, index) => (
          <div key={index} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)]/40 p-4">
            <div className="mb-2 font-semibold text-[var(--color-primary)]">互斥组 {index + 1}</div>
            <div className="flex flex-wrap gap-2">
              {group.map(petId => {
                const pet = getPetById(petId);
                if (!pet) return null;
                const localIcon = localPetIcon(pet.imageId || pet.id);
                return (
                  <span key={petId} className="flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-card)] py-1 pl-1 pr-3 text-sm text-[var(--color-foreground)]">
                    <img
                      src={getPetIconUrl(pet.imageId || pet.id)}
                      alt={pet.name}
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (img.src !== localIcon) img.src = localIcon;
                      }}
                      className="h-6 w-6 rounded-full object-cover"
                    />
                    {pet.name}
                  </span>
                );
              })}
            </div>
            <p className="mt-2 text-sm text-[var(--color-muted-foreground)]">这些宠物不可同时参赛</p>
          </div>
        ))}
        <div className={`flex items-start gap-2 rounded-xl p-4 ${isDark ? 'bg-green-900/20' : 'bg-green-50'}`}>
          <Info className={`mt-0.5 h-4 w-4 flex-shrink-0 ${isDark ? 'text-green-400' : 'text-green-600'}`} aria-hidden="true" />
          <p className={`text-sm ${isDark ? 'text-green-400' : 'text-green-600'}`}>
            <strong>规则说明：</strong>同一互斥组内的宠物不可同时出现在阵容中。当您尝试添加互斥宠物时，系统会提示冲突信息。
          </p>
        </div>
      </div>
    </Modal>
  );
}
