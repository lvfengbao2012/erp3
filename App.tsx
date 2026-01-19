
import React, { useState, useMemo } from 'react';
import Layout from './components/Layout';
import { InventoryItem, Transaction, TransactionType, ItemType, BOMItem, BOMHistoryEntry, User, UserRole } from './types';
import { INITIAL_INVENTORY, INITIAL_TRANSACTIONS, CATEGORIES, EQUIPMENTS, INITIAL_USERS } from './constants';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const App: React.FC = () => {
  // Authentication State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [loginForm, setLoginForm] = useState({ username: '' });

  // App States
  const [activeTab, setActiveTab] = useState('dashboard');
  const [inventory, setInventory] = useState<InventoryItem[]>(INITIAL_INVENTORY);
  const [transactions, setTransactions] = useState<Transaction[]>(INITIAL_TRANSACTIONS);

  // Filtering
  const [equipmentFilter, setEquipmentFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // CRUD States
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [itemTypeForNew, setItemTypeForNew] = useState<ItemType>('RAW');

  // Computed Stats
  const stats = useMemo(() => {
    const totalItems = inventory.length;
    const lowStockItems = inventory.filter(item => item.quantity <= item.minThreshold);
    const totalValue = inventory.reduce((acc, item) => acc + (item.quantity * item.unitPrice), 0);
    return { totalItems, lowStockItems, totalValue };
  }, [inventory]);

  const chartData = useMemo(() => {
    return CATEGORIES.map(cat => ({
      name: cat,
      count: inventory.filter(item => item.category === cat).reduce((acc, i) => acc + i.quantity, 0),
    })).filter(d => d.count > 0);
  }, [inventory]);

  // --- Auth Handlers ---
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const user = users.find(u => u.username.toLowerCase() === loginForm.username.toLowerCase());
    if (user) {
      setCurrentUser(user);
    } else {
      alert('用户名不存在 (管理员: admin, 经理: manager, 操作员: operator)');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setActiveTab('dashboard');
  };

  // --- Permission Helper ---
  const canEditArchives = currentUser?.role === UserRole.ADMIN || currentUser?.role === UserRole.MANAGER;
  const isAdmin = currentUser?.role === UserRole.ADMIN;

  // --- Actions ---
  const handleAutoImportCommon = () => {
    if (!canEditArchives) return alert('权限不足');
    const commonItems: InventoryItem[] = [
      { id: 'c1', name: '1k Ohm 电阻 0603', category: '电阻器', sku: 'RES-1K-0603', package: 'SMD', manufacturer: '厚声', quantity: 5000, minThreshold: 1000, unitPrice: 0.01, location: '柜 R1', lastUpdated: new Date().toISOString(), itemType: 'RAW' },
      { id: 'c2', name: '0.1uF 陶瓷电容 0603', category: '电容器', sku: 'CAP-104-SMD', package: 'SMD', manufacturer: '三星', quantity: 3000, minThreshold: 800, unitPrice: 0.02, location: '柜 C1', lastUpdated: new Date().toISOString(), itemType: 'RAW' },
      { id: 'c3', name: 'S8050 三极管', category: '三极管', sku: 'TRI-S8050', package: 'SOT-23', manufacturer: '长电', quantity: 1000, minThreshold: 200, unitPrice: 0.12, location: '柜 Q1', lastUpdated: new Date().toISOString(), itemType: 'RAW' },
    ];
    const existingSkus = new Set(inventory.map(item => item.sku));
    const itemsToAdd = commonItems.filter(item => !existingSkus.has(item.sku)).map(item => ({ ...item, id: Math.random().toString(36).substr(2, 9) }));
    if (itemsToAdd.length > 0) {
      setInventory([...inventory, ...itemsToAdd]);
      alert(`成功录入 ${itemsToAdd.length} 种元件`);
    } else {
      alert('常用元件已存在');
    }
  };

  const handleSaveItem = (item: InventoryItem) => {
    if (!canEditArchives) return;
    if (editingItem) {
      setInventory(inventory.map(i => i.id === item.id ? { ...item, lastUpdated: new Date().toISOString() } : i));
    } else {
      setInventory([...inventory, { ...item, id: Math.random().toString(36).substr(2, 9), lastUpdated: new Date().toISOString(), bomHistory: [] }]);
    }
    setIsItemModalOpen(false);
    setEditingItem(null);
  };

  const handleAddTransaction = (itemId: string, type: TransactionType, qty: number, note: string, consumeBOM: boolean = false) => {
    const targetItem = inventory.find(i => i.id === itemId);
    if (!targetItem) return;

    const mainTransaction: Transaction = {
      id: Math.random().toString(36).substr(2, 9),
      itemId,
      type,
      quantity: qty,
      date: new Date().toISOString(),
      note: consumeBOM ? `[生产联动] ${note}` : note,
      performer: currentUser?.displayName || '系统'
    };

    let updatedInventory = [...inventory];
    let newTransactions = [mainTransaction, ...transactions];

    if (type === TransactionType.INBOUND && targetItem.itemType === 'FINISHED' && consumeBOM && targetItem.bom) {
      for (const bomPart of targetItem.bom) {
        const requiredQty = bomPart.quantity * qty;
        const rawPartIndex = updatedInventory.findIndex(i => i.id === bomPart.itemId);
        if (rawPartIndex !== -1) {
          updatedInventory[rawPartIndex].quantity -= requiredQty;
          newTransactions.unshift({
            id: Math.random().toString(36).substr(2, 9),
            itemId: bomPart.itemId,
            type: TransactionType.OUTBOUND,
            quantity: requiredQty,
            date: new Date().toISOString(),
            note: `[生产联动扣料] 关联成品: ${targetItem.name}`,
            performer: '系统联动'
          });
        }
      }
    }

    const finalInventory = updatedInventory.map(item => {
      if (item.id === itemId) {
        const newQty = type === TransactionType.INBOUND ? item.quantity + qty : item.quantity - qty;
        return { ...item, quantity: newQty, lastUpdated: new Date().toISOString() };
      }
      return item;
    });

    setInventory(finalInventory);
    setTransactions(newTransactions);
  };

  // --- Rendering Helpers ---

  const renderDashboard = () => (
    <div className="space-y-6 lg:space-y-8 animate-fadeIn">
      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
        <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-200 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-500 text-[11px] font-bold uppercase tracking-wider">库存估值</p>
              <p className="text-2xl lg:text-3xl font-black text-slate-900 mt-1">￥{stats.totalValue.toLocaleString()}</p>
            </div>
            <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center text-2xl">💰</div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-200 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-500 text-[11px] font-bold uppercase tracking-wider">在库 SKU</p>
              <p className="text-2xl lg:text-3xl font-black text-slate-900 mt-1">{stats.totalItems}</p>
            </div>
            <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center text-2xl">📦</div>
          </div>
        </div>
        <div className={`bg-white p-6 rounded-[2rem] shadow-sm border border-slate-200 transition-all ${stats.lowStockItems.length > 0 ? 'ring-2 ring-red-100 bg-red-50/10' : ''}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-500 text-[11px] font-bold uppercase tracking-wider">缺料预警</p>
              <p className={`text-2xl lg:text-3xl font-black mt-1 ${stats.lowStockItems.length > 0 ? 'text-red-500' : 'text-slate-900'}`}>{stats.lowStockItems.length}</p>
            </div>
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl ${stats.lowStockItems.length > 0 ? 'bg-red-50 text-red-500' : 'bg-green-50 text-green-500'}`}>
              {stats.lowStockItems.length > 0 ? '⚠️' : '✅'}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
        <div className="bg-white p-6 lg:p-8 rounded-[2rem] shadow-sm border border-slate-200">
          <h3 className="text-base font-bold mb-6 text-slate-800 flex items-center gap-2">
            <span className="w-1.5 h-6 bg-blue-500 rounded-full"></span>
            库存分类分布
          </h3>
          <div className="h-64 sm:h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={11} width={80} tickLine={false} axisLine={false} />
                <Tooltip 
                  cursor={{fill: '#f8fafc'}} 
                  contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '12px'}} 
                />
                <Bar dataKey="count" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 lg:p-8 rounded-[2rem] shadow-sm border border-slate-200 flex flex-col">
          <h3 className="text-base font-bold mb-6 text-slate-800 flex items-center gap-2">
            <span className="w-1.5 h-6 bg-red-500 rounded-full"></span>
            待补货清单 (低于安全库存)
          </h3>
          <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3 pr-2">
            {stats.lowStockItems.length > 0 ? stats.lowStockItems.map((item) => (
              <div key={item.id} className="flex items-center justify-between p-4 bg-red-50/30 border border-red-100 rounded-2xl">
                <div>
                  <p className="font-bold text-sm text-slate-800">{item.name}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{item.sku} | 库位: {item.location || '未知'}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-mono font-bold text-red-600">{item.quantity} / {item.minThreshold}</p>
                  <p className="text-[9px] text-red-400 uppercase font-bold tracking-tighter">当前 / 安全水位</p>
                </div>
              </div>
            )) : (
              <div className="h-full flex flex-col items-center justify-center text-center py-10 opacity-30">
                <div className="text-4xl mb-2">🎉</div>
                <p className="text-sm font-bold text-slate-400">目前没有任何物料缺货</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  const renderInventoryList = (typeFilter: ItemType) => {
    const items = inventory.filter(i => {
      const typeMatch = i.itemType === typeFilter;
      const equipMatch = typeFilter === 'FINISHED' ? (equipmentFilter === 'all' || i.equipmentName === equipmentFilter) : true;
      const searchMatch = i.name.toLowerCase().includes(searchQuery.toLowerCase()) || i.sku.toLowerCase().includes(searchQuery.toLowerCase());
      return typeMatch && equipMatch && searchMatch;
    });

    return (
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
          <div className="flex flex-wrap gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">🔍</span>
              <input 
                type="text" 
                placeholder="搜索型号、SKU..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-2xl py-2.5 pl-10 pr-4 text-sm focus:ring-4 focus:ring-blue-100 outline-none transition-all"
              />
            </div>
            {typeFilter === 'FINISHED' && (
              <select 
                value={equipmentFilter} 
                onChange={e => setEquipmentFilter(e.target.value)}
                className="bg-white border border-slate-200 rounded-2xl px-4 py-2.5 text-sm font-medium outline-none"
              >
                <option value="all">全设备</option>
                {EQUIPMENTS.map(eq => <option key={eq} value={eq}>{eq}</option>)}
              </select>
            )}
          </div>
          <div className="flex gap-3 w-full md:w-auto">
            {typeFilter === 'RAW' && canEditArchives && (
              <button onClick={handleAutoImportCommon} className="flex-1 md:flex-none bg-slate-100 text-slate-600 px-5 py-2.5 rounded-2xl font-bold text-sm border border-slate-200 hover:bg-slate-200 transition-all">⚡ 快速录入</button>
            )}
            {canEditArchives && (
              <button 
                onClick={() => { setItemTypeForNew(typeFilter); setEditingItem(null); setIsItemModalOpen(true); }}
                className="flex-1 md:flex-none bg-blue-600 text-white px-6 py-2.5 rounded-2xl font-bold text-sm shadow-xl shadow-blue-500/20 hover:bg-blue-700 transition-all"
              >+ 新增档案</button>
            )}
          </div>
        </div>

        <div className="hidden md:block bg-white rounded-[2rem] border border-slate-200 overflow-hidden shadow-sm">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="p-5 text-[11px] font-bold text-slate-500 uppercase tracking-widest">物料档案</th>
                {typeFilter === 'FINISHED' && <th className="p-5 text-[11px] font-bold text-slate-500 uppercase tracking-widest">关联设备</th>}
                <th className="p-5 text-[11px] font-bold text-slate-500 uppercase tracking-widest">分类/封装</th>
                <th className="p-5 text-[11px] font-bold text-slate-500 uppercase tracking-widest">当前库存</th>
                <th className="p-5 text-[11px] font-bold text-slate-500 uppercase tracking-widest text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map(item => (
                <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="p-5">
                    <p className="font-bold text-slate-900">{item.name}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{item.sku} • {item.manufacturer}</p>
                  </td>
                  {typeFilter === 'FINISHED' && (
                    <td className="p-5">
                      <span className="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full text-[10px] font-bold border border-indigo-100">{item.equipmentName || '未关联'}</span>
                    </td>
                  )}
                  <td className="p-5">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs font-medium text-slate-600">{item.category}</span>
                      <span className="text-[10px] text-slate-400">{item.package}</span>
                    </div>
                  </td>
                  <td className="p-5">
                    <div className="flex items-center gap-3">
                      <div className="font-mono font-bold text-slate-700">{item.quantity.toLocaleString()}</div>
                      {item.quantity <= item.minThreshold && <span className="text-[10px] text-red-500 font-bold px-1.5 py-0.5 bg-red-50 rounded">缺料</span>}
                    </div>
                  </td>
                  <td className="p-5 text-right">
                    <button onClick={() => { setEditingItem(item); setIsItemModalOpen(true); }} className="text-blue-600 hover:text-blue-800 font-bold text-xs px-3 py-1 rounded-lg hover:bg-blue-50 transition-all">
                      {canEditArchives ? '编辑' : '查看'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:hidden">
          {items.map(item => (
            <div key={item.id} className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden active:scale-[0.98] transition-all">
              {item.quantity <= item.minThreshold && <div className="absolute top-0 right-0 bg-red-500 text-white text-[9px] font-bold px-3 py-1 rounded-bl-xl uppercase">库存低</div>}
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h4 className="font-bold text-slate-900 truncate pr-8">{item.name}</h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">{item.sku}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 mb-5">
                <div>
                  <p className="text-[9px] font-bold text-slate-400 uppercase">分类</p>
                  <p className="text-xs font-medium text-slate-700 mt-0.5">{item.category}</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold text-slate-400 uppercase">当前库存</p>
                  <p className="text-sm font-mono font-bold text-slate-900 mt-0.5">{item.quantity}</p>
                </div>
              </div>
              <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
                <span className="text-[10px] font-medium text-slate-400 italic">#{item.location || '未定库位'}</span>
                <button 
                  onClick={() => { setEditingItem(item); setIsItemModalOpen(true); }}
                  className="bg-slate-900 text-white px-5 py-2 rounded-xl text-[11px] font-bold"
                >档案详情</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderTransactions = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-[2rem] border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="p-5 text-[10px] font-bold text-slate-500 uppercase">日期</th>
                <th className="p-5 text-[10px] font-bold text-slate-500 uppercase">项目</th>
                <th className="p-5 text-[10px] font-bold text-slate-500 uppercase">业务</th>
                <th className="p-5 text-[10px] font-bold text-slate-500 uppercase">变动</th>
                <th className="p-5 text-[10px] font-bold text-slate-500 uppercase">经办</th>
                <th className="p-5 text-[10px] font-bold text-slate-500 uppercase">备注</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.map(t => (
                <tr key={t.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="p-5 text-[11px] text-slate-400 font-medium">
                    {new Date(t.date).toLocaleString('zh-CN')}
                  </td>
                  <td className="p-5 font-bold text-xs text-slate-800">
                    {inventory.find(i => i.id === t.itemId)?.name || '未知'}
                  </td>
                  <td className="p-5">
                    <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                      t.type === TransactionType.INBOUND ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
                    }`}>{t.type === TransactionType.INBOUND ? '入库' : '出库'}</span>
                  </td>
                  <td className="p-5 font-mono font-bold text-xs">
                    <span className={t.type === TransactionType.INBOUND ? 'text-green-600' : 'text-orange-600'}>
                      {t.type === TransactionType.INBOUND ? '+' : '-'}{t.quantity}
                    </span>
                  </td>
                  <td className="p-5 text-[11px] text-slate-500">{t.performer}</td>
                  <td className="p-5 text-[11px] text-slate-400 truncate max-w-[120px]">{t.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderProcurement = () => (
    <div className="max-w-2xl mx-auto bg-white p-8 lg:p-10 rounded-[2.5rem] shadow-sm border border-slate-200 animate-slideUp">
      <div className="text-center mb-10">
        <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-[2rem] flex items-center justify-center text-4xl mx-auto mb-6 shadow-lg shadow-blue-500/10">📥</div>
        <h3 className="text-2xl font-black text-slate-900 tracking-tight">入库作业申请</h3>
        <p className="text-slate-400 text-sm mt-2 font-medium">录入入库数量后，库存将自动更新</p>
      </div>
      <form onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const itemId = formData.get('itemId') as string;
        const qty = Number(formData.get('quantity'));
        const note = formData.get('note') as string;
        if (!itemId || !qty) return alert('请完整填写表单');
        handleAddTransaction(itemId, TransactionType.INBOUND, qty, note);
        alert('入库申请已提交');
        setActiveTab('transactions');
      }} className="space-y-6">
        <div>
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 px-1">选择物料</label>
          <select name="itemId" className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 font-bold text-sm outline-none">
            <option value="">请选择待入库项目...</option>
            {inventory.map(i => <option key={i.id} value={i.id}>{i.name} ({i.sku})</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 px-1">入库数量</label>
              <input name="quantity" type="number" required className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 font-bold text-sm outline-none" />
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 px-1">经办人</label>
              <input disabled className="w-full bg-slate-100 border border-slate-200 rounded-2xl p-4 font-bold text-sm text-slate-400" value={currentUser?.displayName || '系统'} />
            </div>
        </div>
        <div>
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 px-1">备注说明</label>
          <input name="note" className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 font-bold text-sm outline-none" />
        </div>
        <button type="submit" className="w-full bg-blue-600 text-white py-5 rounded-[1.5rem] font-bold text-lg shadow-xl shadow-blue-500/30 hover:bg-blue-700 transition-all">提交作业申请</button>
      </form>
    </div>
  );

  const renderOutbound = () => (
    <div className="max-w-2xl mx-auto bg-white p-8 lg:p-10 rounded-[2.5rem] shadow-sm border border-slate-200 animate-slideUp">
      <div className="text-center mb-10">
        <div className="w-20 h-20 bg-orange-50 text-orange-600 rounded-[2rem] flex items-center justify-center text-4xl mx-auto mb-6 shadow-lg shadow-orange-500/10">📤</div>
        <h3 className="text-2xl font-black text-slate-900 tracking-tight">出库作业申请</h3>
        <p className="text-slate-400 text-sm mt-2 font-medium">出库将直接核减对应档案库存</p>
      </div>
      <form onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const itemId = formData.get('itemId') as string;
        const qty = Number(formData.get('quantity'));
        const note = formData.get('note') as string;
        const item = inventory.find(i => i.id === itemId);
        if (!item || item.quantity < qty) return alert('库存不足');
        handleAddTransaction(itemId, TransactionType.OUTBOUND, qty, note);
        alert('出库申请已提交');
        setActiveTab('transactions');
      }} className="space-y-6">
        <div>
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 px-1">出库项目</label>
          <select name="itemId" className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 font-bold text-sm outline-none">
            <option value="">请选择待出库项目...</option>
            {inventory.map(i => <option key={i.id} value={i.id}>{i.name} (可用: {i.quantity})</option>)}
          </select>
        </div>
        <div>
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 px-1">数量</label>
          <input name="quantity" type="number" required className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 font-bold text-sm outline-none" />
        </div>
        <div>
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 px-1">备注说明</label>
          <input name="note" className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 font-bold text-sm outline-none" />
        </div>
        <button type="submit" className="w-full bg-orange-600 text-white py-5 rounded-[1.5rem] font-bold text-lg shadow-xl shadow-orange-500/30 hover:bg-orange-700 transition-all">确认出库</button>
      </form>
    </div>
  );

  const renderUsers = () => (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between">
        <h3 className="text-base lg:text-lg font-bold text-slate-800 flex items-center gap-2">
          <span className="w-1.5 h-6 bg-blue-500 rounded-full"></span>
          系统账户管理
        </h3>
        <button className="bg-blue-600 text-white px-5 py-2 rounded-xl text-xs font-bold shadow-lg" onClick={() => alert('此演示版暂不支持在此界面直接新增用户')}>+ 创建新用户</button>
      </div>
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="p-5 text-[11px] font-bold text-slate-500 uppercase">显示名称</th>
                <th className="p-5 text-[11px] font-bold text-slate-500 uppercase">用户名</th>
                <th className="p-5 text-[11px] font-bold text-slate-500 uppercase">权限角色</th>
                <th className="p-5 text-[11px] font-bold text-slate-500 uppercase text-right">状态</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map(u => (
                <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-5 flex items-center gap-3">
                    <div className="w-9 h-9 bg-slate-100 rounded-full flex items-center justify-center font-black text-slate-500 text-xs">
                      {u.displayName.charAt(0)}
                    </div>
                    <p className="font-bold text-sm text-slate-700">{u.displayName}</p>
                  </td>
                  <td className="p-5 text-slate-500 text-xs">@{u.username}</td>
                  <td className="p-5">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                      u.role === UserRole.ADMIN ? 'bg-red-50 text-red-600' : u.role === UserRole.MANAGER ? 'bg-blue-50 text-blue-600' : 'bg-slate-100 text-slate-600'
                    }`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="p-5 text-right">
                    <span className="text-[10px] font-bold text-green-500 flex items-center justify-end gap-1">
                      <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
                      活跃
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-white w-full max-w-md p-8 lg:p-12 rounded-[3rem] shadow-2xl">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-blue-600 rounded-3xl flex items-center justify-center text-3xl mx-auto mb-6 shadow-xl shadow-blue-500/20 text-white font-black">HY</div>
            <h2 className="text-2xl font-black text-slate-900">宏一进销存系统</h2>
            <p className="text-slate-400 text-sm mt-2 font-medium">电子元器件智能管理平台</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 px-2">用户名</label>
              <input 
                value={loginForm.username} 
                onChange={e => setLoginForm({ username: e.target.value })} 
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold focus:ring-4 focus:ring-blue-50 outline-none transition-all" 
                placeholder="admin / manager / operator" 
              />
            </div>
            <button type="submit" className="w-full bg-slate-900 text-white py-4 rounded-2xl font-bold text-sm shadow-xl hover:bg-slate-800 transition-all">立即登录</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <Layout activeTab={activeTab} setActiveTab={setActiveTab} user={currentUser} onLogout={handleLogout}>
      {activeTab === 'dashboard' && renderDashboard()}
      {activeTab === 'inventory' && renderInventoryList('RAW')}
      {activeTab === 'finished-goods' && renderInventoryList('FINISHED')}
      {activeTab === 'transactions' && renderTransactions()}
      {activeTab === 'procurement' && renderProcurement()}
      {activeTab === 'sales' && renderOutbound()}
      {activeTab === 'users' && isAdmin && renderUsers()}

      {isItemModalOpen && (
        <ItemModalOverlay 
          item={editingItem} 
          inventory={inventory} 
          isFinished={editingItem?.itemType === 'FINISHED' || itemTypeForNew === 'FINISHED'}
          onClose={() => setIsItemModalOpen(false)}
          onSave={handleSaveItem}
          canEdit={canEditArchives}
        />
      )}
      
      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fadeIn { animation: fadeIn 0.4s ease-out; }
        .animate-slideUp { animation: slideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1); }
        .custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
      `}</style>
    </Layout>
  );
};

// --- Sub-Components ---

const ItemModalOverlay = ({ item, inventory, isFinished, onClose, onSave, canEdit }: any) => {
  const [formData, setFormData] = useState<any>(item || {
    name: '', sku: '', category: CATEGORIES[0], quantity: 0, minThreshold: 10,
    package: '', manufacturer: '', unitPrice: 0, location: '',
    itemType: isFinished ? 'FINISHED' : 'RAW',
    equipmentName: EQUIPMENTS[0], bom: []
  });

  const handleBOMChange = (newBOM: any) => setFormData({ ...formData, bom: newBOM });

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[100] p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-3xl rounded-[2.5rem] p-6 sm:p-10 my-auto shadow-2xl animate-slideUp relative">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h3 className="text-xl lg:text-2xl font-black text-slate-900">{item ? (canEdit ? '更新档案' : '档案详情') : '新建档案'}</h3>
            <p className="text-slate-400 text-xs mt-1 font-medium tracking-wide uppercase">{formData.itemType === 'FINISHED' ? '成品主板' : '原材料元件'}</p>
          </div>
          <button onClick={onClose} className="p-3 hover:bg-slate-100 rounded-full transition-colors">✕</button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto pr-2 custom-scrollbar space-y-6">
          <div className={`grid grid-cols-1 sm:grid-cols-2 gap-6 ${!canEdit ? 'pointer-events-none opacity-80' : ''}`}>
            <div className="sm:col-span-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 px-1">名称 / 型号</label>
              <input 
                value={formData.name} 
                onChange={e => setFormData({ ...formData, name: e.target.value })} 
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold focus:ring-4 focus:ring-blue-50/50 outline-none"
                placeholder="例如: ESP32-WROOM-32E"
              />
            </div>

            {formData.itemType === 'FINISHED' && (
              <div className="sm:col-span-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 px-1">所属设备</label>
                <select 
                  value={formData.equipmentName} 
                  onChange={e => setFormData({ ...formData, equipmentName: e.target.value })} 
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold"
                >
                  {EQUIPMENTS.map(eq => <option key={eq} value={eq}>{eq}</option>)}
                </select>
              </div>
            )}

            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 px-1">SKU 编码</label>
              <input value={formData.sku} onChange={e => setFormData({ ...formData, sku: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold" />
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 px-1">物料分类</label>
              <select value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold">
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 px-1">库位</label>
              <input value={formData.location} onChange={e => setFormData({ ...formData, location: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold" placeholder="例如: B-102" />
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 px-1">库存安全预警值</label>
              <input type="number" value={formData.minThreshold} onChange={e => setFormData({ ...formData, minThreshold: Number(e.target.value) })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold" />
            </div>

            {formData.itemType === 'FINISHED' && (
              <div className="sm:col-span-2 bg-indigo-50/30 p-6 rounded-[2rem] border border-indigo-100/50">
                 <h4 className="text-xs font-black text-indigo-700 uppercase tracking-widest mb-4 flex items-center gap-2">
                   <span className="p-1 bg-indigo-100 rounded">📋</span> BOM 结构明细
                 </h4>
                 <div className="space-y-3">
                   {(formData.bom || []).map((b: any, idx: number) => (
                     <div key={idx} className="flex gap-2 animate-fadeIn">
                       <select 
                         value={b.itemId} 
                         onChange={e => {
                           const newBOM = [...formData.bom];
                           newBOM[idx].itemId = e.target.value;
                           handleBOMChange(newBOM);
                         }}
                         className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold"
                       >
                         <option value="">选择原料</option>
                         {inventory.filter((i: any) => i.itemType === 'RAW').map((raw: any) => <option key={raw.id} value={raw.id}>{raw.name}</option>)}
                       </select>
                       <input 
                         type="number" 
                         value={b.quantity} 
                         onChange={e => {
                           const newBOM = [...formData.bom];
                           newBOM[idx].quantity = Number(e.target.value);
                           handleBOMChange(newBOM);
                         }}
                         className="w-20 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-center"
                       />
                       <button onClick={() => handleBOMChange(formData.bom.filter((_: any, i: number) => i !== idx))} className="text-red-400 p-2">✕</button>
                     </div>
                   ))}
                   <button 
                     onClick={() => handleBOMChange([...(formData.bom || []), { itemId: '', quantity: 1 }])} 
                     className="w-full py-3 mt-2 border-2 border-dashed border-indigo-200 rounded-2xl text-indigo-600 font-bold text-xs hover:bg-indigo-50 transition-all"
                   >+ 添加 BOM 项</button>
                 </div>
              </div>
            )}
          </div>
        </div>

        <div className="mt-10 flex gap-4">
          <button onClick={onClose} className="flex-1 bg-slate-100 py-4 rounded-2xl font-bold text-slate-500 hover:bg-slate-200 transition-all">取消</button>
          {canEdit && (
            <button 
              onClick={() => onSave(formData)} 
              className="flex-1 bg-slate-900 py-4 rounded-2xl font-bold text-white hover:bg-slate-800 shadow-2xl transition-all"
            >确认提交</button>
          )}
        </div>
      </div>
    </div>
  );
};

export default App;
