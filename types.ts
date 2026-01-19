
export enum TransactionType {
  INBOUND = 'INBOUND',
  OUTBOUND = 'OUTBOUND',
  ADJUSTMENT = 'ADJUSTMENT'
}

export type ItemType = 'RAW' | 'FINISHED';

export enum UserRole {
  ADMIN = 'ADMIN',      // 系统管理员：全权限
  MANAGER = 'MANAGER',  // 仓库经理：档案管理、报表查看、AI 决策
  OPERATOR = 'OPERATOR' // 仓库员工：入出库操作、明细查看
}

export interface User {
  id: string;
  username: string;
  role: UserRole;
  displayName: string;
  avatar?: string;
}

export interface BOMItem {
  itemId: string;
  quantity: number;
}

export interface BOMHistoryEntry {
  id: string;
  date: string;
  performer: string;
  description: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  sku: string;
  package: string;
  manufacturer: string;
  quantity: number;
  minThreshold: number;
  unitPrice: number;
  location: string;
  lastUpdated: string;
  itemType: ItemType;
  equipmentName?: string; 
  bom?: BOMItem[]; 
  bomHistory?: BOMHistoryEntry[]; 
}

export interface Transaction {
  id: string;
  itemId: string;
  type: TransactionType;
  quantity: number;
  date: string;
  note: string;
  performer: string;
}

export interface DashboardStats {
  totalItems: number;
  lowStockItems: number;
  totalValue: number;
  recentTransactions: Transaction[];
}
