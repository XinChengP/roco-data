'use client';

import { useEffect, useRef } from 'react';
import { accountManager, pets } from '@/data/rocoPets';
import { getPetIconUrl } from '../petAssets';
import { preloadImages } from '../imageCache';

/** 组件挂载后空闲时预加载宠物图片到缓存 */
export function useImagePreload() {
  // 用 ref 避免在 effect 中重复创建，仅需执行一次
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    // 组件挂载后，延迟预加载当前可见的宠物图片
    // 使用 requestIdleCallback 或 setTimeout 避免阻塞页面渲染
    const preloadPetImages = () => {
      // 收集所有需要预加载的图片 URL
      const urlsToPreload: string[] = [];

      // 预加载所有宠物的主图片（分批进行，避免一次性请求过多）
      pets.forEach((pet, index) => {
        const imageId = pet.imageId || pet.id;
        const networkUrl = getPetIconUrl(imageId);

        // 只预加载前 30 个可见宠物和已拥有的宠物，避免一次性加载过多
        if (index < 30 || accountManager.hasPet(pet.id)) {
          urlsToPreload.push(networkUrl);
        }
      });

      // 批量预加载图片
      if (urlsToPreload.length > 0) {
        preloadImages(urlsToPreload, 5); // 每批 5 个，避免阻塞
      }
    };

    // 使用 requestIdleCallback 如果可用，否则用 setTimeout
    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      window.requestIdleCallback(() => preloadPetImages(), { timeout: 2000 });
    } else {
      setTimeout(preloadPetImages, 1000);
    }
  }, []);
}
