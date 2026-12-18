'use client';

import { localPetIcon, localTalentIcon } from '../../localIcons';
import React from 'react';
import { Check, Dna } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import { getPetTalents, talentData } from '@/data/rocoPets';
import { getTalentIconUrl } from '../../petAssets';
import { NO_TALENT_ICON_URL } from '../../constants';

interface TalentModalProps {
  petId: number;
  selectedTalentId: number;
  isDark: boolean;
  onSelectTalent: (petId: number, talentId: number) => void;
  onClose: () => void;
}

export default function TalentModal({
  petId,
  selectedTalentId,
  isDark,
  onSelectTalent,
  onClose,
}: TalentModalProps) {
  return (
    <Modal
      open
      onClose={onClose}
      className="roco-scope rounded-lg!"
      title="选择血脉"
      description="为宠物挑选参赛时携带的血脉"
      icon={<Dna className="h-5 w-5" aria-hidden="true" />}
      size="lg"
    >
      <div className="space-y-1.5">
        {/* 选项行：发丝线 + 纸面底；选中态 = 1px 主题色边框 + 浅底（无光晕） */}
        <button
          type="button"
          onClick={() => onSelectTalent(petId, 0)}
          aria-pressed={(selectedTalentId || 0) === 0}
          className={`flex w-full items-center gap-2.5 rounded-md border px-3 py-2 text-left transition-colors duration-150 ${
            (selectedTalentId || 0) === 0
              ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]'
              : 'border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-muted)]'
          }`}
        >
          <img src={NO_TALENT_ICON_URL} alt="不携带" className="h-10 w-10 rounded-md" />
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-medium text-[var(--color-foreground)]">不携带血脉</div>
            <div className="text-xs text-[var(--color-muted-foreground)]">参赛时不携带任何血脉</div>
          </div>
          {(selectedTalentId || 0) === 0 && (
            <Check className="h-4 w-4 flex-shrink-0 text-[var(--color-primary-ink)]" strokeWidth={3} aria-hidden="true" />
          )}
        </button>
        {getPetTalents(petId).map(talentId => {
          const talent = talentData.find(t => t.id === talentId);
          if (!talent) return null;
          const isSelected = selectedTalentId === talentId;
          const networkUrl = getTalentIconUrl(talentId);
          const localUrl = localTalentIcon(talentId);

          const handleTalentModalError = (e: React.SyntheticEvent<HTMLImageElement>) => {
            const img = e.currentTarget;
            if (img.src !== localUrl) {
              img.src = localUrl;
            }
          };

          return (
            <button
              key={talentId}
              type="button"
              onClick={() => onSelectTalent(petId, talentId)}
              aria-pressed={isSelected}
              className={`flex w-full items-start gap-2.5 rounded-md border px-3 py-2 text-left transition-colors duration-150 ${
                isSelected
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]'
                  : 'border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-muted)]'
              }`}
            >
              <img
                src={networkUrl}
                alt={talent.name}
                onError={handleTalentModalError}
                className="h-10 w-10 flex-shrink-0 rounded-md"
              />
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-medium text-[var(--color-foreground)]">{talent.name}</div>
                <div className="text-xs text-[var(--color-muted-foreground)]">{talent.effect}</div>
              </div>
              {isSelected && (
                <Check className="mt-1 h-4 w-4 flex-shrink-0 text-[var(--color-primary-ink)]" strokeWidth={3} aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
