import { STORAGE_KEYS } from './constants';

// ==================== 宠物图标缓存系统 ====================
// 缓存策略：使用内存缓存 + localStorage 持久化记录
// 避免每次刷新页面都重新从网络加载图片

// 内存缓存：存储已经加载成功的图片 URL
const imageCache = new Map<string, string>();

// 从 localStorage 读取缓存记录（记录哪些 URL 曾经加载成功过）
function getCachedImageUrls(): Set<string> {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.imageCache);
    if (stored) {
      const urls = JSON.parse(stored) as string[];
      return new Set(urls);
    }
  } catch {
    // 解析失败时返回空集合
  }
  return new Set();
}

// 保存缓存记录到 localStorage
function saveCachedImageUrls(urls: Set<string>) {
  try {
    localStorage.setItem(STORAGE_KEYS.imageCache, JSON.stringify(Array.from(urls)));
  } catch {
    // 存储失败时静默处理
  }
}

// 全局缓存记录集合
const cachedImageUrls = getCachedImageUrls();

// 标记某个图片 URL 已缓存成功
export function markImageAsCached(url: string) {
  if (!cachedImageUrls.has(url)) {
    cachedImageUrls.add(url);
    saveCachedImageUrls(cachedImageUrls);
  }
  imageCache.set(url, url);
}

// 检查某个图片 URL 是否已经缓存过
export function isImageCached(url: string): boolean {
  return imageCache.has(url) || cachedImageUrls.has(url);
}

// 预加载单张图片并缓存
function preloadImage(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    // 如果已经在内存缓存中，直接返回成功
    if (imageCache.has(url)) {
      resolve(true);
      return;
    }

    const img = new Image();
    img.onload = () => {
      markImageAsCached(url);
      resolve(true);
    };
    img.onerror = () => {
      resolve(false);
    };
    img.src = url;
  });
}

// 批量预加载图片
export async function preloadImages(urls: string[], batchSize = 10): Promise<void> {
  // 过滤掉已经缓存的图片
  const uncachedUrls = urls.filter(url => !isImageCached(url));
  if (uncachedUrls.length === 0) return;

  // 分批加载，避免同时发起过多请求
  for (let i = 0; i < uncachedUrls.length; i += batchSize) {
    const batch = uncachedUrls.slice(i, i + batchSize);
    await Promise.all(batch.map(url => preloadImage(url)));
  }
}
// ==================== 缓存系统结束 ====================
