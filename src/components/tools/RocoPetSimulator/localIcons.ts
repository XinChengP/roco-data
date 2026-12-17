/**
 * 本地兜底图标路径。
 *
 * GitHub Pages 项目页部署在 /<repo>/ 下，直接写 `/roco-icons/...` 会指向
 * 站点根目录导致 404。这里统一拼接 NEXT_PUBLIC_BASE_PATH：
 * - 本地开发：basePath 为空，得到 /roco-icons/...
 * - GitHub Pages：basePath 为 /roco-data，得到 /roco-data/roco-icons/...
 */
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

function localIcon(path: string): string {
  return `${BASE}/roco-icons/${path}`;
}

/** 宠物图标本地兜底路径 */
export function localPetIcon(imageId: number | string): string {
  return localIcon(`pets/${imageId}.png`);
}

/** 血脉图标本地兜底路径 */
export function localTalentIcon(talentId: number | string): string {
  return localIcon(`talents/${talentId}.png`);
}

/** 属性图标本地兜底路径 */
export function localAttributeIcon(slug: string): string {
  return localIcon(`attributes/${slug}.png`);
}
