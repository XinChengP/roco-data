'use client';

import { useEffect, useMemo, useState } from 'react';
import { accountManager, getPetsByMagic, type Pet } from '@/data/rocoPets';
import { getPetStats, getPetStatsTotal } from '@/data/rocoPetStats';
import { petMatchesQuery } from '../petSearchIndex';
import type { OwnershipFilter, StatSort } from '../types';

interface UsePetFiltersOptions {
  searchQuery: string;
  magicFilter: string;
  ownershipFilter: OwnershipFilter;
  /** 拥有状态变更后递增，用于触发重新筛选 */
  ownershipVersion: number;
  /** 种族值排序配置；null 表示按默认顺序 */
  statSort: StatSort | null;
}

/** 从宠物取排序值 */
function statValueOf(pet: Pet, key: StatSort['key']): number {
  if (key === 'total') return getPetStatsTotal(pet.id) ?? -1;
  const stats = getPetStats(pet.id);
  return stats ? stats[key] : -1;
}

/**
 * 宠物列表筛选：
 * - 搜索词 300ms 防抖；搜索范围覆盖名称、编号、技能与血脉内容
 * - 按魔力值 / 拥有状态过滤
 * - 可选按种族值各项或总和排序（升序 / 降序），无种族值数据的宠物排在末尾
 */
export function usePetFilters({
  searchQuery,
  magicFilter,
  ownershipFilter,
  ownershipVersion,
  statSort,
}: UsePetFiltersOptions) {
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');

  // 搜索防抖 - 300ms 延迟
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // 按魔力值分组的宠物
  const petsByMagic = useMemo(() => getPetsByMagic(), []);

  // 所有宠物的去重扁平列表（保持原有的魔力分组顺序：5→1）
  const allPets = useMemo(() => {
    const seen = new Set<number>();
    const list: Pet[] = [];
    [5, 4, 3, 2, 1].forEach(magic => {
      (petsByMagic[magic] ?? []).forEach(pet => {
        if (seen.has(pet.id)) return;
        seen.add(pet.id);
        list.push(pet);
      });
    });
    return list;
  }, [petsByMagic]);

  // 共享的过滤条件：魔力 / 搜索 / 拥有状态
  const matches = useMemo(() => {
    const query = debouncedSearchQuery.trim().toLowerCase();
    return (pet: Pet, magic: number): boolean => {
      if (magicFilter !== 'all' && String(magic) !== magicFilter) return false;
      if (query && !petMatchesQuery(pet.id, pet.name, query)) return false;
      if (ownershipFilter === 'owned' && !accountManager.hasPet(pet.id)) return false;
      if (ownershipFilter === 'unowned' && accountManager.hasPet(pet.id)) return false;
      return true;
    };
  }, [debouncedSearchQuery, magicFilter, ownershipFilter, ownershipVersion]);

  // 按魔力分组的视图（默认展示用）
  const filteredPetsByMagic = useMemo(() => {
    const filtered: Record<number, Pet[]> = { 1: [], 2: [], 3: [], 4: [], 5: [] };
    Object.entries(petsByMagic).forEach(([magic, magicPets]) => {
      filtered[parseInt(magic)] = magicPets.filter(pet => matches(pet, parseInt(magic)));
    });
    return filtered;
  }, [petsByMagic, matches]);

  // 排序后的全局视图（按种族值排序时用）
  const sortedPets = useMemo(() => {
    if (!statSort) return null;
    const list = allPets.filter(pet => {
      const magic = Object.entries(petsByMagic).find(([, pets]) => pets.some(p => p.id === pet.id))?.[0];
      return matches(pet, magic ? parseInt(magic) : 0);
    });
    const factor = statSort.direction === 'asc' ? 1 : -1;
    return list.sort((a, b) => {
      const av = statValueOf(a, statSort.key);
      const bv = statValueOf(b, statSort.key);
      // 无数据的宠物永远排末尾
      if (av < 0 && bv < 0) return 0;
      if (av < 0) return 1;
      if (bv < 0) return -1;
      return (av - bv) * factor;
    });
  }, [statSort, allPets, petsByMagic, matches]);

  // 是否有搜索结果
  const hasSearchResults = useMemo(() => {
    if (sortedPets) return sortedPets.length > 0;
    return Object.values(filteredPetsByMagic).some(list => list.length > 0);
  }, [filteredPetsByMagic, sortedPets]);

  return { filteredPetsByMagic, sortedPets, hasSearchResults };
}
