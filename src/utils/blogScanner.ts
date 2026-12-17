/** 站点正式域名（用于 canonical / OG 等 SEO 链接） */
const SITE_BASE = 'https://rocodata.xinchengp.cn';

export function siteUrl(path: string): string {
  return `${SITE_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}
