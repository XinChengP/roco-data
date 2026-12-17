'use client';

import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

const SIZES = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-2xl',
  '2xl': 'max-w-4xl',
  '3xl': 'max-w-5xl',
} as const;

export interface ModalProps {
  /** 默认 true（配合父组件条件渲染使用）；也可常驻挂载并通过 open 控制 */
  open?: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  /** 标题栏右侧的额外操作（放在关闭按钮左边） */
  headerActions?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  size?: keyof typeof SIZES;
  className?: string;
  bodyClassName?: string;
  hideClose?: boolean;
  zIndex?: number;
}

/**
 * 统一弹窗外壳：
 * - 通过 Portal 渲染到 body，避免被父级 transform / backdrop-filter 限制
 * - 支持 Esc 关闭、点击遮罩关闭、背景滚动锁定
 * - role="dialog" + aria-modal + 焦点管理
 * - 统一的标题栏 / 关闭按钮 / 底部操作栏样式
 */
export default function Modal({
  open = true,
  onClose,
  title,
  description,
  icon,
  headerActions,
  footer,
  children,
  size = 'lg',
  className = '',
  bodyClassName = '',
  hideClose = false,
  zIndex = 60,
}: ModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const lastActiveRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    lastActiveRef.current = document.activeElement as HTMLElement | null;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        return;
      }

      // 将 Tab 焦点限制在弹窗内部（aria-modal=true 对应的真实行为）
      if (e.key !== 'Tab') return;
      const panel = panelRef.current;
      if (!panel) return;

      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter(el => !el.hasAttribute('hidden') && el.getClientRects().length > 0);

      if (focusable.length === 0) {
        e.preventDefault();
        panel.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (e.shiftKey && (active === first || active === panel)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || active === panel)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      panelRef.current?.focus();
    }, 30);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(focusTimer);
      lastActiveRef.current?.focus?.();
    };
  }, [open, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="modal-root"
          className="fixed inset-0 flex items-center justify-center p-3 sm:p-5"
          style={{ zIndex }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          {/* 遮罩 */}
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 bg-slate-950/55 backdrop-blur-[6px]"
            onClick={onClose}
          />

          {/* 面板 */}
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            aria-describedby={description ? descriptionId : undefined}
            tabIndex={-1}
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            className={`relative flex max-h-[min(88vh,900px)] w-full flex-col overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-[var(--shadow-pop)] outline-none ${SIZES[size]} ${className}`}
          >
            {(title || !hideClose) && (
              <header className="flex flex-shrink-0 items-start gap-3 border-b border-[var(--color-border)] px-5 py-4 sm:px-6">
                {icon && (
                  <div className="mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                    {icon}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  {title && (
                    <h3 id={titleId} className="text-base font-bold text-[var(--color-foreground)] sm:text-lg">
                      {title}
                    </h3>
                  )}
                  {description && (
                    <p id={descriptionId} className="mt-0.5 text-xs leading-5 text-[var(--color-muted-foreground)]">{description}</p>
                  )}
                </div>
                {headerActions}
                {!hideClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="关闭"
                    title="关闭 (Esc)"
                    className="-mr-1 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-[var(--color-muted-foreground)] transition-colors hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </header>
            )}

            <div className={`min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5 ${bodyClassName}`}>
              {children}
            </div>

            {footer && (
              <footer className="flex flex-shrink-0 flex-wrap items-center justify-end gap-2 border-t border-[var(--color-border)] bg-[var(--color-muted)]/30 px-5 py-3.5 sm:px-6">
                {footer}
              </footer>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
