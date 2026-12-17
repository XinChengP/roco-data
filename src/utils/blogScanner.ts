/**
 * 站点地址：GitHub Pages 项目页形如 https://<用户名>.github.io/<仓库名>/
 * 本地开发（无 GITHUB_REPOSITORY）时回退到根路径，方便调试。
 */
function getSiteBase(): string {
  if (typeof window !== 'undefined') {
    const { protocol, host, pathname } = window.location;
    const match = pathname.match(/^\/([\w-]+)\//);
    // GitHub Pages 项目页：路径第一段就是仓库名
    if (host.endsWith('.github.io') && match) {
      return `${protocol}//${host}/${match[1]}`;
    }
    return `${protocol}//${host}`;
  }
  const repo = process.env.GITHUB_REPOSITORY?.split('/')[1];
  return repo ? `https://xinchengp.github.io/${repo}` : 'https://xinchengp.github.io';
}

export function siteUrl(path: string): string {
  return `${getSiteBase()}${path.startsWith('/') ? path : `/${path}`}`;
}
