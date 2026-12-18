'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useTheme } from 'next-themes';
import { CircleHelp, Grid3X3, MousePointerClick, Scale, Search, ShieldBan, ShieldCheck, Sparkles, Swords, Users } from 'lucide-react';
import ThemeToggle from '@/components/ui/ThemeToggle';
import Modal from '@/components/ui/Modal';
import { AttributeImmunityView, NatureChartView, TypeChartView } from '@/components/ui/ReferenceCharts';
import RocoPetSimulator from '@/components/tools/RocoPetSimulator';
import { trackToolView } from '@/components/Analytics';

const INSTRUCTIONS = [
  {
    icon: Search,
    title: '浏览与检索',
    text: '左侧点击宠物，右侧查看资料卡与技能解析；支持搜索名称/编号，按魔力值、拥有状态筛选。',
  },
  {
    icon: Users,
    title: '组建阵容',
    text: '顶部阵容栏可加入/移出宠物，支持拖拽排序、批量添加与自定义宠物；最多 6 只。',
  },
  {
    icon: Swords,
    title: '详情面板操作',
    text: '在详情面板可加入/移出阵容、禁赛、切换外观与血脉、标记拥有状态。',
  },
  {
    icon: MousePointerClick,
    title: '快捷操作',
    text: '右键点击宠物有更多操作；批量模式下可拖拽操作栏，一次标记多只宠物的拥有状态。',
  },
  {
    icon: ShieldBan,
    title: '规则限制',
    text: '阵容最多 6 只宠物，总魔力值不超过 16；部分宠物存在互斥关系，禁赛宠物无法上场。',
  },
  {
    icon: Sparkles,
    title: '自动保存',
    text: '所有设置（阵容、禁赛、外观、血脉）都会自动保存到本地浏览器。',
  },
];

// 页头工具按钮：发丝边框 + 纸面底 + 墨色字
const headerActionClass =
  'inline-flex h-8 items-center gap-1.5 rounded border border-[var(--color-border)] bg-[var(--color-card)] px-2.5 text-xs font-medium whitespace-nowrap text-[var(--color-foreground)] transition-colors duration-150 hover:bg-[var(--color-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40';

