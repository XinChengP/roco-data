'use client';

import React from 'react';
import { ListPlus } from 'lucide-react';
import Modal from '@/components/ui/Modal';

interface BatchBanModalProps {
  isDark: boolean;
  batchInput: string;
  onBatchInputChange: (value: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function BatchBanModal({
  isDark,
  batchInput,
  onBatchInputChange,
  onCancel,
  onConfirm,
}: BatchBanModalProps) {
  return (
    <Modal
      open
      onClose={onCancel}
      title="批量添加禁赛宠物"
      description="输入宠物序号或名称，多个用逗号分隔"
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
            添加
          </button>
        </>
      }
    >
      <textarea
        value={batchInput}
        onChange={(e) => onBatchInputChange(e.target.value)}
        placeholder={'输入宠物序号/名称，多个请用逗号分隔\n例如：2585, 2810, 海芙约忒, 巴哈姆特'}
        className={`h-32 w-full resize-none rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-3 text-sm text-[var(--color-foreground)] placeholder:text-[var(--color-muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/50`}
      />
    </Modal>
  );
}
