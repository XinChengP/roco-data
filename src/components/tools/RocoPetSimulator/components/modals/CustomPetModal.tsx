'use client';

import React from 'react';
import { Plus } from 'lucide-react';
import Modal from '@/components/ui/Modal';

interface CustomPetModalProps {
  isDark: boolean;
  customPetId: string;
  customPetName: string;
  customPetMagic: number;
  onCustomPetIdChange: (value: string) => void;
  onCustomPetNameChange: (value: string) => void;
  onCustomPetMagicChange: (value: number) => void;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function CustomPetModal({
  isDark,
  customPetId,
  customPetName,
  customPetMagic,
  onCustomPetIdChange,
  onCustomPetNameChange,
  onCustomPetMagicChange,
  onCancel,
  onConfirm,
}: CustomPetModalProps) {
  const inputClass = 'w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-3 text-sm text-[var(--color-foreground)] placeholder:text-[var(--color-muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/50';
  const labelClass = 'mb-1 block text-sm font-medium text-[var(--color-foreground)]';

  return (
    <Modal
      open
      onClose={onCancel}
      title="添加自定义宠物"
      description="手动录入一只不在数据库中的宠物"
      icon={<Plus className="h-5 w-5" aria-hidden="true" />}
      size="md"
      footer={
        <>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-10 items-center justify-center rounded-xl bg-[var(--color-muted)] px-5 text-sm font-medium text-[var(--color-muted-foreground)] transition-colors hover:bg-[var(--color-accent)]/20 hover:text-[var(--color-foreground)]"
          >
            取消
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex h-10 items-center justify-center rounded-xl bg-[var(--color-primary)] px-5 text-sm font-semibold text-[var(--color-primary-foreground)] shadow-[var(--shadow-glow)] transition-all hover:brightness-105 active:scale-[0.98]"
          >
            添加
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <label className={labelClass}>
            宠物编号 <span className="text-red-500">*</span>
          </label>
          <input
            type="number"
            value={customPetId}
            onChange={(e) => onCustomPetIdChange(e.target.value)}
            placeholder="请输入宠物编号"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>
            宠物名称 <span className="text-xs text-[var(--color-muted-foreground)]">(选填)</span>
          </label>
          <input
            type="text"
            value={customPetName}
            onChange={(e) => onCustomPetNameChange(e.target.value)}
            placeholder="请输入宠物名称"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>费用</label>
          <select
            value={customPetMagic}
            onChange={(e) => onCustomPetMagicChange(parseInt(e.target.value))}
            className={`${inputClass} cursor-pointer`}
          >
            <option value={1}>1费</option>
            <option value={2}>2费</option>
            <option value={3}>3费</option>
            <option value={4}>4费</option>
            <option value={5}>5费</option>
          </select>
        </div>
      </div>
    </Modal>
  );
}
