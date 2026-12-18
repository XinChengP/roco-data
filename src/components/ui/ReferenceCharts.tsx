'use client';

import React from 'react';
import { TYPE_CHART, TYPE_CHART_HEADER, type TypeRelation } from '@/data/typeChart';
import { NATURE_GRID, NATURE_STATS, NATURE_DOWNS } from '@/data/natureChart';
import { ATTRIBUTE_INNATE_IMMUNITIES } from '@/data/rocoPetAttributes';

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
      {/* 列宽压到 40px（放得下「克制 / 抵抗」两个字），21 列在弹窗里一屏放下，不需要左右拖动 */}
      <div className="overflow-x-auto rounded-xl border border-[var(--color-border)]">
        <table className="w-max min-w-full border-collapse text-center text-[11px] leading-4">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 bg-[var(--color-muted)] px-2 py-1.5 font-semibold text-[var(--color-foreground)]">
                防守 ＼ 进攻
              </th>
              {TYPE_CHART_HEADER.map(attr => (
                <th key={attr} className="min-w-[40px] bg-[var(--color-muted)] px-1 py-1.5 font-semibold text-[var(--color-foreground)]">
                  {attr}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {TYPE_CHART_HEADER.map(def => (
              <tr key={def} className="border-t border-[var(--color-border)]">
                <th className="sticky left-0 z-10 bg-[var(--color-card)] px-2 py-1 font-semibold text-[var(--color-foreground)]">
                  {def}
                </th>
                {(TYPE_CHART[def] ?? []).map((rel, index) => (
                  <td
                    key={index}
                    className={`border-l border-[var(--color-border)] px-1 py-1 ${rel ? relationStyle[rel] : 'text-[var(--color-muted-foreground)]/40'}`}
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

/** 系别固有免疫表：各系别自带的异常状态免疫（按属性相克表的系别顺序排列） */
export function AttributeImmunityView() {
  const rows = TYPE_CHART_HEADER
    .map(attr => ({ attr, statuses: ATTRIBUTE_INNATE_IMMUNITIES[attr] ?? [] }))
    .filter(row => row.statuses.length > 0);
  const withoutImmunity = TYPE_CHART_HEADER.filter(
    attr => (ATTRIBUTE_INNATE_IMMUNITIES[attr] ?? []).length === 0,
  );

  return (
    <div className="space-y-3">
      <p className="text-xs leading-5 text-[var(--color-muted-foreground)]">
        系别自带的异常状态免疫，不需要技能或血脉提供；多系别宠物的固有免疫同时生效。
      </p>
      <div className="overflow-x-auto rounded-xl border border-[var(--color-border)]">
        <table className="w-full min-w-[280px] border-collapse text-center text-xs sm:text-sm">
          <thead>
            <tr>
              <th className="bg-[var(--color-muted)] px-3 py-2 font-semibold text-[var(--color-foreground)]">系别</th>
              <th className="bg-[var(--color-muted)] px-3 py-2 font-semibold text-[var(--color-foreground)]">固有免疫</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.attr} className="border-t border-[var(--color-border)]">
                <th className="whitespace-nowrap bg-[var(--color-card)] px-3 py-2 font-semibold text-[var(--color-foreground)]">
                  {row.attr}系
                </th>
                <td className="border-l border-[var(--color-border)] px-3 py-2 text-left text-[var(--color-foreground)]">
                  {row.statuses.join('、')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] leading-5 text-[var(--color-muted-foreground)]">
        其余 {withoutImmunity.length} 个系别没有固有免疫：{withoutImmunity.join('、')}。
      </p>
      <p className="text-[11px] text-[var(--color-muted-foreground)]">数据来自洛克王国小程序宠物资料的免疫异常字段。</p>
    </div>
  );
}
