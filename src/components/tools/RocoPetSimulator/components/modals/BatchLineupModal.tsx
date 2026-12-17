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
      title="批量添加阵容"
      description="输入宠物名称，多个名称用逗号或换行分隔"
      icon={<ListPlus className="h-5 w-5" aria-hidden="true" />}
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
            className="inline-flex h-10 items-center justify-center rounded-xl bg-green-500 px-5 text-sm font-semibold text-white transition-colors hover:bg-green-600"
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
        className={`h-32 w-full resize-none rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-3 text-sm text-[var(--color-foreground)] placeholder:text-[var(--color-muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/50`}
      />
    </Modal>
  );
}
