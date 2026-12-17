'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { CheckCheck, CheckCircle2, CircleX, Eraser, GripVertical, X } from 'lucide-react';

interface BatchActionPanelProps {
  selectedCount: number;
  position: { x: number; y: number };
  isDragging: boolean;
  onMouseDown: (e: React.MouseEvent) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onMarkOwned: () => void;
  onMarkUnowned: () => void;
  onExit: () => void;
}

export default function BatchActionPanel({
  selectedCount,
  position,
  isDragging,
  onMouseDown,
  onSelectAll,
  onClearSelection,
  onMarkOwned,
  onMarkUnowned,
  onExit,
}: BatchActionPanelProps) {
  return (
    /* 批量操作栏 - 可拖拽，悬浮在页面上 */
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.8, opacity: 0 }}
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
      }}
      onMouseDown={onMouseDown}
      className={`fixed z-[10003] w-[232px] rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)]/90 p-3 shadow-[var(--shadow-pop)] backdrop-blur-xl transition-shadow ${
        isDragging ? 'shadow-[var(--shadow-pop)]' : ''
      } select-none`}
    >
      {/* 拖拽标题栏 - parent detects clicks via .batch-panel-header */}
      <div
        className={`batch-panel-header mb-2.5 flex items-center justify-between rounded-lg px-1 py-1 ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div className="flex items-center gap-1.5">
          <GripVertical className="h-4 w-4 text-[var(--color-muted-foreground)]" aria-hidden="true" />
          <span className="text-xs font-semibold text-[var(--color-foreground)]">
            已选 <span className="font-bold text-[var(--color-primary)]">{selectedCount}</span> 只
          </span>
        </div>
        <button
          type="button"
          onClick={onExit}
          aria-label="退出批量模式"
          title="退出批量模式"
          className="flex h-6 w-6 items-center justify-center rounded-lg text-[var(--color-muted-foreground)] transition-colors hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="mb-2.5 h-px bg-[var(--color-border)]" aria-hidden="true" />

      {/* 快捷操作 - 全选/清空使用主题次要色 */}
      <div className="mb-2.5 flex items-center gap-2">
        <button
          type="button"
          onClick={onSelectAll}
          className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[var(--color-muted)] text-[11px] font-semibold text-[var(--color-foreground)] transition-colors hover:bg-[var(--color-accent)]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
        >
          <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
          全选
        </button>
        <button
          type="button"
          onClick={onClearSelection}
          className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[var(--color-muted)] text-[11px] font-semibold text-[var(--color-foreground)] transition-colors hover:bg-[var(--color-accent)]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
        >
          <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
          清空
        </button>
      </div>

      {/* 主要操作按钮 */}
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={onMarkOwned}
          className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-green-500/20 bg-green-500/10 text-xs font-semibold text-green-700 transition-all duration-200 hover:bg-green-500/15 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500/40 dark:text-green-400"
        >
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          标记为已拥有
        </button>
        <button
          type="button"
          onClick={onMarkUnowned}
          className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-red-500/20 bg-red-500/10 text-xs font-semibold text-red-600 transition-all duration-200 hover:bg-red-500/15 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 dark:text-red-400"
        >
          <CircleX className="h-3.5 w-3.5" aria-hidden="true" />
          标记为未拥有
        </button>
      </div>
    </motion.div>
  );
}
