'use client';

import React from 'react';
import { TYPE_CHART, TYPE_CHART_HEADER, type TypeRelation } from '@/data/typeChart';
import { NATURE_GRID, NATURE_STATS, NATURE_DOWNS } from '@/data/natureChart';

const relationStyle: Record<Exclude<TypeRelation, ''>, string> = {
  克制: 'bg-red-500/15 text-red-600 dark:text-red-400 font-semibold',
  抵抗: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
};

/** 属性相克表：进攻方为列，防守方为行 */
export function TypeChartView() {
  return (
    <div className="space-y-3">
      <p className="text-xs leading-5 text-[var(--color-muted-foreground)]">
        行是防守方宠物属性，列是进攻方技能属性。克制造成 2 倍伤害，抵抗造成 1/2 伤害；双重克制 ×3、双重抵抗 ×1/3。
      </p>
      <div className="overflow-x-auto rounded-xl border border-[var(--color-border)]">
        <table className="w-max min-w-full border-collapse text-center text-[11px]">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 bg-[var(--color-muted)] px-2 py-2 font-semibold text-[var(--color-foreground)]">
                防守 ＼ 进攻
              </th>
              {TYPE_CHART_HEADER.map(attr => (
                <th key={attr} className="min-w-[52px] bg-[var(--color-muted)] px-2 py-2 font-semibold text-[var(--color-foreground)]">
                  {attr}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {TYPE_CHART_HEADER.map(def => (
              <tr key={def} className="border-t border-[var(--color-border)]">
                <th className="sticky left-0 z-10 bg-[var(--color-card)] px-2 py-1.5 font-semibold text-[var(--color-foreground)]">
                  {def}
                </th>
                {(TYPE_CHART[def] ?? []).map((rel, index) => (
                  <td
                    key={index}
                    className={`border-l border-[var(--color-border)] px-1 py-1.5 ${rel ? relationStyle[rel] : 'text-[var(--color-muted-foreground)]/40'}`}
                  >
                    {rel || '·'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-[var(--color-muted-foreground)]">数据来自洛克王国中文维基「属性相克表」。</p>
    </div>
  );
}

/** 性格表：行为减属性，列为加属性 */
export function NatureChartView() {
  return (
    <div className="space-y-3">
      <p className="text-xs leading-5 text-[var(--color-muted-foreground)]">
        行为降低的属性，列为提升的属性，交叉格即对应性格。25 种性格中有 5 种不影响能力（对角线上的平衡性格）。
      </p>
      <div className="overflow-x-auto rounded-xl border border-[var(--color-border)]">
        <table className="w-full min-w-[420px] border-collapse text-center text-xs sm:text-sm">
          <thead>
            <tr>
              <th className="bg-[var(--color-muted)] px-3 py-2 font-semibold text-[var(--color-foreground)]">减 ＼ 加</th>
              {NATURE_STATS.map(stat => (
                <th key={stat} className="bg-[var(--color-muted)] px-3 py-2 font-semibold text-green-600 dark:text-green-400">
                  {stat}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {NATURE_DOWNS.map((down, row) => (
              <tr key={down} className="border-t border-[var(--color-border)]">
                <th className="whitespace-nowrap bg-[var(--color-card)] px-3 py-2 font-semibold text-red-600 dark:text-red-400">
                  {down}
                </th>
                {NATURE_GRID[row].map((nature, col) => (
                  <td
                    key={col}
                    className={`border-l border-[var(--color-border)] px-3 py-2 ${
                      row === col
                        ? 'bg-[var(--color-primary-soft)] font-semibold text-[var(--color-primary)]'
                        : 'text-[var(--color-foreground)]'
                    }`}
                  >
                    {nature}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-[var(--color-muted-foreground)]">数据来自洛克王国中文维基「性格」页面。</p>
    </div>
  );
}
