'use client';

import React, { useMemo, useState } from 'react';
import { Calculator, RotateCcw } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import type { PetStats } from '@/data/rocoPetStats';
import {
  ALLOC_STAT_KEYS,
  EFFORT_PER_STAT_MAX,
  EFFORT_TOTAL_MAX,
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
  emptyIntimacyAlloc,
  getNatureInfo,
  type EffortMap,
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
  'h-8 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-2 text-xs font-medium tabular-nums text-[var(--color-foreground)] outline-none transition-colors focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20';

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

  const extreme = useMemo(() => calcExtremeStats(raceStats), [raceStats]);
  const natureInfo = getNatureInfo(natured);
  const selectedIntimacy = INTIMACY_TYPE_MAP.get(intimacyType);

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
  ]);

  const reset = () => {
    setLevel(100);
    setNatured('认真');
    setTalent(TALENT_MAX);
    setGuardianLevel(GUARDIAN_LEVEL_MAX);
    setIntimacyType('友好');
    setIntimacyAlloc(emptyIntimacyAlloc());
    setEffort(emptyEffort());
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

  const natureLabel = natureInfo.balanced
    ? `${natureInfo.name}（平衡性格，无能力增减）`
    : `${natureInfo.name}（${STAT_LABELS[natureInfo.up!]} +10% / ${STAT_LABELS[natureInfo.down!]} -10%）`;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`${petName} · 能力极限 & 计算器`}
      description="根据种族值计算 100 级六维极限，并可调整等级、性格、天赋、守护兽、努力果与亲密度"
      icon={<Calculator className="h-5 w-5" aria-hidden="true" />}
      size="2xl"
      footer={
        <>
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3 text-xs font-semibold text-[var(--color-muted-foreground)] transition-colors hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            重置
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center rounded-xl bg-[var(--color-primary)] px-4 text-xs font-semibold text-[var(--color-primary-foreground)] shadow-[var(--shadow-glow)] transition-all hover:brightness-105 active:scale-[0.98]"
          >
            完成
          </button>
        </>
      }
    >
      <div className="space-y-5">
        {/* 六维独立极限 */}
        <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-muted)]/30 p-3 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-[var(--color-foreground)]">六维能力极限</h4>
            <span className="text-[10px] text-[var(--color-muted-foreground)]">
              100 级 · 天赋 31 · 守护兽 50 · 单项努力 255 · 性格取该属性 +10%
            </span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {STAT_KEYS.map(key => (
              <div
                key={key}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-2 py-2.5 text-center"
              >
                <div className="text-[11px] font-medium text-[var(--color-muted-foreground)]">
                  {STAT_LABELS[key]}
                </div>
                <div className="mt-0.5 text-lg font-bold tabular-nums text-[var(--color-foreground)]">
                  {extreme[key]}
                </div>
                <div className="text-[10px] text-[var(--color-muted-foreground)]">
                  种族值 {raceStats[key]}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[10px] leading-4 text-[var(--color-muted-foreground)]">
            六项为各自独立极限（与 QQ 小程序「能力计算」口径一致；守护兽 50 级仅给除速度外五项各 +50）：非精力项性格 +10% 作用于含努力果/亲密度的公式主体，精力不受性格影响；亲密度取对应类型并在该项分配 20 点（速度无亲密度加成、不可分配）。因单只宠物只能有一个性格、努力果共享 510 总和、亲密度仅 50 点可分配，六项无法同时达到极限。
          </p>
        </section>

        {/* 基础参数 */}
        <section className="space-y-3">
          <h4 className="text-sm font-bold text-[var(--color-foreground)]">基础参数</h4>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <label className="space-y-1">
              <span className="block text-[11px] font-medium text-[var(--color-muted-foreground)]">
                等级（1-100）
              </span>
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
              <span className="block text-[11px] font-medium text-[var(--color-muted-foreground)]">
                天赋（0-31）
              </span>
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
              <span className="block text-[11px] font-medium text-[var(--color-muted-foreground)]">
                守护兽等级（0-50，每级除速度外五项 +1；小程序能力计算不计此项）
              </span>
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
              <span className="block text-[11px] font-medium text-[var(--color-muted-foreground)]">
                性格
              </span>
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
          <p className="text-[10px] text-[var(--color-muted-foreground)]">当前性格：{natureLabel}</p>
        </section>

        {/* 亲密度 */}
        <section className="space-y-2.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-muted)]/25 p-3 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-[var(--color-foreground)]">亲密度</h4>
            <span className="rounded-full bg-[var(--color-card)] px-2 py-0.5 text-[10px] font-medium tabular-nums text-[var(--color-muted-foreground)]">
              额外分配 {allocUsed} / {INTIMACY_ALLOC_TOTAL}（剩 {INTIMACY_ALLOC_TOTAL - allocUsed}）
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {INTIMACY_TYPES.map(t => {
              const active = intimacyType === t.name;
              return (
                <button
                  key={t.name}
                  type="button"
                  onClick={() => setIntimacyType(t.name)}
                  aria-pressed={active}
                  title={`${t.name}：${t.desc}`}
                  className={`inline-flex h-7 items-center rounded-full px-2.5 text-[11px] font-semibold transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${
                    active
                      ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)] shadow-[var(--shadow-glow)]'
                      : 'bg-[var(--color-card)] text-[var(--color-muted-foreground)] hover:bg-[var(--color-accent)]/20 hover:text-[var(--color-foreground)]'
                  }`}
                >
                  {t.name}
                </button>
              );
            })}
          </div>
          <p className="text-[10px] text-[var(--color-muted-foreground)]">
            当前类型基础加成：<span className="font-medium text-[var(--color-foreground)]">{selectedIntimacy?.desc ?? '无基础加成'}</span>
            {' '}· 额外分配：总数 50、每次 10、每项最高 20，速度不可分配
          </p>

          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-5">
            {ALLOC_STAT_KEYS.map(key => {
              const current = intimacyAlloc[key];
              const totalBonus =
                current + (INTIMACY_TYPE_MAP.get(intimacyType)?.base[key] ?? 0);
              return (
                <div
                  key={key}
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-2 py-1.5"
                >
                  <div className="mb-1 flex items-center justify-between gap-1 text-[11px] font-medium text-[var(--color-foreground)]">
                    <span>{STAT_LABELS[key]}</span>
                    <span className="text-[10px] tabular-nums text-[var(--color-muted-foreground)]">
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
                          className={`h-6 rounded-md text-[10px] font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 disabled:cursor-not-allowed disabled:opacity-35 ${
                            selected
                              ? 'bg-[var(--color-primary)]/15 text-[var(--color-primary)]'
                              : 'text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)]'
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
        <section className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-[var(--color-foreground)]">努力果（努力值）</h4>
            <span className="rounded-full bg-[var(--color-muted)] px-2 py-0.5 text-[10px] font-medium tabular-nums text-[var(--color-muted-foreground)]">
              已分配 {effortUsed} / {EFFORT_TOTAL_MAX}（单项上限 255，每 4 点努力 = +1 能力值）
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-6">
            {STAT_KEYS.map(key => {
              const others = effortUsed - effort[key];
              const maxAllowed = Math.max(0, Math.min(EFFORT_PER_STAT_MAX, EFFORT_TOTAL_MAX - others));
              return (
                <div
                  key={key}
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-2 py-1.5"
                >
                  <div className="mb-1 flex items-center justify-between gap-1 text-[11px] font-medium text-[var(--color-foreground)]">
                    <span>{STAT_LABELS[key]}</span>
                    <span className="text-[10px] tabular-nums text-[var(--color-muted-foreground)]">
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
                      className="h-7 min-w-0 flex-1 rounded-md border border-[var(--color-border)] bg-[var(--color-card)] px-1.5 text-[11px] font-medium tabular-nums text-[var(--color-foreground)] outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20"
                    />
                    <button
                      type="button"
                      onClick={() => setEffortMax(key)}
                      title={`分配至 ${maxAllowed}`}
                      className="h-7 flex-shrink-0 rounded-md bg-[var(--color-muted)] px-1.5 text-[10px] font-semibold text-[var(--color-muted-foreground)] transition-colors hover:bg-[var(--color-accent)]/20 hover:text-[var(--color-foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
                    >
                      满
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 计算结果 */}
        <section className="rounded-2xl border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/5 p-3 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-[var(--color-foreground)]">计算结果</h4>
            <span className="text-[10px] text-[var(--color-muted-foreground)]">
              与小程序能力计算一致：努力 / 亲密度计入公式主体后吃性格；守护兽固定加算
            </span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {STAT_KEYS.map(key => {
              const r = results[key];
              return (
                <div
                  key={key}
                  title={`公式值 ${r.formulaValue}（含努力 +${r.effortBonus}、亲密度 +${r.intimacyBonus}${r.natureMod !== 1 ? `，性格 ×${r.natureMod}` : ''}） + 守护兽 +${r.guardianBonus} = ${r.value}`}
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-2 py-2.5 text-center shadow-sm"
                >
                  <div className="flex items-center justify-center gap-0.5 text-[11px] font-medium text-[var(--color-muted-foreground)]">
                    {STAT_LABELS[key]}
                    {r.natureMod > 1 && (
                      <span className="text-emerald-500" aria-label="性格提升 10%">▲</span>
                    )}
                    {r.natureMod < 1 && (
                      <span className="text-red-500" aria-label="性格降低 10%">▼</span>
                    )}
                  </div>
                  <div className="mt-0.5 text-xl font-bold tabular-nums text-[var(--color-foreground)]">
                    {r.value}
                  </div>
                  <div className="text-[10px] tabular-nums text-[var(--color-muted-foreground)]">
                    公式 {r.formulaValue} · 守护 +{r.guardianBonus}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-[10px] leading-4 text-[var(--color-muted-foreground)]">
            公式（与 QQ 小程序「能力计算」一致）：
            精力 = floor((种族值×2 + 天赋 + floor(努力/4)) × 等级/100) + 等级 + 10 + 亲密度；
            非精力 = floor(floor((种族值×2 + 天赋 + floor(努力/4)) × 等级/100 + 5 + 亲密度) × 性格修正)；
            最后再加守护兽等级加成（每级除速度外五项 +1，不吃性格）。鼠标悬停各卡片可查看完整明细。
          </p>
        </section>
      </div>
    </Modal>
  );
}
