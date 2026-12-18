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
      className="roco-scope rounded-lg!"
      title="选择外观"
      description={pet ? `为「${pet.name}」挑选参赛外观` : undefined}
      icon={<Palette className="h-5 w-5" aria-hidden="true" />}
      size="lg"
    >
      <div className="grid grid-cols-3 gap-2">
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
            // 选项卡片：发丝线 + 纸面底；选中态 = 1px 主题色边框 + 浅底（无位移/光晕）
            <button
              key={index}
              type="button"
              onClick={() => onSelectSkin(petId, index)}
              aria-pressed={isSelected}
              className={`relative flex flex-col items-center gap-1.5 rounded-md border px-3 py-2.5 transition-colors duration-150 ${
                isSelected
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]'
                  : 'border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-muted)]'
              }`}
            >
              <img
                src={networkUrl}
                alt={skinName}
                onError={handleImageError}
                className="h-14 w-14 rounded-md object-cover"
              />
              <span
                className={`text-center text-[13px] ${
                  isSelected ? 'font-medium text-[var(--color-primary-ink)]' : 'text-[var(--color-foreground)]'
                }`}
              >
                {skinName}
              </span>
              {isSelected && (
                // 选中角标：方形小标 + 实心主题色（选中态色块）
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-sm bg-[var(--color-primary)] text-[var(--color-primary-foreground)]">
                  <Check className="h-2.5 w-2.5" strokeWidth={3} aria-hidden="true" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
