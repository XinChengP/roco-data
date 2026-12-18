'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useTheme } from 'next-themes';
import { copyToClipboard as copyTextToClipboard } from '@/utils/clipboard';
import { Live2DMessageHelper } from '@/utils/live2dMessageManager';
import {
  pets,
  talentData,
  accountManager,
  getPetById,
  getPetTalents,
  arePetsExclusive,
  type Pet,
} from '@/data/rocoPets';
import { DESATURATED_PALETTE, magicColors, STORAGE_KEYS } from './constants';
import { useOfficialBans } from './hooks/useOfficialBans';
import { useNotification } from './hooks/useNotification';
import { usePetFilters } from './hooks/usePetFilters';
import { findContentMatch } from './petSearchIndex';
import { useImagePreload } from './hooks/useImagePreload';
import NotificationToast from './components/NotificationToast';
import DatabaseSidebar from './components/DatabaseSidebar';
import LineupBar from './components/LineupBar';
import PetDetailPanel from './components/PetDetailPanel';
import BannedModal from './components/BannedModal';
import PetContextMenu from './components/PetContextMenu';
import BatchActionPanel from './components/BatchActionPanel';
import SkinModal from './components/modals/SkinModal';
import TalentModal from './components/modals/TalentModal';
import RulesModal from './components/modals/RulesModal';
import BatchBanModal from './components/modals/BatchBanModal';
import BatchLineupModal from './components/modals/BatchLineupModal';
import CustomPetModal from './components/modals/CustomPetModal';
import ExpandedLineupModal from './components/modals/ExpandedLineupModal';
import ImportExportModal from './components/modals/ImportExportModal';
import type {
  ContextMenuState,
  CustomPetInfo,
  ExportFormat,
  ImportExportModalState,
  ImportExportMode,
  ModalState,
  OwnershipFilter,
  PetDetailTab,
  StatSort,
} from './types';

