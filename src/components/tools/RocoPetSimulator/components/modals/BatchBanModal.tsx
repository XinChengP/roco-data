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
      className="roco-scope rounded-lg!"
      title="批量添加禁赛宠物"
      description="输入宠物序号或名称，多个用逗号分隔"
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
            添加
          </button>
        </>
      }
    >
      <textarea
        value={batchInput}
        onChange={(e) => onBatchInputChange(e.target.value)}
        placeholder={'输入宠物序号/名称，多个请用逗号分隔\n例如：2585, 2810, 海芙约忒, 巴哈姆特'}
        className="h-28 w-full resize-none rounded border border-[var(--color-border)] bg-[var(--color-card)] px-2.5 py-2 text-[13px] leading-5 text-[var(--color-foreground)] outline-none transition-colors duration-150 placeholder:text-[var(--color-muted-foreground)] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20"
      />
    </Modal>
  );
}
