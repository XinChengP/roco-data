'use client';

import React from 'react';
import { ListPlus } from 'lucide-react';
import Modal from '@/components/ui/Modal';

interface BatchLineupModalProps {
  isDark: boolean;
  batchInput: string;
  onBatchInputChange: (value: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function BatchLineupModal({
  isDark,
  batchInput,
  onBatchInputChange,
  onCancel,
  onConfirm,
}: BatchLineupModalProps) {
  return (
    <Modal
      open
      onClose={onCancel}
      className="roco-scope rounded-lg!"
      title="批量添加阵容"
      description="输入宠物名称，多个名称用逗号或换行分隔"
      icon={<ListPlus className="h-5 w-5" aria-hidden="true" />}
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
            确认
          </button>
        </>
      }
    >
      <textarea
        value={batchInput}
        onChange={(e) => onBatchInputChange(e.target.value)}
        placeholder="请输入宠物名称，多个名称用逗号或换行分隔"
        className="h-28 w-full resize-none rounded border border-[var(--color-border)] bg-[var(--color-card)] px-2.5 py-2 text-[13px] leading-5 text-[var(--color-foreground)] outline-none transition-colors duration-150 placeholder:text-[var(--color-muted-foreground)] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20"
      />
    </Modal>
  );
}
