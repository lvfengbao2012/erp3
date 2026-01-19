
import { InventoryItem, Transaction, TransactionType, User, UserRole } from './types';

export const CATEGORIES = [
  '电阻器',
  '电容器',
  '集成电路',
  '单片机',
  '连接器',
  '二极管',
  '三极管',
  '传感器',
  '智能终端',
  '控制板卡'
];

export const EQUIPMENTS = [
  '智能家居控制中心 V1',
  '工业级温度监控站',
  '自动化生产流水线 A',
  '车载多媒体系统',
  '医疗监护仪 X3'
];

export const INITIAL_USERS: User[] = [
  { id: 'u1', username: 'admin', role: UserRole.ADMIN, displayName: '超级管理员' },
  { id: 'u2', username: 'manager', role: UserRole.MANAGER, displayName: '李经理' },
  { id: 'u3', username: 'operator', role: UserRole.OPERATOR, displayName: '张操作员' }
];

export const INITIAL_INVENTORY: InventoryItem[] = [
  {
    id: '1',
    name: '10k Ohm 电阻 1/4W',
    category: '电阻器',
    sku: 'RES-10K-001',
    package: '直插',
    manufacturer: '国巨 (Yageo)',
    quantity: 1200,
    minThreshold: 500,
    unitPrice: 0.05,
    location: '货架 A1',
    lastUpdated: new Date().toISOString(),
    itemType: 'RAW'
  },
  {
    id: '2',
    name: 'ESP32-WROOM-32E',
    category: '单片机',
    sku: 'MCU-ESP32-02',
    package: '贴片',
    manufacturer: '乐鑫 (Espressif)',
    quantity: 100,
    minThreshold: 50,
    unitPrice: 3.50,
    location: '保险柜 02',
    lastUpdated: new Date().toISOString(),
    itemType: 'RAW'
  },
  {
    id: '3',
    name: '100uF 电解电容',
    category: '电容器',
    sku: 'CAP-100U-03',
    package: '径向',
    manufacturer: '松下 (Panasonic)',
    quantity: 200,
    minThreshold: 100,
    unitPrice: 0.12,
    location: '货架 B4',
    lastUpdated: new Date().toISOString(),
    itemType: 'RAW'
  },
  {
    id: 'f1',
    name: 'HY-01 智能温控主板',
    category: '控制板卡',
    sku: 'FG-HY01-PCB',
    package: '成品',
    manufacturer: '宏一电子',
    quantity: 10,
    minThreshold: 5,
    unitPrice: 45.00,
    location: '成品仓 C1',
    lastUpdated: new Date().toISOString(),
    itemType: 'FINISHED',
    equipmentName: '智能家居控制中心 V1',
    bom: [
      { itemId: '1', quantity: 10 },
      { itemId: '2', quantity: 1 }
    ]
  }
];

export const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 't1',
    itemId: '1',
    type: TransactionType.INBOUND,
    quantity: 1000,
    date: new Date(Date.now() - 86400000).toISOString(),
    note: '来自 DigiKey 的大宗采购',
    performer: '管理员'
  }
];
