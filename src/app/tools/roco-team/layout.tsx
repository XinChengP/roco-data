import type { Metadata } from 'next';
import { siteUrl } from '@/utils/blogScanner';

/**
 * 洛克王国宠物数据库页面 SEO 元数据
 *
 * 页面本体是 client component，不能直接导出 metadata；
 * 这里用一层 server layout 覆盖父级「小工具」的标题与描述，
 * 避免多个工具页共用同一份元数据。
 */
export const metadata: Metadata = {
  alternates: {
    canonical: siteUrl('/tools/roco-team/'),
  },

  // 嵌套在 tools/layout 下时根模板不会继续追加站点名，用 absolute 保证完整标题
  title: {
    absolute: '洛克王国宠物数据库 | 心想事成的个人博客',
  },

  description:
    '洛克王国宠物数据库：汇集天梯宠物资料卡、技能解析、血脉与魔力值信息，支持搜索筛选、阵容搭配与禁赛管理，免费在线使用。',

  keywords: ['洛克王国', '宠物数据库', '宠物图鉴', '技能解析', '资料卡', '阵容搭配', '在线工具'],

  openGraph: {
    title: '洛克王国宠物数据库 | 心想事成的个人博客',
    description: '洛克王国宠物资料卡与技能解析数据库，支持阵容搭配，免费在线使用。',
    type: 'website',
  },

  twitter: {
    card: 'summary',
    title: '洛克王国宠物数据库 | 心想事成的个人博客',
    description: '洛克王国宠物资料卡与技能解析数据库，支持阵容搭配，免费在线使用。',
  },
};

export default function RocoTeamLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
