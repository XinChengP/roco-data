'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { pets } from '@/data/rocoPets';
import { OFFICIAL_BAN_API, STORAGE_KEYS, type OfficialBanResponse } from '../constants';

/**
 * 官方每周禁赛数据：
 * - 接口实时数据优先，失败时降级使用本地缓存
 * - 用户可剔除官方项，剔除记录持久化在 localStorage（接口每次刷新会覆盖原始名单）
 */
export function useOfficialBans() {
  // 官方每周禁赛宠物 ID（接口原始结果，独立存放；展示时与用户手动禁赛合并）
  const [officialBannedPets, setOfficialBannedPets] = useState<number[]>([]);
  // 用户主动剔除的官方每周禁赛 ID：官方项允许被移除，剔除结果持久化，刷新后依然保持不显示；
  // 官方换周后若该宠物已不在名单中，剔除记录会自动失效（详见拉取逻辑中的净化步骤）
  const [excludedOfficialBans, setExcludedOfficialBans] = useState<number[]>([]);

  // 从本地存储加载剔除记录
  useEffect(() => {
    try {
      const savedExcluded = localStorage.getItem(STORAGE_KEYS.excludedOfficialBans);
      if (savedExcluded) setExcludedOfficialBans(JSON.parse(savedExcluded));
    } catch (error) {
      console.error('加载本地数据失败:', error);
    }
  }, []);

  // 拉取官方每周禁赛数据
  // 优先级：接口实时数据 > 本地缓存；两者都不可用时保持空名单，不影响其它功能
  useEffect(() => {
    // 读取上一次成功缓存的官方禁赛 ID（接口失败时降级使用）
    let cachedBans: number[] = [];
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.officialBans);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          cachedBans = parsed.filter((id): id is number => typeof id === 'number');
        }
      }
    } catch {
      // 缓存损坏时忽略，视作没有缓存
    }

    // 将接口下发的宠物名称换算为本地宠物 ID，匹配不到的仅输出控制台警告（静默降级）
    const mapNamesToIds = (names: unknown[]): number[] => {
      const ids: number[] = [];
      names.forEach(name => {
        if (typeof name !== 'string' || !name.trim()) return;
        const pet = pets.find(p => p.name === name.trim());
        if (pet) {
          if (!ids.includes(pet.id)) ids.push(pet.id);
        } else {
          console.warn(`[roco-team] 官方禁赛名单中的宠物未在本地宠物库匹配到：${name}`);
        }
      });
      return ids;
    };

    // 组件卸载后不再更新状态，避免无效 setState
    let cancelled = false;

    const loadOfficialBans = async () => {
      try {
        const res = await fetch(OFFICIAL_BAN_API, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as OfficialBanResponse;
        if (!Array.isArray(data.ladder_bans)) throw new Error('ladder_bans 字段格式异常');

        const ids = mapNamesToIds(data.ladder_bans);
        if (cancelled) return;
        setOfficialBannedPets(ids);
        // 缓存本次结果，供下次接口不可用时降级
        localStorage.setItem(STORAGE_KEYS.officialBans, JSON.stringify(ids));
        // 净化剔除记录：只保留仍在本周官方名单内的项。
        // 官方换周后名单会变化，旧宠物若已不在名单中，其剔除记录失去意义，
        // 在此移除可避免它下周重新上榜时被错误地一并隐藏。
        setExcludedOfficialBans(prev => {
          const next = prev.filter(id => ids.includes(id));
          // 长度相同即无变化，返回原引用避免触发多余渲染与写盘
          return next.length === prev.length ? prev : next;
        });
      } catch (error) {
        console.warn('[roco-team] 官方禁赛数据获取失败，已降级使用本地缓存：', error);
        if (!cancelled) setOfficialBannedPets(cachedBans);
      }
    };

    loadOfficialBans();

    return () => {
      cancelled = true;
    };
  }, []);

  // 剔除结果持久化：用户移除官方项后写入本地，刷新页面依然保持已移除状态
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.excludedOfficialBans, JSON.stringify(excludedOfficialBans));
  }, [excludedOfficialBans]);

  // 当前实际生效的官方每周禁赛 = 接口结果 - 用户已剔除项
  // 说明：剔除记录独立于接口数据，接口每次拉取都会覆盖 officialBannedPets，
  //       若直接在原数组上删除，刷新后会被接口重新写回，因此用「剔除名单」的方式记录移除结果。
  const activeOfficialBannedPets = useMemo(
    () => officialBannedPets.filter(id => !excludedOfficialBans.includes(id)),
    [officialBannedPets, excludedOfficialBans]
  );

  return {
    officialBannedPets,
    excludedOfficialBans,
    setExcludedOfficialBans,
    activeOfficialBannedPets,
  };
}
