import React from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  eyebrow?: string;
  actions?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export default function PageHeader({
  title,
  description,
  eyebrow,
  actions,
  size = 'md',
  className = '',
}: PageHeaderProps) {
  const titleSize =
    size === 'lg'
      ? 'text-2xl sm:text-[34px] sm:leading-tight'
      : size === 'sm'
      ? 'text-xl'
      : 'text-2xl';

  return (
    <header className={`flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between ${className}`}>
      <div className="min-w-0">
        {eyebrow && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-primary)]/20 bg-[var(--color-card)]/75 px-3 py-1 text-[11px] font-semibold tracking-wide text-[var(--color-primary)] shadow-sm backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-primary)]" />
            {eyebrow}
          </span>
        )}
        <h1
          className={`${eyebrow ? 'mt-2.5' : ''} ${titleSize} font-extrabold tracking-tight text-[var(--color-foreground)]`}
        >
          {title}
        </h1>
        {description && (
          <p className="mt-2 text-sm text-[var(--color-muted-foreground)] sm:text-[15px]">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}
