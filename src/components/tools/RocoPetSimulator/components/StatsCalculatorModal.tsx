'use client';

import React, { useMemo, useState } from 'react';
import { Calculator, RotateCcw } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import type { PetStats } from '@/data/rocoPetStats';
import {
  ALLOC_STAT_KEYS,
  EFFORT_PER_STAT_MAX,
  EFFORT_TOTAL_MAX,
  EQUIPMENT_OPTIONS,
  EQUIPMENT_SLOTS,
  GUARDIAN_LEVEL_MAX,
  INTIMACY_ALLOC_PER_STAT_MAX,
  INTIMACY_ALLOC_TOTAL,
  INTIMACY_TYPES,
  INTIMACY_TYPE_MAP,
  NATURES,
  STAT_KEYS,
  STAT_LABELS,
  TALENT_MAX,
  calcExtremeStats,
  calcPetStatResults,
  emptyEffort,
  emptyEquipment,
  emptyIntimacyAlloc,
  type EffortMap,
  type EquipmentSelection,
  type IntimacyAlloc,
  type IntimacyType,
  type StatCalcInput,
  type StatKey,
} from '../statCalc';

interface StatsCalculatorModalProps {
  open: boolean;
  onClose: () => void;
  petName: string;
  raceStats: PetStats;
}

const inputClass =
  'h-8 w-full rounded border border-[var(--color-border)] bg-[var(--color-card)] px-2 text-[13px] font-medium tabular-nums text-[var(--color-foreground)] outline-none transition-colors duration-150 focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20';

// 表单字段标签
const fieldLabelClass = 'block text-[11px] font-medium text-[var(--color-muted-foreground)]';

// 区块小标题
const sectionTitleClass = 'text-[13px] font-semibold text-[var(--color-foreground)]';

// 纸面 + 发丝线的数值小格
const cellClass = 'rounded-md border border-[var(--color-border)] bg-[var(--color-card)] px-2 py-1.5';

const ALLOC_OPTIONS = [0, 10, 20] as const;

