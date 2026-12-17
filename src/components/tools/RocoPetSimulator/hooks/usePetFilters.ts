'use client';

import { useEffect, useMemo, useState } from 'react';
import { accountManager, getPetsByMagic, type Pet } from '@/data/rocoPets';
import type { OwnershipFilter } from '../types';

interface UsePetFiltersOptions {
  searchQuery: string;
  magicFilter: string;
  ownershipFilter: OwnershipFilter;
  /** 拥有状态变更后递增，用于触发重新筛选 */
  ownershipVersion: number;
}

/**
 * 宠物列表筛选：
 * - 搜索词 300ms 防抖
 * - 按魔力值 / 拥有状态过滤
 */
export function usePetFilters({
  searchQuery,
  magicFilter,
  ownershipFilter,
  ownershipVersion,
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

  // 过滤后的宠物列表 - 使用防抖后的搜索词
  const filteredPetsByMagic = useMemo(() => {
    const query = debouncedSearchQuery.toLowerCase();
    const filtered: Record<number, Pet[]> = { 1: [], 2: [], 3: [], 4: [], 5: [] };

    Object.entries(petsByMagic).forEach(([magic, magicPets]) => {
      // 魔力值筛选
      if (magicFilter !== 'all' && magic !== magicFilter) {
        return;
      }

      filtered[parseInt(magic)] = magicPets.filter(pet => {
        // 搜索筛选 - 使用防抖后的搜索词
        if (debouncedSearchQuery.trim()) {
          return pet.name.toLowerCase().includes(query) ||
                 pet.id.toString().includes(query);
        }
        return true;
      }).filter(pet => {
        // 宠物拥有状态筛选
        if (ownershipFilter === 'owned') {
          return accountManager.hasPet(pet.id);
        } else if (ownershipFilter === 'unowned') {
          return !accountManager.hasPet(pet.id);
        }
        return true;
      });
    });

    return filtered;
  // 拥有状态变更后刷新宠物列表
  }, [petsByMagic, debouncedSearchQuery, magicFilter, ownershipFilter, ownershipVersion]);

  // 是否有搜索结果
  const hasSearchResults = useMemo(() => {
    return Object.values(filteredPetsByMagic).some(list => list.length > 0);
  }, [filteredPetsByMagic]);

  return { filteredPetsByMagic, hasSearchResults };
}
