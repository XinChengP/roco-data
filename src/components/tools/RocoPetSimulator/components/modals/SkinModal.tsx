'use client';

import { localPetIcon, localTalentIcon } from '../../localIcons';
import React from 'react';
import { Check, Palette } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import { getPetById, skinPets } from '@/data/rocoPets';
import { getPetIconUrl, getPetSkinIconUrl } from '../../petAssets';

interface SkinModalProps {
  petId: number;
  selectedSkinIndex: number;
  isDark: boolean;
  onSelectSkin: (petId: number, skinIndex: number) => void;
  onClose: () => void;
}

export default function SkinModal({
  petId,
  selectedSkinIndex,
  isDark,
  onSelectSkin,
  onClose,
}: SkinModalProps) {
  const pet = getPetById(petId);

  return (
    <Modal
      open
      onClose={onClose}
      title="选择外观"
      description={pet ? `为「${pet.name}」挑选参赛外观` : undefined}
      icon={<Palette className="h-5 w-5" aria-hidden="true" />}
      size="lg"
    >
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        {skinPets[petId]?.map((skinName, index) => {
          if (!pet) return null;
          const isSelected = (selectedSkinIndex || 0) === index;
          const imageId = pet.imageId || pet.id;
          // 网络URL（index 0 为原皮，其余为对应序号皮肤）
          const networkUrl = index === 0
            ? getPetIconUrl(imageId)
            : getPetSkinIconUrl(pet.id, index);
          // 本地备用URL
          const localUrl = localPetIcon(imageId);

          const handleImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
            const img = e.currentTarget;
            if (img.src !== localUrl) {
              img.src = localUrl;
            }
          };

          return (
            <button
              key={index}
              type="button"
              onClick={() => onSelectSkin(petId, index)}
              aria-pressed={isSelected}
              className={`relative flex flex-col items-center gap-2 rounded-xl border-2 p-3 transition-all duration-200 hover:-translate-y-0.5 ${
                isSelected
                  ? 'border-green-500 bg-green-500/10 shadow-[var(--shadow-glow)]'
                  : 'border-[var(--color-border)] hover:border-[var(--color-primary)] hover:bg-[var(--color-accent)]/10'
              }`}
            >
              <img
                src={networkUrl}
                alt={skinName}
                onError={handleImageError}
                className="h-16 w-16 rounded-lg object-cover"
              />
              <span className="text-center text-sm text-[var(--color-foreground)]">{skinName}</span>
              {isSelected && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-green-500 text-white shadow-md">
                  <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
