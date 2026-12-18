'use client';

import React from 'react';
import { ArrowDownToLine, ArrowUpFromLine, Clipboard } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import type { ExportFormat, ImportExportMode } from '../../types';

interface ImportExportModalProps {
  isDark: boolean;
  mode: ImportExportMode;
  importText: string;
  exportFormat: ExportFormat;
  exportText: string;
  onClose: () => void;
  onSwitchMode: (mode: ImportExportMode) => void;
  onImportTextChange: (value: string) => void;
  onExportFormatChange: (format: ExportFormat) => void;
  onImport: () => void;
  onCopy: () => void;
}

export default function ImportExportModal({
  isDark,
  mode,
  importText,
  exportFormat,
  exportText,
  onClose,
  onSwitchMode,
  onImportTextChange,
  onExportFormatChange,
  onImport,
  onCopy,
}: ImportExportModalProps) {
  // 次级按钮：发丝边框 + 纸面底 + 墨色字，悬停浅底
  const secondaryButtonClass =
    'inline-flex h-7 items-center justify-center rounded border border-[var(--color-border)] bg-[var(--color-card)] px-2.5 text-xs font-medium text-[var(--color-foreground)] transition-colors duration-150 hover:bg-[var(--color-muted)]';
  // 本弹窗唯一的实心主按钮
  const primaryButtonClass =
    'inline-flex h-8 items-center justify-center gap-1.5 rounded bg-[var(--color-primary)] px-3 text-xs font-semibold text-[var(--color-primary-foreground)] transition-colors duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:bg-[var(--color-muted)] disabled:text-[var(--color-muted-foreground)] disabled:hover:opacity-100';

  // 标题栏的导入/导出切换：选中态 = 浅底 + ink 文字，不铺实心色
  const toggleButtonClass = (active: boolean) =>
    `h-6 px-2.5 text-[11px] font-medium transition-colors duration-150 ${
      active
        ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary-ink)]'
        : 'bg-[var(--color-card)] text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)]'
    }`;

  return (
    <Modal
      open
      onClose={onClose}
      className="roco-scope rounded-lg!"
      title={mode === 'import' ? '导入宠物' : '导出宠物'}
      description={mode === 'import' ? '从文本批量添加宠物' : '将拥有的宠物列表导出到剪贴板'}
      icon={mode === 'import'
        ? <ArrowDownToLine className="h-5 w-5" aria-hidden="true" />
        : <ArrowUpFromLine className="h-5 w-5" aria-hidden="true" />}
      size="lg"
      headerActions={
        <div className="flex overflow-hidden rounded border border-[var(--color-border)]">
          <button
            type="button"
            onClick={() => onSwitchMode('import')}
            className={toggleButtonClass(mode === 'import')}
          >
            导入
          </button>
          <button
            type="button"
            onClick={() => onSwitchMode('export')}
            className={toggleButtonClass(mode === 'export')}
          >
            导出
          </button>
        </div>
      }
      footer={
        mode === 'import' ? (
          <>
            <button
              type="button"
              onClick={onClose}
              className={secondaryButtonClass}
            >
              取消
            </button>
            <button
              type="button"
              onClick={onImport}
              className={primaryButtonClass}
            >
              导入
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onClose}
              className={secondaryButtonClass}
            >
              关闭
            </button>
            <button
              type="button"
              onClick={onCopy}
              disabled={!exportText}
              className={primaryButtonClass}
            >
              <Clipboard className="h-3.5 w-3.5" aria-hidden="true" />
              复制到剪贴板
            </button>
          </>
        )
      }
    >
      {mode === 'import' ? (
        <div className="space-y-2">
          <p className="text-[13px] leading-5 text-[var(--color-muted-foreground)]">
            输入宠物ID或名称，多个宠物用逗号、换行或空格分隔。系统会自动识别并匹配宠物。
          </p>
          <textarea
            value={importText}
            onChange={(e) => onImportTextChange(e.target.value)}
            placeholder={'例如：2585, 海芙约忒, 巴哈姆特\n或者每行一个宠物名称'}
            className="h-40 w-full resize-none rounded border border-[var(--color-border)] bg-[var(--color-card)] px-2.5 py-2 text-[13px] leading-5 text-[var(--color-foreground)] outline-none transition-colors duration-150 placeholder:text-[var(--color-muted-foreground)] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20"
          />
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-[13px] leading-5 text-[var(--color-muted-foreground)]">
            导出当前账号拥有的宠物列表。选择导出格式后，可以复制到剪贴板。
          </p>
          <div className="flex gap-1">
            {(['id', 'name'] as const).map(format => (
              <button
                key={format}
                type="button"
                onClick={() => onExportFormatChange(format)}
                aria-pressed={exportFormat === format}
                className={`inline-flex h-6 items-center rounded border px-2.5 text-[11px] font-medium transition-colors duration-150 ${
                  exportFormat === format
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary-ink)]'
                    : 'border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)]'
                }`}
              >
                {format === 'id' ? 'ID格式' : '名称格式'}
              </button>
            ))}
          </div>
          <div className="max-h-48 overflow-y-auto rounded-md border border-[var(--color-border)] bg-[var(--color-muted)] px-3 py-2">
            <pre className="whitespace-pre-wrap break-all text-xs text-[var(--color-foreground)]">
              {exportText || '当前账号没有宠物'}
            </pre>
          </div>
        </div>
      )}
    </Modal>
  );
}