export default function RocoPetSimulator() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  // 获取当前主题对应的魔力值颜色
  const getMagicColor = useCallback((magic: number) => {
    return isDark ? magicColors.dark[magic] : magicColors.light[magic];
  }, [isDark]);

  // ==================== 持久化状态 ====================
  const [bannedPets, setBannedPets] = useState<number[]>([]);
  const [lineup, setLineup] = useState<number[]>([]);
  const [selectedSkins, setSelectedSkins] = useState<Record<number, number>>({});
  const [selectedTalents, setSelectedTalents] = useState<Record<number, number>>({});
  const [showSkinButton, setShowSkinButton] = useState(false);

  // ==================== 界面状态 ====================
  const [showHiddenPets, setShowHiddenPets] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({
    visible: false,
    x: 0,
    y: 0,
    petId: null,
    context: 'list',
  });
  const [modals, setModals] = useState<ModalState>({
    skin: false,
    talent: false,
    rules: false,
    batchBan: false,
    batchLineup: false,
  });
  const [currentPetId, setCurrentPetId] = useState<number | null>(null);
  // 数据库中当前选中的宠物（默认选中第一只）
  const [selectedPetId, setSelectedPetId] = useState<number | null>(() => pets[0]?.id ?? null);
  // 详情面板当前选项卡（资料卡 / 技能解析）
  const [detailTab, setDetailTab] = useState<PetDetailTab>('card');
  // 搜索命中定位：技能名 / 血脉标题
  const [highlightKey, setHighlightKey] = useState<string>('');
  // 禁赛名单弹窗
  const [showBannedModal, setShowBannedModal] = useState(false);
  const [batchInput, setBatchInput] = useState('');
  const [magicFilter, setMagicFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  // 种族值排序配置：null 表示默认（按魔力分组）
  const [statSort, setStatSort] = useState<StatSort | null>(null);

  // 宠物拥有状态筛选：'all' = 全部, 'owned' = 已拥有, 'unowned' = 未拥有
  const [ownershipFilter, setOwnershipFilter] = useState<OwnershipFilter>('all');
  const [isBatchMode, setIsBatchMode] = useState(false);
  const [selectedBatchPets, setSelectedBatchPets] = useState<number[]>([]);
  // 拥有状态变更后的刷新计数
  const [ownershipVersion, setOwnershipVersion] = useState(0);
  const [importExportModal, setImportExportModal] = useState<ImportExportModalState>({ open: false, mode: 'import' });
  const [importText, setImportText] = useState('');
  const [exportFormat, setExportFormat] = useState<ExportFormat>('id');

  // 阵容放大模态框状态
  const [isLineupExpanded, setIsLineupExpanded] = useState(false);

  // 拖拽排序状态
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [hasDragged, setHasDragged] = useState(false); // 标记是否真的发生了拖拽

  // 自定义宠物状态
  const [showCustomPetModal, setShowCustomPetModal] = useState(false);
  const [customPetId, setCustomPetId] = useState('');
  const [customPetName, setCustomPetName] = useState('');
  const [customPetMagic, setCustomPetMagic] = useState(1);
  // 存储已添加的自定义宠物信息（宠物ID -> {名称, 费用}）
  const [customPets, setCustomPets] = useState<Record<number, CustomPetInfo>>({});

  // 批量操作栏拖拽状态
  const [batchPanelPos, setBatchPanelPos] = useState({ x: 16, y: 96 }); // 默认位置：左上角
  const [isDraggingBatchPanel, setIsDraggingBatchPanel] = useState(false);
  const batchPanelDragRef = useRef<{ startX: number; startY: number; initialX: number; initialY: number } | null>(null);

  // ==================== 数据 Hook ====================
  const {
    officialBannedPets,
    excludedOfficialBans,
    setExcludedOfficialBans,
    activeOfficialBannedPets,
  } = useOfficialBans();

  const { notification, showNotification } = useNotification();

  const { filteredPetsByMagic, sortedPets, hasSearchResults, debouncedSearchQuery } = usePetFilters({
    searchQuery,
    magicFilter,
    ownershipFilter,
    ownershipVersion,
    statSort,
  });

  useImagePreload();

  // 从本地存储加载数据
  useEffect(() => {
    try {
      const savedBanned = localStorage.getItem(STORAGE_KEYS.bannedPets);
      const savedLineup = localStorage.getItem(STORAGE_KEYS.lineup);
      const savedSkins = localStorage.getItem(STORAGE_KEYS.selectedSkins);
      const savedTalents = localStorage.getItem(STORAGE_KEYS.selectedTalents);
      const savedShowSkin = localStorage.getItem(STORAGE_KEYS.showSkinButton);

      if (savedBanned) setBannedPets(JSON.parse(savedBanned));
      if (savedLineup) setLineup(JSON.parse(savedLineup));
      if (savedSkins) setSelectedSkins(JSON.parse(savedSkins));
      if (savedTalents) setSelectedTalents(JSON.parse(savedTalents));
      if (savedShowSkin) setShowSkinButton(JSON.parse(savedShowSkin));
    } catch (error) {
      console.error('加载本地数据失败:', error);
    }

    // 页面加载时触发 Live2D 消息
    Live2DMessageHelper.showRocoSimulatorMessage('PAGE_VISIT');
  }, []);

  // 合并后的禁赛名单：官方每周禁赛在前，用户手动禁赛补充在后（自动去重）
  // 展示、判定与阵容校验统一使用该合并名单
  const allBannedPets = useMemo(() => {
    const merged = [...activeOfficialBannedPets];
    bannedPets.forEach(id => {
      if (!merged.includes(id)) merged.push(id);
    });
    return merged;
  }, [activeOfficialBannedPets, bannedPets]);

  // 初始化宠物拥有状态（账号/拥有数据由 accountManager 在浏览器端自动加载）
  useEffect(() => {
    setOwnershipVersion(v => v + 1);
  }, []);

  // 保存到本地存储
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.bannedPets, JSON.stringify(bannedPets));
  }, [bannedPets]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.lineup, JSON.stringify(lineup));
  }, [lineup]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.selectedSkins, JSON.stringify(selectedSkins));
  }, [selectedSkins]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.selectedTalents, JSON.stringify(selectedTalents));
  }, [selectedTalents]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.showSkinButton, JSON.stringify(showSkinButton));
  }, [showSkinButton]);

  // ==================== 拥有状态 ====================
  // 拥有状态变更后刷新渲染
  const refreshOwnership = useCallback(() => {
    setOwnershipVersion(v => v + 1);
  }, []);

  // 标记宠物拥有状态
  const togglePetOwnership = useCallback((petId: number) => {
    const hasPet = accountManager.hasPet(petId);
    if (hasPet) {
      accountManager.removePetFromCurrentAccount(petId);
      showNotification('已标记为未拥有');
    } else {
      accountManager.addPetToCurrentAccount(petId);
      showNotification('已标记为已拥有');
    }
    refreshOwnership();
  }, [refreshOwnership, showNotification]);

  // 右键菜单：标记为已拥有 / 未拥有
  const markPetOwned = useCallback((petId: number) => {
    accountManager.addPetToCurrentAccount(petId);
    refreshOwnership();
    showNotification('已标记为已拥有');
  }, [refreshOwnership, showNotification]);

  const markPetUnowned = useCallback((petId: number) => {
    accountManager.removePetFromCurrentAccount(petId);
    refreshOwnership();
    showNotification('已标记为未拥有');
  }, [refreshOwnership, showNotification]);

  // 批量标记宠物
  const batchToggleOwnership = useCallback((own: boolean) => {
    if (selectedBatchPets.length === 0) {
      showNotification('请先选择宠物', 'error');
      return;
    }
    if (own) {
      const result = accountManager.batchAddPetsToCurrentAccount(selectedBatchPets);
      showNotification(`成功标记 ${result.added} 只宠物为已拥有`);
    } else {
      const result = accountManager.batchRemovePetsFromCurrentAccount(selectedBatchPets);
      showNotification(`成功标记 ${result.removed} 只宠物为未拥有`);
    }
    setSelectedBatchPets([]);
    refreshOwnership();
  }, [selectedBatchPets, refreshOwnership, showNotification]);

  // 批量选择单个宠物（复选）
  const handleToggleBatchSelect = useCallback((petId: number) => {
    setSelectedBatchPets(prev => {
      if (prev.includes(petId)) {
        return prev.filter(id => id !== petId);
      }
      return [...prev, petId];
    });
  }, []);

  // 批量模式切换
  const handleToggleBatchMode = useCallback(() => {
    setIsBatchMode(prev => !prev);
    setSelectedBatchPets([]);
  }, []);

  // 拥有状态筛选按钮切换
  const handleToggleOwnershipFilter = useCallback((kind: 'owned' | 'unowned') => {
    setOwnershipFilter(prev => (prev === kind ? 'all' : kind));
  }, []);

  // 全选当前可见的所有宠物
  const handleSelectAllVisible = useCallback(() => {
    const allVisiblePetIds: number[] = [];
    Object.values(filteredPetsByMagic).forEach(list => {
      list.forEach(pet => {
        if (!allVisiblePetIds.includes(pet.id)) {
          allVisiblePetIds.push(pet.id);
        }
      });
    });
    setSelectedBatchPets(allVisiblePetIds);
  }, [filteredPetsByMagic]);

  // ==================== 批量操作栏拖拽 ====================
  const handleBatchPanelMouseDown = useCallback((e: React.MouseEvent) => {
    // 只有点击标题栏才能拖拽
    if ((e.target as HTMLElement).closest('.batch-panel-header')) {
      setIsDraggingBatchPanel(true);
      batchPanelDragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        initialX: batchPanelPos.x,
        initialY: batchPanelPos.y,
      };
      e.preventDefault();
    }
  }, [batchPanelPos]);

  const handleBatchPanelMouseMove = useCallback((e: MouseEvent) => {
    if (!isDraggingBatchPanel || !batchPanelDragRef.current) return;
    const dx = e.clientX - batchPanelDragRef.current.startX;
    const dy = e.clientY - batchPanelDragRef.current.startY;
    setBatchPanelPos({
      x: Math.max(0, Math.min(window.innerWidth - 200, batchPanelDragRef.current.initialX + dx)),
      y: Math.max(0, Math.min(window.innerHeight - 150, batchPanelDragRef.current.initialY + dy)),
    });
  }, [isDraggingBatchPanel]);

  const handleBatchPanelMouseUp = useCallback(() => {
    setIsDraggingBatchPanel(false);
    batchPanelDragRef.current = null;
  }, []);

  // 监听拖拽事件
  useEffect(() => {
    if (isDraggingBatchPanel) {
      window.addEventListener('mousemove', handleBatchPanelMouseMove);
      window.addEventListener('mouseup', handleBatchPanelMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleBatchPanelMouseMove);
        window.removeEventListener('mouseup', handleBatchPanelMouseUp);
      };
    }
  }, [isDraggingBatchPanel, handleBatchPanelMouseMove, handleBatchPanelMouseUp]);

  // ==================== 导入 / 导出 ====================
  // 导入宠物
  const handleImportPets = useCallback(() => {
    if (!importText.trim()) {
      showNotification('请输入宠物列表', 'error');
      return;
    }
    const { found, notFound } = accountManager.parsePetInput(importText);
    if (found.length > 0) {
      const result = accountManager.batchAddPetsToCurrentAccount(found);
      showNotification(`成功导入 ${result.added} 只宠物，${notFound.length} 只未找到`);
    } else {
      showNotification('未找到匹配的宠物', 'error');
    }
    setImportText('');
    setImportExportModal({ open: false, mode: 'import' });
    refreshOwnership();
  }, [importText, refreshOwnership, showNotification]);

  // 获取导出文本
  const getExportText = useCallback(() => {
    const petIds = accountManager.getCurrentAccountPetIds();
    if (exportFormat === 'id') {
      return petIds.join(', ');
    } else {
      return petIds.map(id => getPetById(id)?.name || id).join(', ');
    }
  }, [exportFormat]);

  // 复制到剪贴板（复制与降级逻辑统一走 utils/clipboard）
  const copyToClipboard = useCallback(async (text: string) => {
    const success = await copyTextToClipboard(text);
    if (success) {
      showNotification('已复制到剪贴板');
    } else {
      showNotification('复制失败', 'error');
    }
  }, [showNotification]);

  const handleCopyExport = useCallback(() => {
    copyToClipboard(getExportText());
  }, [copyToClipboard, getExportText]);

  // 切换导入/导出模式
  const handleSwitchImportExportMode = useCallback((mode: ImportExportMode) => {
    setImportExportModal({ open: true, mode });
    if (mode === 'import') {
      setImportText('');
    } else {
      setExportFormat('id');
    }
  }, []);

  const handleCloseImportExportModal = useCallback(() => {
    setImportExportModal({ open: false, mode: 'import' });
  }, []);

  // ==================== 禁赛 ====================
  // 禁赛操作：统一处理右键菜单与面板按钮的「加入/移出禁赛」请求
  const toggleBanPet = useCallback((petId: number) => {
    // 情况一：当前生效的官方每周禁赛 → 允许移除，移除方式是记入剔除名单（接口数据本身不改动）
    if (activeOfficialBannedPets.includes(petId)) {
      setExcludedOfficialBans(prev => (prev.includes(petId) ? prev : [...prev, petId]));
      // 同步清理手动名单中的同名项：换周场景下该宠物可能曾被手动添加过，避免移除后仍有残留
      setBannedPets(prev => prev.filter(id => id !== petId));
      Live2DMessageHelper.showRocoSimulatorMessage('UNBAN_PET');
      showNotification('已移出官方每周禁赛');
      return;
    }

    // 情况二：曾被剔除的官方项再次被加入 → 撤销剔除记录，让它重新归属官方名单
    if (officialBannedPets.includes(petId)) {
      setExcludedOfficialBans(prev => prev.filter(id => id !== petId));
      Live2DMessageHelper.showRocoSimulatorMessage('BAN_PET');
      showNotification('已恢复到官方每周禁赛');
      return;
    }

    // 情况三：用户自定义禁赛 → 常规增删
    if (bannedPets.includes(petId)) {
      setBannedPets(prev => prev.filter(id => id !== petId));
      Live2DMessageHelper.showRocoSimulatorMessage('UNBAN_PET');
      showNotification('已移出禁赛列表');
    } else {
      setBannedPets(prev => [...prev, petId]);
      Live2DMessageHelper.showRocoSimulatorMessage('BAN_PET');
      showNotification('已添加到禁赛列表');
    }
  }, [showNotification, activeOfficialBannedPets, officialBannedPets, bannedPets, setExcludedOfficialBans]);

  // 清空禁赛（一键清空全部，含官方每周禁赛）
  const clearBanned = useCallback(() => {
    setBannedPets([]);
    // 官方项一并清掉：把当前生效的官方项全部记入剔除名单，使其不再显示
    setExcludedOfficialBans(prev => {
      const next = [...prev];
      activeOfficialBannedPets.forEach(id => {
        if (!next.includes(id)) next.push(id);
      });
      return next;
    });
    showNotification('已清空全部禁赛');
  }, [activeOfficialBannedPets, setExcludedOfficialBans, showNotification]);

  // 一键恢复官方每周禁赛：清空剔除名单，让接口下发的官方名单重新全部生效
  const restoreOfficialBans = useCallback(() => {
    if (excludedOfficialBans.length === 0) {
      showNotification('官方每周禁赛已是完整状态');
      return;
    }
    setExcludedOfficialBans([]);
    showNotification('已恢复官方每周禁赛');
  }, [excludedOfficialBans.length, setExcludedOfficialBans, showNotification]);

  // 批量添加禁赛
  const batchAddBanned = useCallback(() => {
    const inputs = batchInput.split(/[,，]/).map(item => item.trim().replace(/[.。]+$/, '')).filter(Boolean);
    let addedCount = 0;
    const notFound: string[] = [];
    // 已在禁赛名单中的宠物（含官方每周禁赛），单独统计以便给出准确提示
    const alreadyBanned: string[] = [];

    inputs.forEach(input => {
      const petId = parseInt(input);
      if (!isNaN(petId)) {
        const pet = getPetById(petId);
        if (!pet) {
          notFound.push(input);
        } else if (allBannedPets.includes(petId)) {
          alreadyBanned.push(pet.name);
        } else {
          setBannedPets(prev => [...prev, petId]);
          addedCount++;
        }
      } else {
        // 按名称匹配
        const pet = pets.find(p => p.name.includes(input));
        if (!pet) {
          notFound.push(input);
        } else if (allBannedPets.includes(pet.id)) {
          alreadyBanned.push(pet.name);
        } else {
          setBannedPets(prev => [...prev, pet.id]);
          addedCount++;
        }
      }
    });

    if (addedCount > 0) {
      showNotification(`成功添加 ${addedCount} 个宠物到禁赛列表`);
    }
    if (alreadyBanned.length > 0) {
      showNotification(`已在禁赛名单中: ${alreadyBanned.join(', ')}`, 'error');
    }
    if (notFound.length > 0) {
      showNotification(`未找到: ${notFound.join(', ')}`, 'error');
    }

    setBatchInput('');
    setModals(prev => ({ ...prev, batchBan: false }));
  }, [batchInput, allBannedPets, showNotification]);

  // ==================== 阵容 ====================
  // 添加到阵容
  const addToLineup = useCallback((petId: number, silent = false) => {
    // 禁赛宠物（含官方每周禁赛）不能进入阵容，此处统一拦截，覆盖点击、右键与批量添加等入口
    if (allBannedPets.includes(petId)) {
      const bannedPet = getPetById(petId);
      if (!silent) showNotification(`${bannedPet?.name || '该宠物'} 处于禁赛状态，无法加入阵容`, 'error');
      return false;
    }

    if (lineup.length >= 6) {
      if (!silent) {
        Live2DMessageHelper.showRocoSimulatorMessage('LINEUP_FULL');
        showNotification('阵容已满，最多6只宠物', 'error');
      }
      return false;
    }

    if (lineup.includes(petId)) {
      if (!silent) showNotification('该宠物已在阵容中', 'error');
      return false;
    }

    // 总魔力值上限 16：与页面说明保持一致，避免生成非法阵容
    const pet = getPetById(petId);
    const totalMagic = lineup.reduce((sum, id) => sum + (getPetById(id)?.magic || 0), 0);
    if (pet && totalMagic + pet.magic > 16) {
      if (!silent) showNotification('阵容总魔力值不能超过 16', 'error');
      return false;
    }

    // 检查互斥
    for (const existingId of lineup) {
      if (arePetsExclusive(petId, existingId)) {
        const pet1 = getPetById(petId);
        const pet2 = getPetById(existingId);
        if (!silent) {
          Live2DMessageHelper.showRocoSimulatorMessage('EXCLUSIVE_CONFLICT');
          showNotification(`${pet1?.name} 与 ${pet2?.name} 互斥，无法同时参赛`, 'error');
        }
        return false;
      }
    }

    // 如果宠物有血脉且未选择过，默认选择第一个血脉（部分宠物例外）
    const petTalents = getPetTalents(petId);
    if (petTalents.length > 0 && !selectedTalents[petId]) {
      // 定义需要默认选择第二个血脉的宠物ID列表
      const secondTalentDefaultPets = [3152, 3362];
      // 定义不需要默认选择血脉的宠物ID列表（戟叶蓼、雷嘉、洛一纪）
      const noTalentDefaultPets = [3298, 2817, 3034];

      // 判断当前宠物的血脉选择策略
      if (secondTalentDefaultPets.includes(petId)) {
        // 翡翠皇后和塞勒姆：默认选择第二个血脉
        setSelectedTalents(prev => ({
          ...prev,
          [petId]: petTalents[1],
        }));
      } else if (!noTalentDefaultPets.includes(petId)) {
        // 其他有血脉的宠物（除戟叶蓼、雷嘉、洛一纪外）：默认选择第一个血脉
        setSelectedTalents(prev => ({
          ...prev,
          [petId]: petTalents[0],
        }));
      }
      // 戟叶蓼、雷嘉、洛一纪：不自动选择血脉，保持为0（无血脉状态）
    }

    setLineup(prev => [...prev, petId]);
    if (!silent) {
      Live2DMessageHelper.showRocoSimulatorMessage('ADD_TO_LINEUP');
      showNotification('已添加到阵容');
    }
    return true;
  }, [lineup, selectedTalents, showNotification, allBannedPets]);

  // 从阵容移除
  const removeFromLineup = useCallback((petId: number) => {
    setLineup(prev => prev.filter(id => id !== petId));
    // 如果是自定义宠物，删除其信息
    setCustomPets(prev => {
      const newCustomPets = { ...prev };
      delete newCustomPets[petId];
      return newCustomPets;
    });
    Live2DMessageHelper.showRocoSimulatorMessage('REMOVE_FROM_LINEUP');
    showNotification('已从阵容移除');
  }, [showNotification]);

  // 清空阵容
  const clearLineup = useCallback(() => {
    setLineup([]);
    setCustomPets({}); // 清空自定义宠物信息
    Live2DMessageHelper.showRocoSimulatorMessage('CLEAR_LINEUP');
    showNotification('阵容已清空');
  }, [showNotification]);

  // 阵容条目点击（拖拽结束后不触发移除）
  const handleLineupCardClick = useCallback((petId: number) => {
    // 只有没有发生拖拽时才移除宠物
    if (!hasDragged) {
      removeFromLineup(petId);
    }
    // 重置拖拽标志
    setHasDragged(false);
  }, [hasDragged, removeFromLineup]);

  // 拖拽排序 - 交换两个位置
  const handleDragStart = useCallback((index: number) => {
    setDraggedIndex(index);
    setHasDragged(false); // 重置拖拽标志
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent, index: number) => {
    e.preventDefault();
    setDragOverIndex(index);
    setHasDragged(true); // 标记发生了拖拽
  }, []);

  const handleDrop = useCallback((e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === dropIndex) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      setHasDragged(false);
      return;
    }

    // 交换位置
    setLineup(prev => {
      const newLineup = [...prev];
      const temp = newLineup[draggedIndex];
      newLineup[draggedIndex] = newLineup[dropIndex];
      newLineup[dropIndex] = temp;
      return newLineup;
    });

    setDraggedIndex(null);
    setDragOverIndex(null);
    setHasDragged(false);
    showNotification('位置已调整');
  }, [draggedIndex, showNotification]);

  const handleDragEnd = useCallback(() => {
    setDraggedIndex(null);
    setDragOverIndex(null);
    // 注意：不在此处重置 hasDragged，让 click 事件处理器读取它
  }, []);

  // 添加自定义宠物到阵容
  const addCustomPetToLineup = useCallback(() => {
    const petId = parseInt(customPetId);
    if (isNaN(petId) || petId <= 0) {
      showNotification('请输入有效的宠物编号', 'error');
      return;
    }

    if (lineup.length >= 6) {
      showNotification('阵容已满，最多6只宠物', 'error');
      return;
    }

    if (lineup.includes(petId)) {
      showNotification('该宠物已在阵容中', 'error');
      return;
    }

    // 检查互斥
    for (const existingId of lineup) {
      if (arePetsExclusive(petId, existingId)) {
        const pet1Name = customPetName || `宠物#${petId}`;
        const pet2 = getPetById(existingId);
        showNotification(`${pet1Name} 与 ${pet2?.name || '未知宠物'} 互斥，无法同时参赛`, 'error');
        return;
      }
    }

    // 添加到阵容
    setLineup(prev => [...prev, petId]);

    // 保存自定义宠物信息
    setCustomPets(prev => ({
      ...prev,
      [petId]: {
        name: customPetName || `宠物#${petId}`,
        magic: customPetMagic,
      },
    }));

    showNotification(`已添加${customPetName || `宠物#${petId}`}到阵容`);

    // 重置输入并关闭模态框
    setCustomPetId('');
    setCustomPetName('');
    setCustomPetMagic(1);
    setShowCustomPetModal(false);
  }, [customPetId, customPetName, customPetMagic, lineup, showNotification]);

  // 批量添加阵容 - 带输入验证和去重
  const batchAddLineup = useCallback(() => {
    // 解析输入并去重
    const inputs = batchInput.split(/[,，\n]/).map(item => item.trim()).filter(Boolean);
    const uniqueInputs = [...new Set(inputs)]; // 去重

    // 验证输入长度
    if (uniqueInputs.length === 0) {
      showNotification('请输入有效的宠物名称或编号', 'error');
      return;
    }

    // 检查阵容是否已满
    if (lineup.length >= 6) {
      showNotification('阵容已满，无法添加更多宠物', 'error');
      return;
    }

    const slots = Math.max(0, 6 - lineup.length);
    if (slots === 0) {
      showNotification('阵容已满，无法添加更多宠物', 'error');
      return;
    }

    let magicTotal = lineup.reduce((sum, id) => sum + (getPetById(id)?.magic || 0), 0);
    const accepted: Pet[] = [];
    const acceptedIds = new Set<number>(lineup);
    const failed: string[] = [];
    const alreadyInLineup: string[] = [];
    const overLimit: string[] = [];

    uniqueInputs.forEach(input => {
      const petId = parseInt(input);
      let pet: Pet | undefined;

      if (!isNaN(petId)) {
        pet = getPetById(petId);
      } else {
        // 优先精确匹配，再模糊匹配
        pet = pets.find(p => p.name === input) || pets.find(p => p.name.includes(input));
      }

      if (!pet) {
        failed.push(input);
        return;
      }
      if (acceptedIds.has(pet.id)) {
        alreadyInLineup.push(input);
        return;
      }
      if (allBannedPets.includes(pet.id)) {
        failed.push(input);
        return;
      }
      // 先按最终阵容做原子校验：数量、互斥、总魔力都在写入前判断
      if (accepted.length >= slots) {
        overLimit.push(input);
        return;
      }
      const prospectiveIds = [...lineup, ...accepted.map(p => p.id)];
      if (prospectiveIds.some(id => arePetsExclusive(pet!.id, id))) {
        failed.push(input);
        return;
      }
      if (magicTotal + pet.magic > 16) {
        overLimit.push(input);
        return;
      }

      accepted.push(pet);
      acceptedIds.add(pet.id);
      magicTotal += pet.magic;
    });

    // 一次性提交，避免循环中 addToLineup 读到旧的 lineup 闭包
    accepted.forEach(pet => addToLineup(pet.id, true));
    const addedCount = accepted.length;

    // 构建通知消息
    const messages: string[] = [];
    if (addedCount > 0) {
      messages.push(`成功添加 ${addedCount} 个宠物到阵容`);
    }
    if (alreadyInLineup.length > 0) {
      messages.push(`${alreadyInLineup.length} 个宠物已在阵容中`);
    }
    if (overLimit.length > 0) {
      messages.push(`${overLimit.length} 个超出数量或魔力上限: ${overLimit.join(', ')}`);
    }
    if (failed.length > 0) {
      messages.push(`${failed.length} 个未找到或不可用: ${failed.join(', ')}`);
    }

    if (messages.length > 0) {
      const hasError = failed.length > 0 || alreadyInLineup.length > 0 || overLimit.length > 0;
      showNotification(messages.join('；'), hasError ? 'error' : 'success');
    }

    setBatchInput('');
    setModals(prev => ({ ...prev, batchLineup: false }));
  }, [batchInput, addToLineup, showNotification, lineup, allBannedPets]);

  // 计算总魔力值
  const totalMagic = useMemo(() => {
    return lineup.reduce((sum, petId) => {
      const pet = getPetById(petId);
      if (pet) {
        return sum + pet.magic;
      }
      // 对于自定义宠物，从 customPets 中获取费用
      const customPet = customPets[petId];
      return sum + (customPet?.magic || 1);
    }, 0);
  }, [lineup, customPets]);

  // ==================== 外观 / 血脉 ====================
  // 切换外观
  const selectSkin = useCallback((petId: number, skinIndex: number) => {
    setSelectedSkins(prev => ({
      ...prev,
      [petId]: skinIndex,
    }));
    Live2DMessageHelper.showRocoSimulatorMessage('SWITCH_SKIN');
    showNotification('外观已切换');
    setModals(prev => ({ ...prev, skin: false }));
  }, [showNotification]);

  // 选择血脉
  const selectTalent = useCallback((petId: number, talentId: number) => {
    setSelectedTalents(prev => ({
      ...prev,
      [petId]: talentId,
    }));
    Live2DMessageHelper.showRocoSimulatorMessage('SELECT_TALENT');
    const pet = getPetById(petId);
    const talent = talentData.find(t => t.id === talentId);
    if (talentId === 0) {
      showNotification(`已为 ${pet?.name} 选择不携带血脉`);
    } else {
      showNotification(`已为 ${pet?.name} 选择血脉：${talent?.name}`);
    }
    setModals(prev => ({ ...prev, talent: false }));
  }, [showNotification]);

  // 打开外观 / 血脉选择模态框
  const openSkinModal = useCallback((petId: number) => {
    setCurrentPetId(petId);
    setModals(prev => ({ ...prev, skin: true }));
  }, []);

  const openTalentModal = useCallback((petId: number) => {
    setCurrentPetId(petId);
    setModals(prev => ({ ...prev, talent: true }));
  }, []);

  // 在数据库详情面板查看宠物资料（资料卡 / 技能解析）
  const viewPetDetail = useCallback((petId: number, tab: PetDetailTab) => {
    setSelectedPetId(petId);
    setDetailTab(tab);
    setHighlightKey('');
    // 若从阵容放大视图进入，关闭放大视图以便看到主面板
    setIsLineupExpanded(false);
  }, []);

  const openPetCard = useCallback((petId: number) => {
    viewPetDetail(petId, 'card');
  }, [viewPetDetail]);

  const openPetTalentAnalysis = useCallback((petId: number) => {
    viewPetDetail(petId, 'talent');
  }, [viewPetDetail]);

  const openPetAnalysis = useCallback((petId: number) => {
    viewPetDetail(petId, 'analysis');
  }, [viewPetDetail]);

  // 左侧列表快捷加入/移出阵容
  const handleQuickToggleLineup = useCallback((petId: number) => {
    if (lineup.includes(petId)) {
      removeFromLineup(petId);
    } else {
      addToLineup(petId);
    }
  }, [lineup, removeFromLineup, addToLineup]);

  // 拥有状态查询（依赖 ownershipVersion 触发刷新）
  const isPetOwned = useCallback((petId: number) => accountManager.hasPet(petId), [ownershipVersion]);

  // 数据库中当前选中的宠物
  const selectedPet = selectedPetId !== null ? getPetById(selectedPetId) ?? null : null;

  // 搜索内容命中：自动切换到对应标签并定位到具体技能/血脉卡片
  // 记录已经做过自动跳转的搜索词：之后用户手动选别的宠物时不再抢选择
  const contentJumpQueryRef = useRef('');
  useEffect(() => {
    const query = searchQuery.trim();
    if (!query) {
      setHighlightKey('');
      contentJumpQueryRef.current = '';
      return;
    }

    // 收集当前搜索结果里的宠物（排序视图或魔力分组视图）
    const resultPets: Pet[] = sortedPets
      ? sortedPets
      : Object.values(filteredPetsByMagic).flat();

    // 当前选中宠物有技能/血脉命中：只定位标签 + 高亮对应卡片，不换宠物
    const ownMatch = selectedPet
      ? findContentMatch(selectedPet.id, selectedPet.name, query)
      : null;
    if (ownMatch?.isContent) {
      contentJumpQueryRef.current = query;
      setDetailTab(ownMatch.tab);
      setHighlightKey(ownMatch.key);
      return;
    }

    // 搜索词刚变化：跳到结果里第一只技能/血脉内容命中的宠物。
    // 列表是防抖过滤的：等它跟上当前搜索词再找，否则拿到的是上一个搜索词的结果
    if (debouncedSearchQuery.trim() !== query) return;
    // 搜索词命中了宠物名/编号（按名称找宠物）时不跳，否则会选到技能描述里恰好提到这个名字的别的宠物
    if (contentJumpQueryRef.current !== query) {
      contentJumpQueryRef.current = query;
      const lowerQuery = query.toLowerCase();
      const isNameSearch = resultPets.some(
        p => p.name.toLowerCase().includes(lowerQuery) || String(p.id).includes(query),
      );
      if (!isNameSearch) {
        const target = resultPets.find(
          p => findContentMatch(p.id, p.name, query)?.isContent,
        );
        if (target) {
          const match = findContentMatch(target.id, target.name, query);
          setSelectedPetId(target.id);
          setDetailTab(match?.tab ?? 'analysis');
          setHighlightKey(match?.key ?? '');
          return;
        }
      }
    }
    // 没有技能/血脉内容命中（只是名称/编号搜索/被动）：不高亮、不切标签
    setHighlightKey('');
    // selectedPet 每次渲染都是新对象，用 selectedPetId 作依赖避免 effect 反复触发
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, debouncedSearchQuery, selectedPetId]);

  // ==================== 右键菜单定位 ====================
  // 处理右键菜单 - 带边界检测
  const handleContextMenu = useCallback((e: React.MouseEvent, petId: number, context: 'list' | 'banned' | 'lineup') => {
    e.preventDefault();

    // 菜单尺寸估算
    const menuWidth = 190;
    const menuHeight = 280;

    // 边界检测 - 确保菜单不会超出屏幕
    // 键盘触发时 clientX/clientY 可能为 0，此时以触发元素的位置为准
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect?.();
    let x = (e.clientX || rect?.left || 0);
    let y = (e.clientY || rect?.bottom || 0);

    // 如果右侧空间不足，菜单向左显示
    if (x + menuWidth > window.innerWidth) {
      x = x - menuWidth;
    }

    // 如果底部空间不足，菜单向上显示
    if (y + menuHeight > window.innerHeight) {
      y = y - menuHeight;
    }

    setContextMenu({
      visible: true,
      x,
      y,
      petId,
      context,
    });
  }, []);

  // 隐藏右键菜单
  const hideContextMenu = useCallback(() => {
    setContextMenu(prev => ({ ...prev, visible: false }));
  }, []);

  return (
    <div className="flex flex-1 flex-col gap-3" style={DESATURATED_PALETTE}>
      {/* 顶部通知 */}
      <AnimatePresence>
        {notification && <NotificationToast notification={notification} />}
      </AnimatePresence>

      {/* 顶部阵容条 */}
      <LineupBar
        isDark={isDark}
        lineup={lineup}
        customPets={customPets}
        selectedSkins={selectedSkins}
        selectedTalents={selectedTalents}
        totalMagic={totalMagic}
        showSkinButton={showSkinButton}
        getMagicColor={getMagicColor}
        draggedIndex={draggedIndex}
        dragOverIndex={dragOverIndex}
        onOpenExpanded={() => setIsLineupExpanded(true)}
        onOpenBatchLineup={() => setModals(prev => ({ ...prev, batchLineup: true }))}
        onOpenCustomPet={() => setShowCustomPetModal(true)}
        onClearLineup={clearLineup}
        onToggleShowSkinButton={() => setShowSkinButton(prev => !prev)}
        onOpenRules={() => setModals(prev => ({ ...prev, rules: true }))}
        onLineupCardClick={handleLineupCardClick}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onDragEnd={handleDragEnd}
      />

      {/* 数据库主体：左侧宠物列表（吸顶、内部独立滚动）+ 右侧宠物详情（随整页滚动，顶部信息栏可滚出视口） */}
      <div className="flex flex-1 flex-col gap-3 lg:flex-row lg:items-start">
        <DatabaseSidebar
          searchQuery={searchQuery}
          magicFilter={magicFilter}
          ownershipFilter={ownershipFilter}
          isBatchMode={isBatchMode}
          showHiddenPets={showHiddenPets}
          filteredPetsByMagic={filteredPetsByMagic}
          sortedPets={sortedPets}
          hasSearchResults={hasSearchResults}
          statSort={statSort}
          onStatSortChange={setStatSort}
          selectedPetId={selectedPetId}
          allBannedPets={allBannedPets}
          activeOfficialBannedPets={activeOfficialBannedPets}
          lineup={lineup}
          selectedBatchPets={selectedBatchPets}
          selectedSkins={selectedSkins}
          selectedTalents={selectedTalents}
          showSkinButton={showSkinButton}
          ownershipVersion={ownershipVersion}
          getMagicColor={getMagicColor}
          isOwned={isPetOwned}
          onSelectPet={setSelectedPetId}
          onSearchQueryChange={setSearchQuery}
          onMagicFilterChange={setMagicFilter}
          onToggleOwnershipFilter={handleToggleOwnershipFilter}
          onToggleBatchMode={handleToggleBatchMode}
          onOpenImportExport={() => setImportExportModal({ open: true, mode: 'import' })}
          onShowHiddenPetsChange={setShowHiddenPets}
          onToggleLineup={handleQuickToggleLineup}
          onToggleBatchSelect={handleToggleBatchSelect}
          onOpenSkin={openSkinModal}
          onContextMenu={handleContextMenu}
          onOpenBannedPanel={() => setShowBannedModal(true)}
        />

        <PetDetailPanel
          pet={selectedPet}
          isDark={isDark}
          magicColor={selectedPet ? getMagicColor(selectedPet.magic) : undefined}
          tab={detailTab}
          onTabChange={setDetailTab}
          highlightKey={highlightKey}
          searchQuery={searchQuery}
          isOwned={selectedPet ? isPetOwned(selectedPet.id) : false}
          inLineup={selectedPet ? lineup.includes(selectedPet.id) : false}
          isBanned={selectedPet ? allBannedPets.includes(selectedPet.id) : false}
          isOfficialBanned={selectedPet ? activeOfficialBannedPets.includes(selectedPet.id) : false}
          selectedSkinIndex={selectedPet ? selectedSkins[selectedPet.id] : undefined}
          selectedTalentId={selectedPet ? selectedTalents[selectedPet.id] : undefined}
          onAddToLineup={addToLineup}
          onRemoveFromLineup={removeFromLineup}
          onToggleBan={toggleBanPet}
          onToggleOwnership={togglePetOwnership}
          onOpenSkin={openSkinModal}
          onOpenTalent={openTalentModal}
          onSelectSkin={selectSkin}
          onSelectTalent={selectTalent}
          onContextMenu={handleContextMenu}
        />
      </div>

      {/* 宠物右键菜单 */}
      <PetContextMenu
        contextMenu={contextMenu}
        allBannedPets={allBannedPets}
        lineup={lineup}
        isOwned={contextMenu.petId ? accountManager.hasPet(contextMenu.petId) : false}
        onHide={hideContextMenu}
        onToggleBan={toggleBanPet}
        onAddToLineup={addToLineup}
        onRemoveFromLineup={removeFromLineup}
        onOpenSkin={openSkinModal}
        onOpenTalent={openTalentModal}
        onOpenCard={openPetCard}
        onOpenTalentAnalysis={openPetTalentAnalysis}
        onOpenAnalysis={openPetAnalysis}
        onMarkOwned={markPetOwned}
        onMarkUnowned={markPetUnowned}
      />

      {/* 批量操作栏 - 可拖拽，悬浮在页面上 */}
      {isBatchMode && (
        <BatchActionPanel
          selectedCount={selectedBatchPets.length}
          position={batchPanelPos}
          isDragging={isDraggingBatchPanel}
          onMouseDown={handleBatchPanelMouseDown}
          onSelectAll={handleSelectAllVisible}
          onClearSelection={() => setSelectedBatchPets([])}
          onMarkOwned={() => batchToggleOwnership(true)}
          onMarkUnowned={() => batchToggleOwnership(false)}
          onExit={handleToggleBatchMode}
        />
      )}

      {/* 外观选择模态框 */}
      {modals.skin && currentPetId && (
        <SkinModal
          petId={currentPetId}
          selectedSkinIndex={selectedSkins[currentPetId]}
          isDark={isDark}
          onSelectSkin={selectSkin}
          onClose={() => setModals(prev => ({ ...prev, skin: false }))}
        />
      )}

      {/* 血脉选择模态框 */}
      {modals.talent && currentPetId && (
        <TalentModal
          petId={currentPetId}
          selectedTalentId={selectedTalents[currentPetId] || 0}
          isDark={isDark}
          onSelectTalent={selectTalent}
          onClose={() => setModals(prev => ({ ...prev, talent: false }))}
        />
      )}

      {/* 互斥规则模态框 */}
      {modals.rules && (
        <RulesModal
          isDark={isDark}
          onClose={() => setModals(prev => ({ ...prev, rules: false }))}
        />
      )}

      {/* 批量添加禁赛模态框 */}
      {modals.batchBan && (
        <BatchBanModal
          isDark={isDark}
          batchInput={batchInput}
          onBatchInputChange={setBatchInput}
          onCancel={() => setModals(prev => ({ ...prev, batchBan: false }))}
          onConfirm={batchAddBanned}
        />
      )}

      {/* 批量添加阵容模态框 */}
      {modals.batchLineup && (
        <BatchLineupModal
          isDark={isDark}
          batchInput={batchInput}
          onBatchInputChange={setBatchInput}
          onCancel={() => setModals(prev => ({ ...prev, batchLineup: false }))}
          onConfirm={batchAddLineup}
        />
      )}

      {/* 自定义宠物模态框 */}
      {showCustomPetModal && (
        <CustomPetModal
          isDark={isDark}
          customPetId={customPetId}
          customPetName={customPetName}
          customPetMagic={customPetMagic}
          onCustomPetIdChange={setCustomPetId}
          onCustomPetNameChange={setCustomPetName}
          onCustomPetMagicChange={setCustomPetMagic}
          onCancel={() => setShowCustomPetModal(false)}
          onConfirm={addCustomPetToLineup}
        />
      )}

      {/* 阵容放大模态框 */}
      {isLineupExpanded && (
        <ExpandedLineupModal
          isDark={isDark}
          lineup={lineup}
          customPets={customPets}
          selectedSkins={selectedSkins}
          selectedTalents={selectedTalents}
          totalMagic={totalMagic}
          draggedIndex={draggedIndex}
          dragOverIndex={dragOverIndex}
          getMagicColor={getMagicColor}
          onClose={() => setIsLineupExpanded(false)}
          onLineupCardClick={handleLineupCardClick}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onDragEnd={handleDragEnd}
          onOpenSkin={openSkinModal}
          onOpenTalent={openTalentModal}
          onOpenCard={openPetCard}
          onOpenTalentAnalysis={openPetTalentAnalysis}
          onOpenAnalysis={openPetAnalysis}
        />
      )}

      {/* 禁赛名单弹窗 */}
      {showBannedModal && (
        <BannedModal
          allBannedPets={allBannedPets}
          activeOfficialBannedPets={activeOfficialBannedPets}
          excludedOfficialBansCount={excludedOfficialBans.length}
          onRestoreOfficialBans={restoreOfficialBans}
          onOpenBatchBan={() => {
            setShowBannedModal(false);
            setModals(prev => ({ ...prev, batchBan: true }));
          }}
          onClearBanned={clearBanned}
          onRemoveBan={toggleBanPet}
          onClose={() => setShowBannedModal(false)}
        />
      )}

      {/* 导入/导出模态框 */}
      {importExportModal.open && (
        <ImportExportModal
          isDark={isDark}
          mode={importExportModal.mode}
          importText={importText}
          exportFormat={exportFormat}
          exportText={getExportText()}
          onClose={handleCloseImportExportModal}
          onSwitchMode={handleSwitchImportExportMode}
          onImportTextChange={setImportText}
          onExportFormatChange={setExportFormat}
          onImport={handleImportPets}
          onCopy={handleCopyExport}
        />
      )}
    </div>
  );
}
