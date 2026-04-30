import React from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Building2, 
  ShoppingBag, 
  MessageSquare, 
  Settings, 
  ShieldAlert,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Menu,
  Bell
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '../../lib/utils';
import { useApp } from '../../context/AppContext';
import Logo from '../Logo';

export default function AdminSidebar() {
  const location = useLocation();
  const { user, logout, sidebarCollapsed, setSidebarCollapsed } = useApp();

  const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/admin' },
    { icon: Users, label: 'Utilisateurs', path: '/admin/users' },
    { icon: Building2, label: 'Transitaires', path: '/admin/companies' },
    { icon: ShoppingBag, label: 'Commandes', path: '/admin/orders' },
    { icon: MessageSquare, label: 'Messages', path: '/admin/messages' },
    { icon: ShieldAlert, label: 'Tickets Support', path: '/admin/support' },
    { icon: Settings, label: 'Configuration', path: '/admin/settings' },
  ];

  const isActive = (path: string) => {
    if (path === '/admin' && location.pathname === '/admin/dashboard') return true;
    return location.pathname === path;
  };

  return (
    <aside 
      className={cn(
        "fixed left-0 top-0 h-screen bg-[#0f172a] text-white transition-all duration-300 ease-in-out z-50 flex flex-col",
        sidebarCollapsed ? "w-20" : "w-72"
      )}
    >
      {/* Header */}
      <div className="p-6 flex items-center justify-between">
        {!sidebarCollapsed && <Logo className="scale-90 origin-left invert-0 brightness-200" />}
        <button 
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="p-2 hover:bg-white/10 rounded-xl transition-colors"
        >
          {sidebarCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
        </button>
      </div>

      {/* Admin Badge */}
      {!sidebarCollapsed && (
        <div className="px-6 mb-6">
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-red-500 flex items-center justify-center">
              <ShieldAlert size={16} className="text-white" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-red-500 uppercase tracking-wider">Super Admin</p>
              <p className="text-[13px] text-white/70 font-medium truncate w-32">{user?.name}</p>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 px-4 space-y-1 overflow-y-auto custom-scrollbar">
        {menuItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={cn(
              "flex items-center gap-4 rounded-xl text-[14px] font-medium transition-all group overflow-hidden whitespace-nowrap",
              sidebarCollapsed ? "p-3 justify-center" : "p-3.5",
              isActive(item.path)
                ? 'bg-red-600 text-white shadow-lg shadow-red-600/20'
                : 'text-slate-400 hover:bg-white/5 hover:text-white'
            )}
          >
            <item.icon size={sidebarCollapsed ? 24 : 20} className={cn(
              "shrink-0 transition-transform duration-300",
              !isActive(item.path) && "group-hover:scale-110"
            )} />
            {!sidebarCollapsed && <span>{item.label}</span>}
          </Link>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-4 mt-auto">
        <button 
          onClick={logout}
          className={cn(
            "flex items-center gap-4 p-3.5 rounded-xl text-slate-400 hover:bg-red-500/10 hover:text-red-500 transition-all w-full",
            sidebarCollapsed ? "justify-center" : ""
          )}
        >
          <LogOut size={20} />
          {!sidebarCollapsed && <span className="text-[14px] font-medium">Déconnexion</span>}
        </button>
      </div>
    </aside>
  );
}
