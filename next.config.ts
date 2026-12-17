import type { NextConfig } from 'next';

// GitHub Pages project sites are served from /<repo>/. Keep the path fixed here
// so static export links work in production; localhost dev still works normally.
const repo = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? 'roco-data';
const basePath = process.env.NODE_ENV === 'production' ? `/${repo}` : '';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: 'export',
  images: { unoptimized: true },
  basePath,
  assetPrefix: basePath,
  trailingSlash: true,
  // 供前端拼接本地兜底图标路径：GitHub Pages 项目页需要 /<repo> 前缀
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default nextConfig;
