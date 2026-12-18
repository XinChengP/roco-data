'use client';

import React, { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import { Moon, Sun } from 'lucide-react';

interface ThemeToggleProps {
  className?: string;
  /** default：全站默认外观；compact：紧凑描边样式（用于紧凑工具栏） */
  variant?: 'default' | 'compact';
}

export default function ThemeToggle({ className = '', variant = 'default' }: ThemeToggleProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === 'dark';

  const baseClass =
    variant === 'compact'
      ? 'inline-flex h-8 w-8 items-center justify-center rounded border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-muted-foreground)] transition-colors duration-150 hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40'
      : 'inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-card)]/80 text-[var(--color-muted-foreground)] shadow-sm backdrop-blur transition-all duration-200 hover:border-[var(--color-primary)]/50 hover:text-[var(--color-primary)] active:scale-95';

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={isDark ? '切换到亮色模式' : '切换到暗色模式'}
      title={isDark ? '切换到亮色模式' : '切换到暗色模式'}
      className={`${baseClass} ${className}`}
    >
      {/* 用 CSS 控制图标显隐，避免水合闪烁 */}
      <Sun className="hidden h-4 w-4 dark:block" aria-hidden="true" />
      <Moon className="h-4 w-4 dark:hidden" aria-hidden="true" />
    </button>
  );
}