export default function RocoPetSimulatorPage() {
  const { resolvedTheme } = useTheme();
  const [showInstructions, setShowInstructions] = useState(false);
  const [showTypeChart, setShowTypeChart] = useState(false);
  const [showAttributeImmunity, setShowAttributeImmunity] = useState(false);
  const [showNatureChart, setShowNatureChart] = useState(false);

  // 检查是否首次访问，显示使用说明弹窗
  useEffect(() => {
    const hasSeenInstructions = localStorage.getItem('roco-simulator-instructions-seen');
    if (!hasSeenInstructions) {
      setShowInstructions(true);
      localStorage.setItem('roco-simulator-instructions-seen', 'true');
    }
  }, []);

  // 页面浏览统计
  useEffect(() => {
    const timer = setTimeout(() => {
      trackToolView('洛克王国宠物模拟器', '其他');
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  const closeInstructions = useCallback(() => setShowInstructions(false), []);

  const isDark = resolvedTheme === 'dark';

  return (
    <main
      className={`roco-scope relative flex min-h-screen flex-col overflow-x-clip bg-[var(--color-background)] transition-colors duration-300 ${isDark ? 'dark' : ''}`}
    >
      {/* 主内容区域：应用壳，flex-1 让模拟器填满剩余高度；左右保留呼吸边距，不顶满 */}
      <div className="mx-auto flex w-full max-w-[1640px] flex-1 flex-col px-4 py-3 sm:px-6 lg:px-10">
        {/* 紧凑页头（窄屏放不下时按钮组整体换行） */}
        <header className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-[var(--color-border)] pb-2.5">
          <h1 className="whitespace-nowrap text-xl font-semibold tracking-tight text-[var(--color-foreground)]">
            洛克王国宠物数据库
          </h1>
          <span className="hidden text-xs text-[var(--color-muted-foreground)] sm:inline">
            宠物资料卡 · 技能解析 · 阵容搭配
          </span>
          <div className="ml-auto flex flex-wrap items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setShowTypeChart(true)}
              className={headerActionClass}
              title="查看属性相克表"
            >
              <Grid3X3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>属性相克</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAttributeImmunity(true)}
              className={headerActionClass}
              title="查看系别固有免疫"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>固有免疫</span>
            </button>
            <button
              type="button"
              onClick={() => setShowNatureChart(true)}
              className={headerActionClass}
              title="查看性格表"
            >
              <Scale className="h-3.5 w-3.5" aria-hidden="true" />
              <span>性格表</span>
            </button>
            <button
              type="button"
              onClick={() => setShowInstructions(true)}
              className={headerActionClass}
              title="查看使用说明"
            >
              <CircleHelp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>使用说明</span>
            </button>
            <ThemeToggle variant="compact" />
          </div>
        </header>

        {/* 模拟器组件 */}
        <RocoPetSimulator />

        {/* 底部说明 */}
        <footer className="mt-3 pb-1 text-center text-[11px] text-[var(--color-muted-foreground)]">
          数据整理自洛克王国官方论坛，仅供阵容搭配参考 · 所有设置自动保存在本地
        </footer>

        {/* 使用说明弹窗 */}
        <Modal
          open={showInstructions}
          onClose={closeInstructions}
          title="使用说明"
          description="30 秒快速上手宠物数据库与阵容模拟器"
          icon={<CircleHelp className="h-5 w-5" aria-hidden="true" />}
          size="xl"
          className="roco-scope rounded-lg!"
          footer={
            <button
              type="button"
              onClick={closeInstructions}
              className="inline-flex h-8 items-center justify-center rounded bg-[var(--color-primary)] px-4 text-[13px] font-semibold text-[var(--color-primary-foreground)] transition-colors duration-150 hover:brightness-95"
            >
              我知道了，开始搭配
            </button>
          }
        >
          <ul className="grid gap-2 sm:grid-cols-2">
            {INSTRUCTIONS.map((item, index) => {
              const Icon = item.icon;
              return (
                <li
                  key={item.title}
                  className="flex items-start gap-2.5 rounded-md border border-[var(--color-border)] p-3"
                >
                  <Icon className="mt-0.5 h-4 w-4 flex-shrink-0 text-[var(--color-primary-ink)]" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-[var(--color-foreground)]">
                      <span className="mr-1.5 font-mono text-[11px] font-normal tabular-nums text-[var(--color-muted-foreground)]">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-5 text-[var(--color-muted-foreground)]">{item.text}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </Modal>

        {/* 属性相克表弹窗 */}
        <Modal
          open={showTypeChart}
          onClose={() => setShowTypeChart(false)}
          title="属性相克表"
          description="洛克王国 21 种属性之间的克制关系"
          icon={<Grid3X3 className="h-5 w-5" aria-hidden="true" />}
          size="3xl"
          className="roco-scope rounded-lg!"
          bodyClassName="!px-3 sm:!px-6"
        >
          <TypeChartView />
        </Modal>

        {/* 系别固有免疫弹窗 */}
        <Modal
          open={showAttributeImmunity}
          onClose={() => setShowAttributeImmunity(false)}
          title="系别固有免疫"
          description="各系别自带的异常状态免疫"
          icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
          size="lg"
          className="roco-scope rounded-lg!"
        >
          <AttributeImmunityView />
        </Modal>

        {/* 性格表弹窗 */}
        <Modal
          open={showNatureChart}
          onClose={() => setShowNatureChart(false)}
          title="性格表"
          description="25 种性格对能力值的影响"
          icon={<Scale className="h-5 w-5" aria-hidden="true" />}
          size="xl"
          className="roco-scope rounded-lg!"
        >
          <NatureChartView />
        </Modal>
      </div>
    </main>
  );
}
