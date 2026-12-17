import React from 'react';

export default function BackgroundLayer() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* 底色 */}
      <div className="absolute inset-0 bg-[var(--color-background)]" />

      {/* 柔和光晕 */}
      <div
        className="absolute -left-40 -top-48 h-[560px] w-[560px] rounded-full opacity-60 blur-[110px] dark:opacity-35"
        style={{ background: 'radial-gradient(circle at 35% 35%, rgba(102, 204, 255, 0.62), transparent 65%)' }}
      />
      <div
        className="absolute -right-36 -top-28 h-[480px] w-[480px] rounded-full opacity-50 blur-[120px] dark:opacity-25"
        style={{ background: 'radial-gradient(circle at 60% 40%, rgba(167, 139, 250, 0.5), transparent 65%)' }}
      />
      <div
        className="absolute -bottom-56 left-1/3 h-[460px] w-[560px] rounded-full opacity-45 blur-[130px] dark:opacity-20"
        style={{ background: 'radial-gradient(circle, rgba(56, 189, 248, 0.4), transparent 65%)' }}
      />

      {/* 细网格纹理（顶部渐隐） */}
      <div
        className="absolute inset-0 opacity-[0.45] dark:opacity-[0.18]"
        style={{
          backgroundImage:
            'linear-gradient(to right, var(--color-border) 1px, transparent 1px), linear-gradient(to bottom, var(--color-border) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
          maskImage: 'radial-gradient(ellipse 85% 60% at 50% 0%, black 15%, transparent 78%)',
          WebkitMaskImage: 'radial-gradient(ellipse 85% 60% at 50% 0%, black 15%, transparent 78%)',
        }}
      />
    </div>
  );
}
