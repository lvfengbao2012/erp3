
import React, { useState } from 'react';
import { User, UserRole } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  user: User;
  onLogout: () => void;
}

const Layout: React.FC<LayoutProps> = ({ children, activeTab, setActiveTab, user, onLogout }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const allNavItems = [
    { id: 'dashboard', label: '仪表盘', icon: '📊', roles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.OPERATOR] },
    { id: 'inventory', label: '物料管理', icon: '📦', roles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.OPERATOR] },
    { id: 'finished-goods', label: '成品管理', icon: '🛠️', roles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.OPERATOR] },
    { id: 'transactions', label: '明细查询', icon: '📜', roles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.OPERATOR] },
    { id: 'procurement', label: '入库作业', icon: '📥', roles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.OPERATOR] },
    { id: 'sales', label: '出库作业', icon: '📤', roles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.OPERATOR] },
    { id: 'users', label: '用户管理', icon: '👥', roles: [UserRole.ADMIN] },
  ];

  const filteredNavItems = allNavItems.filter(item => item.roles.includes(user.role));

  const tabTitleMap: Record<string, string> = {
    'dashboard': '控制台概览',
    'inventory': '原材料库管理',
    'finished-goods': '成品及 BOM 管理',
    'transactions': '进销存明细记录',
    'procurement': '入库作业',
    'sales': '出库作业',
    'users': '系统用户权限管理',
  };

  const handleTabClick = (id: string) => {
    setActiveTab(id);
    setIsSidebarOpen(false);
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden relative font-sans">
      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/60 z-[60] lg:hidden backdrop-blur-sm transition-opacity duration-300"
          onClick={() => setIsSidebarOpen(false)}
        ></div>
      )}

      {/* Sidebar */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 w-64 bg-slate-900 text-white flex flex-col z-[70] transition-transform duration-300 ease-in-out transform shadow-2xl lg:shadow-none
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <div className="p-6 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center font-bold text-white shadow-lg shadow-blue-500/20">HY</div>
            <h1 className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">宏一管理</h1>
          </div>
          <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-800 transition-colors">
            ✕
          </button>
        </div>
        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto custom-scrollbar">
          {filteredNavItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleTabClick(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                activeTab === item.id 
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40 translate-x-1' 
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white hover:translate-x-1'
              }`}
            >
              <span className="text-xl shrink-0">{item.icon}</span>
              <span className="font-semibold text-sm">{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-slate-800 shrink-0">
          <div className="bg-slate-800/40 p-4 rounded-2xl border border-slate-700/50">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 text-white rounded-xl flex items-center justify-center font-bold shadow-md shrink-0">
                {user.displayName.charAt(0)}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">{user.displayName}</p>
                <p className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded inline-block mt-1 ${
                  user.role === UserRole.ADMIN ? 'bg-red-500/20 text-red-400' : user.role === UserRole.MANAGER ? 'bg-blue-500/20 text-blue-400' : 'bg-slate-700 text-slate-400'
                }`}>
                  {user.role}
                </p>
              </div>
            </div>
            <button 
              onClick={onLogout}
              className="w-full py-2.5 bg-slate-800 hover:bg-red-600/10 hover:text-red-400 text-slate-400 rounded-xl text-xs font-bold transition-all border border-slate-700 hover:border-red-500/30"
            >
              退出系统
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden w-full relative">
        <header className="h-14 lg:h-16 bg-white/80 backdrop-blur-md border-b border-slate-200 flex items-center justify-between px-4 lg:px-8 shrink-0 z-10 sticky top-0">
          <div className="flex items-center gap-3 lg:gap-4 overflow-hidden">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16m-7 6h7"></path></svg>
            </button>
            <h2 className="text-sm lg:text-base font-bold text-slate-800 truncate">
              {tabTitleMap[activeTab] || activeTab}
            </h2>
          </div>
          <div className="flex items-center gap-1.5 lg:gap-4">
            <div className="relative group">
               <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white animate-pulse"></span>
               <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-lg transition-colors">
                 <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"></path></svg>
               </button>
            </div>
            <div className="h-6 w-px bg-slate-200 mx-1 lg:mx-2"></div>
            <div className="text-right flex flex-col items-end min-w-0">
              <p className="text-[11px] lg:text-xs font-bold text-slate-900 truncate max-w-[60px] lg:max-w-none">{user.displayName}</p>
              <p className="text-[9px] lg:text-[10px] text-slate-400 hidden xs:block">{new Date().toLocaleDateString('zh-CN')}</p>
            </div>
          </div>
        </header>
        <section className="flex-1 overflow-y-auto p-4 lg:p-8 space-y-6 scroll-smooth bg-slate-50/50">
          <div className="max-w-[1600px] mx-auto w-full">
            {children}
          </div>
        </section>
      </main>
    </div>
  );
};

export default Layout;
