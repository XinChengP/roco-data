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
      title="选择血脉"
      description="为宠物挑选参赛时携带的血脉"
      icon={<Dna className="h-5 w-5" aria-hidden="true" />}
      size="lg"
    >
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => onSelectTalent(petId, 0)}
          aria-pressed={(selectedTalentId || 0) === 0}
          className={`flex w-full items-center gap-4 rounded-xl border-2 p-3 text-left transition-all ${
            (selectedTalentId || 0) === 0
              ? 'border-green-500 bg-green-500/10 shadow-[var(--shadow-glow)]'
              : 'border-[var(--color-border)] hover:border-[var(--color-primary)] hover:bg-[var(--color-accent)]/10'
          }`}
        >
          <img src={NO_TALENT_ICON_URL} alt="不携带" className="h-10 w-10 rounded-lg" />
          <div className="min-w-0 flex-1">
            <div className="font-medium text-[var(--color-foreground)]">不携带血脉</div>
            <div className="text-sm text-[var(--color-muted-foreground)]">参赛时不携带任何血脉</div>
          </div>
          {(selectedTalentId || 0) === 0 && (
            <Check className="h-4 w-4 flex-shrink-0 text-green-500" strokeWidth={3} aria-hidden="true" />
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
              className={`flex w-full items-start gap-4 rounded-xl border-2 p-3 text-left transition-all ${
                isSelected
                  ? 'border-green-500 bg-green-500/10 shadow-[var(--shadow-glow)]'
                  : 'border-[var(--color-border)] hover:border-[var(--color-primary)] hover:bg-[var(--color-accent)]/10'
              }`}
            >
              <img
                src={networkUrl}
                alt={talent.name}
                onError={handleTalentModalError}
                className="h-10 w-10 flex-shrink-0 rounded-lg"
              />
              <div className="min-w-0 flex-1">
                <div className="font-medium text-[var(--color-foreground)]">{talent.name}</div>
                <div className="text-sm text-[var(--color-muted-foreground)]">{talent.effect}</div>
              </div>
              {isSelected && (
                <Check className="mt-1 h-4 w-4 flex-shrink-0 text-green-500" strokeWidth={3} aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
