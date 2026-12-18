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
  const inputClass =
    'h-8 w-full rounded border border-[var(--color-border)] bg-[var(--color-card)] px-2 text-[13px] text-[var(--color-foreground)] outline-none transition-colors duration-150 placeholder:text-[var(--color-muted-foreground)] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20';
  const labelClass = 'mb-1 block text-[11px] font-medium text-[var(--color-muted-foreground)]';

  return (
    <Modal
      open
      onClose={onCancel}
      className="roco-scope rounded-lg!"
      title="添加自定义宠物"
      description="手动录入一只不在数据库中的宠物"
      icon={<Plus className="h-5 w-5" aria-hidden="true" />}
      size="md"
      footer={
        <>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-7 items-center justify-center rounded border border-[var(--color-border)] bg-[var(--color-card)] px-2.5 text-xs font-medium text-[var(--color-foreground)] transition-colors duration-150 hover:bg-[var(--color-muted)]"
          >
            取消
          </button>
          {/* 本弹窗唯一的实心主按钮 */}
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex h-8 items-center justify-center rounded bg-[var(--color-primary)] px-3 text-xs font-semibold text-[var(--color-primary-foreground)] transition-colors duration-150 hover:opacity-90"
          >
            添加
          </button>
        </>
      }
    >
      <div className="space-y-3">
        <div>
          <label className={labelClass}>
            宠物编号 <span className="text-red-600 dark:text-red-400">*</span>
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
            宠物名称 <span className="font-normal">(选填)</span>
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
