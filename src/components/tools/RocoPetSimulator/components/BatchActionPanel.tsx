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
  // 描边按钮：发丝边框 + 纸面底 + 墨色字，悬停浅底
  const buttonClass =
    'inline-flex items-center justify-center gap-1 rounded border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-foreground)] transition-colors duration-150 hover:bg-[var(--color-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40';

  return (
    /* 批量操作栏 - 可拖拽，不透明纸面悬浮在页面上（无玻璃模糊） */
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
      }}
      onMouseDown={onMouseDown}
      className="fixed z-[10003] w-[232px] rounded-md border border-[var(--color-border)] bg-[var(--color-card)] p-2.5 shadow-[var(--shadow-pop)] select-none"
    >
      {/* 拖拽标题栏 - parent detects clicks via .batch-panel-header */}
      <div
        className={`batch-panel-header mb-2 flex items-center justify-between rounded px-1 py-1 ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div className="flex items-center gap-1.5">
          <GripVertical className="h-4 w-4 text-[var(--color-muted-foreground)]" aria-hidden="true" />
          <span className="text-xs font-medium text-[var(--color-foreground)]">
            已选 <span className="font-semibold tabular-nums text-[var(--color-primary-ink)]">{selectedCount}</span> 只
          </span>
        </div>
        <button
          type="button"
          onClick={onExit}
          aria-label="退出批量模式"
          title="退出批量模式"
          className="flex h-6 w-6 items-center justify-center rounded text-[var(--color-muted-foreground)] transition-colors duration-150 hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="mb-2 h-px bg-[var(--color-border)]" aria-hidden="true" />

      {/* 快捷操作 - 次级描边按钮 */}
      <div className="mb-1.5 flex items-center gap-1.5">
        <button
          type="button"
          onClick={onSelectAll}
          className={`${buttonClass} h-7 flex-1 px-2 text-xs font-medium`}
        >
          <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
          全选
        </button>
        <button
          type="button"
          onClick={onClearSelection}
          className={`${buttonClass} h-7 flex-1 px-2 text-xs font-medium`}
        >
          <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
          清空
        </button>
      </div>

      {/* 主要操作按钮 - 同为描边样式，语义只落在图标颜色上 */}
      <div className="flex flex-col gap-1.5">
        <button
          type="button"
          onClick={onMarkOwned}
          className={`${buttonClass} h-8 w-full px-2 text-xs font-medium`}
        >
          <CheckCircle2 className="h-3.5 w-3.5 text-green-600 dark:text-green-400" aria-hidden="true" />
          标记为已拥有
        </button>
        <button
          type="button"
          onClick={onMarkUnowned}
          className={`${buttonClass} h-8 w-full px-2 text-xs font-medium`}
        >
          <CircleX className="h-3.5 w-3.5 text-red-600 dark:text-red-400" aria-hidden="true" />
          标记为未拥有
        </button>
      </div>
    </motion.div>
  );
}
