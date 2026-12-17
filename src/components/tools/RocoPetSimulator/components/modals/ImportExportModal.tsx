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
  const toggleButtonClass = (active: boolean) =>
    `px-3 py-1 text-xs transition-colors ${
      active
        ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
        : 'bg-[var(--color-muted)] text-[var(--color-muted-foreground)] hover:bg-[var(--color-accent)]/20'
    }`;

  return (
    <Modal
      open
      onClose={onClose}
      title={mode === 'import' ? '导入宠物' : '导出宠物'}
      description={mode === 'import' ? '从文本批量添加宠物' : '将拥有的宠物列表导出到剪贴板'}
      icon={mode === 'import'
        ? <ArrowDownToLine className="h-5 w-5" aria-hidden="true" />
        : <ArrowUpFromLine className="h-5 w-5" aria-hidden="true" />}
      size="lg"
      headerActions={
        <div className="flex overflow-hidden rounded-lg border border-[var(--color-border)]">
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
              className="inline-flex h-10 items-center justify-center rounded-xl bg-[var(--color-muted)] px-5 text-sm font-medium text-[var(--color-muted-foreground)] transition-colors hover:bg-[var(--color-accent)]/20 hover:text-[var(--color-foreground)]"
            >
              取消
            </button>
            <button
              type="button"
              onClick={onImport}
              className="inline-flex h-10 items-center justify-center rounded-xl bg-green-500 px-5 text-sm font-semibold text-white transition-colors hover:bg-green-600"
            >
              导入
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 items-center justify-center rounded-xl bg-[var(--color-muted)] px-5 text-sm font-medium text-[var(--color-muted-foreground)] transition-colors hover:bg-[var(--color-accent)]/20 hover:text-[var(--color-foreground)]"
            >
              关闭
            </button>
            <button
              type="button"
              onClick={onCopy}
              disabled={!exportText}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 text-sm font-semibold text-[var(--color-primary-foreground)] shadow-[var(--shadow-glow)] transition-all hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-[var(--color-muted)] disabled:text-[var(--color-muted-foreground)] disabled:shadow-none"
            >
              <Clipboard className="h-4 w-4" aria-hidden="true" />
              复制到剪贴板
            </button>
          </>
        )
      }
    >
      {mode === 'import' ? (
        <div className="space-y-4">
          <p className="text-sm text-[var(--color-muted-foreground)]">
            输入宠物ID或名称，多个宠物用逗号、换行或空格分隔。系统会自动识别并匹配宠物。
          </p>
          <textarea
            value={importText}
            onChange={(e) => onImportTextChange(e.target.value)}
            placeholder={'例如：2585, 海芙约忒, 巴哈姆特\n或者每行一个宠物名称'}
            className="h-48 w-full resize-none rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-3 text-sm text-[var(--color-foreground)] placeholder:text-[var(--color-muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/50"
          />
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-[var(--color-muted-foreground)]">
            导出当前账号拥有的宠物列表。选择导出格式后，可以复制到剪贴板。
          </p>
          <div className="flex gap-2">
            {(['id', 'name'] as const).map(format => (
              <button
                key={format}
                type="button"
                onClick={() => onExportFormatChange(format)}
                aria-pressed={exportFormat === format}
                className={`rounded-full px-3 py-1.5 text-xs transition-all ${
                  exportFormat === format
                    ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                    : 'bg-[var(--color-muted)] text-[var(--color-muted-foreground)] hover:bg-[var(--color-accent)]/20'
                }`}
              >
                {format === 'id' ? 'ID格式' : '名称格式'}
              </button>
            ))}
          </div>
          <div className="max-h-48 overflow-y-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)] p-3">
            <pre className="whitespace-pre-wrap break-all text-xs text-[var(--color-foreground)]">
              {exportText || '当前账号没有宠物'}
            </pre>
          </div>
        </div>
      )}
    </Modal>
  );
}
