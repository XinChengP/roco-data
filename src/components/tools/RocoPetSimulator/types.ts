import type { ReactNode } from 'react';
import type { Pet } from '@/data/rocoPets';

/** 右键菜单上下文 */
export type ContextMenuContext = 'list' | 'banned' | 'lineup';

/** 宠物卡片展示上下文 */
export type PetCardContext = ContextMenuContext | 'hidden';

/** 宠物拥有状态筛选 */
export type OwnershipFilter = 'all' | 'owned' | 'unowned';

/** 种族值排序字段：各项 + 总和 */
export type StatSortKey = 'total' | 'hp' | 'atk' | 'def' | 'spAtk' | 'spDef' | 'speed';

/** 排序方向 */
export type SortDirection = 'asc' | 'desc';

/** 排序配置，null 表示不排序（按默认魔力分组） */
export interface StatSort {
  key: StatSortKey;
  direction: SortDirection;
}

/** 通知类型 */
export type NotificationType = 'success' | 'error';

/** 导出格式 */
export type ExportFormat = 'id' | 'name';

/** 导入/导出模态框模式 */
export type ImportExportMode = 'import' | 'export';

/** 右键菜单状态 */
export interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
  petId: number | null;
  context: PetCardContext;
}

/** 模态框开关状态 */
export interface ModalState {
  skin: boolean;
  talent: boolean;
  rules: boolean;
  batchBan: boolean;
  batchLineup: boolean;
}

/** 宠物详情弹窗选项卡 */
export type PetDetailTab = 'card' | 'talent' | 'analysis';

/** 通知状态 */
export interface NotificationState {
  message: string;
  type: NotificationType;
}

/** 阵容放大视图专用右键菜单状态 */
export interface ExpandedContextMenuState {
  visible: boolean;
  x: number;
  y: number;
  petId: number | null;
}

/** 自定义宠物信息 */
export interface CustomPetInfo {
  name: string;
  magic: number;
}

/** 导入/导出模态框状态 */
export interface ImportExportModalState {
  open: boolean;
  mode: ImportExportMode;
}

/** 魔力值配色（亮/暗两套） */
export interface MagicColorSet {
  bg: string;
  text: string;
  border: string;
  color: string;
  badge: string;
}

/** 统一的宠物卡片渲染函数签名 */
export type RenderPetCard = (pet: Pet, context: PetCardContext) => ReactNode;
