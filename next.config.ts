import type { NextConfig } from 'next';

// 站点通过自定义域名 rocodata.xinchengp.cn 从根路径提供，
// 没有 GitHub Pages 项目页的 /<repo> 前缀，因此 basePath 始终为空。
const basePath = '';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: 'export',
  images: { unoptimized: true },
  basePath,
  assetPrefix: basePath,
  trailingSlash: true,
  // 前端本地兜底图标路径会自动带上这个值（自定义域名下为空）
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default nextConfig;