export default function StatsCalculatorModal({
  open,
  onClose,
  petName,
  raceStats,
}: StatsCalculatorModalProps) {
  const [level, setLevel] = useState(100);
  const [natured, setNatured] = useState('认真');
  const [talent, setTalent] = useState(TALENT_MAX);
  const [guardianLevel, setGuardianLevel] = useState(GUARDIAN_LEVEL_MAX);
  const [intimacyType, setIntimacyType] = useState<IntimacyType>('友好');
  const [intimacyAlloc, setIntimacyAlloc] = useState<IntimacyAlloc>(() => emptyIntimacyAlloc());
  const [effort, setEffort] = useState<EffortMap>(() => emptyEffort());
  const [equipment, setEquipment] = useState<EquipmentSelection>(() => emptyEquipment());

  const extreme = useMemo(() => calcExtremeStats(raceStats), [raceStats]);

  const allocUsed = ALLOC_STAT_KEYS.reduce((sum, key) => sum + intimacyAlloc[key], 0);
  const effortUsed = STAT_KEYS.reduce((sum, key) => sum + effort[key], 0);

  const calcInput: StatCalcInput = {
    level,
    nature: natured,
    talent,
    guardianLevel,
    intimacyType,
    intimacyAlloc,
    effort,
    equipment,
  };
  const results = useMemo(() => calcPetStatResults(raceStats, calcInput), [
    raceStats,
    level,
    natured,
    talent,
    guardianLevel,
    intimacyType,
    intimacyAlloc,
    effort,
    equipment,
  ]);

  const reset = () => {
    setLevel(100);
    setNatured('认真');
    setTalent(TALENT_MAX);
    setGuardianLevel(GUARDIAN_LEVEL_MAX);
    setIntimacyType('友好');
    setIntimacyAlloc(emptyIntimacyAlloc());
    setEffort(emptyEffort());
    setEquipment(emptyEquipment());
  };

  const setAlloc = (key: StatKey, value: number) => {
    if (key === 'speed') return;
    const current = intimacyAlloc[key];
    if (value > INTIMACY_ALLOC_PER_STAT_MAX) return;
    if (allocUsed - current + value > INTIMACY_ALLOC_TOTAL) return;
    setIntimacyAlloc({ ...intimacyAlloc, [key]: value });
  };

  const setEffortValue = (key: StatKey, raw: number) => {
    const requested = Number.isFinite(raw) ? Math.round(raw) : 0;
    const others = effortUsed - effort[key];
    const maxAllowed = Math.max(0, Math.min(EFFORT_PER_STAT_MAX, EFFORT_TOTAL_MAX - others));
    setEffort({ ...effort, [key]: Math.min(Math.max(0, requested), maxAllowed) });
  };

  const setEffortMax = (key: StatKey) => {
    const others = effortUsed - effort[key];
    const maxAllowed = Math.max(0, Math.min(EFFORT_PER_STAT_MAX, EFFORT_TOTAL_MAX - others));
    setEffort({ ...effort, [key]: maxAllowed });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      className="roco-scope rounded-lg!"
      title={`${petName} · 能力计算器`}
      icon={<Calculator className="h-5 w-5" aria-hidden="true" />}
      size="2xl"
      footer={
        <>
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-7 items-center gap-1.5 rounded border border-[var(--color-border)] bg-[var(--color-card)] px-2.5 text-xs font-medium text-[var(--color-foreground)] transition-colors duration-150 hover:bg-[var(--color-muted)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            重置
          </button>
          {/* 本弹窗唯一的实心主按钮 */}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 items-center rounded bg-[var(--color-primary)] px-3 text-xs font-semibold text-[var(--color-primary-foreground)] transition-colors duration-150 hover:opacity-90"
          >
            完成
          </button>
        </>
      }
    >
      <div className="space-y-3">
        {/* 六维独立极限 - 浅底区块内嵌纸面小格 */}
        <section className="rounded-md border border-[var(--color-border)] bg-[var(--color-muted)] px-3 py-2.5">
          <h4 className={sectionTitleClass}>六维极限</h4>
          <div className="mt-2 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {STAT_KEYS.map(key => (
              <div key={key} className={`${cellClass} text-center`}>
                <div className="text-[11px] font-medium text-[var(--color-muted-foreground)]">
                  {STAT_LABELS[key]}
                </div>
                <div className="mt-0.5 text-[15px] font-semibold tabular-nums text-[var(--color-foreground)]">
                  {extreme[key]}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 基础参数 */}
        <section className="space-y-2">
          <h4 className={sectionTitleClass}>基础参数</h4>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <label className="space-y-1">
              <span className={fieldLabelClass}>等级</span>
              <input
                type="number"
                min={1}
                max={100}
                value={level}
                onChange={e => {
                  const v = Number(e.target.value);
                  setLevel(Math.min(100, Math.max(1, Number.isFinite(v) ? Math.round(v) : 1)));
                }}
                className={inputClass}
              />
            </label>
            <label className="space-y-1">
              <span className={fieldLabelClass}>天赋</span>
              <input
                type="number"
                min={0}
                max={TALENT_MAX}
                value={talent}
                onChange={e => {
                  const v = Number(e.target.value);
                  setTalent(Math.min(TALENT_MAX, Math.max(0, Number.isFinite(v) ? Math.round(v) : 0)));
                }}
                className={inputClass}
              />
            </label>
            <label className="space-y-1">
              <span className={fieldLabelClass}>守护兽等级</span>
              <input
                type="number"
                min={0}
                max={GUARDIAN_LEVEL_MAX}
                value={guardianLevel}
                onChange={e => {
                  const v = Number(e.target.value);
                  setGuardianLevel(
                    Math.min(GUARDIAN_LEVEL_MAX, Math.max(0, Number.isFinite(v) ? Math.round(v) : 0)),
                  );
                }}
                className={inputClass}
              />
            </label>
            <label className="space-y-1">
              <span className={fieldLabelClass}>性格</span>
              <select
                value={natured}
                onChange={e => setNatured(e.target.value)}
                className={inputClass}
              >
                {NATURES.map(n => (
                  <option key={n.name} value={n.name}>
                    {n.balanced
                      ? `${n.name}（平衡）`
                      : `${n.name}（${STAT_LABELS[n.up!]} +10% / ${STAT_LABELS[n.down!]} -10%）`}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>

        {/* 装备 */}
        <section className="space-y-2">
          <h4 className={sectionTitleClass}>装备</h4>
          <div className="grid gap-2 sm:grid-cols-3">
            {EQUIPMENT_SLOTS.map(({ slot, label }) => (
              <label key={slot} className="space-y-1">
                <span className={fieldLabelClass}>
                  {label}
                </span>
                <select
                  value={equipment[slot]}
                  onChange={e => setEquipment({ ...equipment, [slot]: e.target.value })}
                  className={inputClass}
                >
                  {EQUIPMENT_OPTIONS[slot].map(option => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </section>

        {/* 亲密度 - 浅底区块；类型 chip 选中态 = 1px 主题色边框 + 浅底 + ink 文字，不铺实心色 */}
        <section className="space-y-2 rounded-md border border-[var(--color-border)] bg-[var(--color-muted)] px-3 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className={sectionTitleClass}>亲密度</h4>
            <span className="rounded-sm bg-[var(--color-card)] px-1.5 py-0.5 text-[11px] tabular-nums text-[var(--color-muted-foreground)]">
              已分配 {allocUsed}/{INTIMACY_ALLOC_TOTAL}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {INTIMACY_TYPES.map(t => {
              const active = intimacyType === t.name;
              return (
                <button
                  key={t.name}
                  type="button"
                  onClick={() => setIntimacyType(t.name)}
                  aria-pressed={active}
                  className={`inline-flex h-6 items-center rounded border px-2 text-[11px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${
                    active
                      ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary-ink)]'
                      : 'border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)]'
                  }`}
                >
                  {t.name}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-5">
            {ALLOC_STAT_KEYS.map(key => {
              const current = intimacyAlloc[key];
              const totalBonus =
                current + (INTIMACY_TYPE_MAP.get(intimacyType)?.base[key] ?? 0);
              return (
                <div key={key} className={cellClass}>
                  <div className="mb-1 flex items-center justify-between gap-1 text-[11px] font-medium text-[var(--color-foreground)]">
                    <span>{STAT_LABELS[key]}</span>
                    <span className="tabular-nums text-[var(--color-muted-foreground)]">
                      +{totalBonus}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-0.5">
                    {ALLOC_OPTIONS.map(v => {
                      const selected = current === v;
                      const disabled = !selected && allocUsed - current + v > INTIMACY_ALLOC_TOTAL;
                      return (
                        <button
                          key={v}
                          type="button"
                          disabled={disabled}
                          aria-pressed={selected}
                          onClick={() => setAlloc(key, v)}
                          className={`h-6 rounded border text-[11px] font-medium tabular-nums transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 disabled:cursor-not-allowed disabled:opacity-35 ${
                            selected
                              ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary-ink)]'
                              : 'border-transparent text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)]'
                          }`}
                        >
                          {v}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 努力果 */}
        <section className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className={sectionTitleClass}>努力果</h4>
            <span className="rounded-sm bg-[var(--color-muted)] px-1.5 py-0.5 text-[11px] tabular-nums text-[var(--color-muted-foreground)]">
              已分配 {effortUsed}/{EFFORT_TOTAL_MAX}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-6">
            {STAT_KEYS.map(key => {
              return (
                <div key={key} className={cellClass}>
                  <div className="mb-1 flex items-center justify-between gap-1 text-[11px] font-medium text-[var(--color-foreground)]">
                    <span>{STAT_LABELS[key]}</span>
                    <span className="tabular-nums text-[var(--color-muted-foreground)]">
                      +{Math.floor(effort[key] / 4)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={0}
                      max={EFFORT_PER_STAT_MAX}
                      value={effort[key]}
                      onChange={e => setEffortValue(key, Number(e.target.value))}
                      aria-label={`${STAT_LABELS[key]}努力值`}
                      className="h-7 min-w-0 flex-1 rounded border border-[var(--color-border)] bg-[var(--color-card)] px-1.5 text-[11px] font-medium tabular-nums text-[var(--color-foreground)] outline-none transition-colors duration-150 focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20"
                    />
                    <button
                      type="button"
                      onClick={() => setEffortMax(key)}
                      className="h-7 flex-shrink-0 rounded border border-[var(--color-border)] bg-[var(--color-card)] px-1.5 text-[11px] font-medium text-[var(--color-muted-foreground)] transition-colors duration-150 hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
                    >
                      满
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 计算结果 - 用略深的发丝线区分强调，不引入彩色底 */}
        <section className="rounded-md border border-[var(--color-border-strong)] bg-[var(--color-card)] px-3 py-2.5">
          <h4 className={sectionTitleClass}>计算结果</h4>
          <div className="mt-2 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {STAT_KEYS.map(key => {
              const r = results[key];
              return (
                <div
                  key={key}
                  className="rounded-md bg-[var(--color-muted)] px-2 py-1.5 text-center"
                >
                  <div className="flex items-center justify-center gap-0.5 text-[11px] font-medium text-[var(--color-muted-foreground)]">
                    {STAT_LABELS[key]}
                    {r.natureMod > 1 && (
                      <span className="text-emerald-600 dark:text-emerald-400" aria-label="性格提升 10%">▲</span>
                    )}
                    {r.natureMod < 1 && (
                      <span className="text-red-600 dark:text-red-400" aria-label="性格降低 10%">▼</span>
                    )}
                  </div>
                  <div className="mt-0.5 text-[15px] font-semibold tabular-nums text-[var(--color-foreground)]">
                    {r.value}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </Modal>
  );
}
