'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from 'next-themes';
import { CircleHelp, Grid3X3, MousePointerClick, Scale, Search, ShieldBan, Sparkles, Swords, Users } from 'lucide-react';
import BackgroundLayer from '@/components/BackgroundLayer';
import PageHeader from '@/components/ui/PageHeader';
import ThemeToggle from '@/components/ui/ThemeToggle';
import Modal from '@/components/ui/Modal';
import { NatureChartView, TypeChartView } from '@/components/ui/ReferenceCharts';
import RocoPetSimulator from '@/components/tools/RocoPetSimulator';
import { useBackgroundStyle } from '@/hooks/useBackgroundStyle';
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

export default function RocoPetSimulatorPage() {
  const { resolvedTheme } = useTheme();
  const { containerStyle } = useBackgroundStyle('tools');
  const [showInstructions, setShowInstructions] = useState(false);
  const [showTypeChart, setShowTypeChart] = useState(false);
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
      className={`relative min-h-screen overflow-x-hidden transition-colors duration-300 ${isDark ? 'dark' : ''} ${containerStyle.className}`}
      style={containerStyle.style}
    >
      <BackgroundLayer />

      {/* 主内容区域 */}
      <div className="mx-auto w-full max-w-[1400px] px-3 py-5 sm:px-6 sm:py-8 lg:px-8">
        {/* 页面标题 */}
        <PageHeader
          eyebrow="洛克王国 · 天梯阵容工具"
          title="洛克王国宠物数据库"
          description="宠物资料卡 · 技能解析 · 阵容搭配"
          size="lg"
          className="mb-5 sm:mb-6"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {/* 参考 / 帮助类操作合并为一组，共用同一容器与细分隔线 */}
              <div className="inline-flex h-9 items-center rounded-xl border border-[var(--color-border)] bg-[var(--color-card)]/80 p-0.5 shadow-sm backdrop-blur">
                <button
                  type="button"
                  onClick={() => setShowTypeChart(true)}
                  className="inline-flex h-full items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[var(--color-muted-foreground)] transition-all duration-200 hover:bg-[var(--color-primary)]/10 hover:text-[var(--color-primary)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/50"
                  title="查看属性相克表"
                >
                  <Grid3X3 className="h-4 w-4" aria-hidden="true" />
                  <span>属性相克</span>
                </button>
                <span className="mx-0.5 h-4 w-px flex-shrink-0 bg-[var(--color-border)]" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => setShowNatureChart(true)}
                  className="inline-flex h-full items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[var(--color-muted-foreground)] transition-all duration-200 hover:bg-[var(--color-primary)]/10 hover:text-[var(--color-primary)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/50"
                  title="查看性格表"
                >
                  <Scale className="h-4 w-4" aria-hidden="true" />
                  <span>性格表</span>
                </button>
                <span className="mx-0.5 h-4 w-px flex-shrink-0 bg-[var(--color-border)]" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => setShowInstructions(true)}
                  className="inline-flex h-full items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[var(--color-muted-foreground)] transition-all duration-200 hover:bg-[var(--color-primary)]/10 hover:text-[var(--color-primary)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/50"
                  title="查看使用说明"
                >
                  <CircleHelp className="h-4 w-4" aria-hidden="true" />
                  <span>使用说明</span>
                </button>
              </div>
              {/* 主题切换是工具类操作，保持独立 */}
              <ThemeToggle />
            </div>
          }
        />

        {/* 模拟器组件 */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        >
          <RocoPetSimulator />
        </motion.div>

        {/* 底部说明 */}
        <footer className="mt-8 flex flex-col items-center gap-1 pb-2 text-center text-[11px] text-[var(--color-muted-foreground)]">
          <p>数据整理自洛克王国官方论坛，仅供阵容搭配参考 · 所有设置自动保存在本地</p>
        </footer>

        {/* 使用说明弹窗 */}
        <Modal
          open={showInstructions}
          onClose={closeInstructions}
          title="使用说明"
          description="30 秒快速上手宠物数据库与阵容模拟器"
          icon={<CircleHelp className="h-5 w-5" aria-hidden="true" />}
          size="xl"
          footer={
            <button
              type="button"
              onClick={closeInstructions}
              className="inline-flex h-10 items-center justify-center rounded-xl bg-[var(--color-primary)] px-5 text-sm font-semibold text-[var(--color-primary-foreground)] shadow-[var(--shadow-glow)] transition-all duration-200 hover:brightness-105 active:scale-[0.98]"
            >
              我知道了，开始搭配
            </button>
          }
        >
          <ul className="grid gap-3 sm:grid-cols-2">
            {INSTRUCTIONS.map((item, index) => {
              const Icon = item.icon;
              return (
                <li
                  key={item.title}
                  className="flex items-start gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)]/40 p-3.5"
                >
                  <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--color-foreground)]">
                      <span className="mr-1.5 text-xs font-bold tabular-nums text-[var(--color-primary)]">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      {item.title}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-[var(--color-muted-foreground)]">{item.text}</p>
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
          bodyClassName="!px-3 sm:!px-6"
        >
          <TypeChartView />
        </Modal>

        {/* 性格表弹窗 */}
        <Modal
          open={showNatureChart}
          onClose={() => setShowNatureChart(false)}
          title="性格表"
          description="25 种性格对能力值的影响"
          icon={<Scale className="h-5 w-5" aria-hidden="true" />}
          size="xl"
        >
          <NatureChartView />
        </Modal>
      </div>
    </main>
  );
}
