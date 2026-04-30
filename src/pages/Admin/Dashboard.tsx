import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Building2, 
  ShoppingBag, 
  TrendingUp, 
  Clock, 
  ArrowUpRight, 
  ArrowDownRight,
  ShieldCheck,
  AlertCircle,
  Truck,
  DollarSign,
  Package,
  Calendar
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { supabase } from '../../lib/supabase';
import { motion } from 'framer-motion';
import { formatPrice } from '../../lib/utils';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';

export default function AdminDashboard() {
  const { companies } = useApp();
  const [stats, setStats] = useState({
    totalUsers: 0,
    newUsersToday: 0,
    totalOrders: 0,
    activeShipments: 0,
    revenue: 0,
    pendingVerifications: 0
  });
  const [loading, setLoading] = useState(true);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);

  useEffect(() => {
    async function fetchAdminStats() {
      try {
        const [
          { count: usersCount },
          { count: newUsersCount },
          { data: allOrders },
          { count: shipmentsCount },
          { data: pendingComps }
        ] = await Promise.all([
          supabase.from('profiles').select('*', { count: 'exact', head: true }),
          supabase.from('profiles').select('*', { count: 'exact', head: true }).gt('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()),
          supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(5),
          supabase.from('shipments').select('*', { count: 'exact', head: true }).not('status', 'eq', 'completed'),
          supabase.from('companies').select('id').is('verified', false)
        ]);

        // Revenue requires a separate call for all orders or a sum
        const { data: revenueData } = await supabase.from('orders').select('price');
        const totalRevenue = revenueData?.reduce((acc, curr) => acc + (curr.price || 0), 0) || 0;

        setStats({
          totalUsers: usersCount || 0,
          newUsersToday: newUsersCount || 0,
          totalOrders: revenueData?.length || 0,
          activeShipments: shipmentsCount || 0,
          revenue: totalRevenue,
          pendingVerifications: pendingComps?.length || 0
        });

        setRecentOrders(allOrders || []);
      } catch (error) {
        console.error('Error fetching admin stats:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchAdminStats();
  }, []);

  const chartData = [
    { name: 'Lun', value: 400 },
    { name: 'Mar', value: 300 },
    { name: 'Mer', value: 600 },
    { name: 'Jeu', value: 800 },
    { name: 'Ven', value: 500 },
    { name: 'Sam', value: 900 },
    { name: 'Dim', value: 1100 },
  ];

  if (loading) {
    return (
      <div className="animate-pulse space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => <div key={i} className="h-32 bg-white rounded-[28px]" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 h-[400px] bg-white rounded-[32px]" />
          <div className="h-[400px] bg-white rounded-[32px]" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 font-sans tracking-tight">Tableau de Bord</h2>
          <p className="text-slate-500 font-medium tracking-tight">Statistiques globales et activités en temps réel.</p>
        </div>
        <div className="flex items-center gap-3 px-4 py-2 bg-white rounded-2xl border border-slate-200">
          <Calendar size={18} className="text-slate-400" />
          <span className="text-sm font-bold text-slate-600">{new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <DashboardCard 
          label="Chiffre d'Affaire" 
          value={formatPrice(stats.revenue)} 
          icon={DollarSign} 
          color="emerald" 
          trend="+15.4%" 
          positive={true} 
        />
        <DashboardCard 
          label="Utilisateurs" 
          value={stats.totalUsers} 
          icon={Users} 
          color="blue" 
          trend={`+${stats.newUsersToday} aujourd'hui`} 
          positive={true} 
        />
        <DashboardCard 
          label="Commandes" 
          value={stats.totalOrders} 
          icon={ShoppingBag} 
          color="red" 
          trend="+8%" 
          positive={true} 
        />
        <DashboardCard 
          label="Transitaires" 
          value={companies.length} 
          icon={Building2} 
          color="slate" 
          trend={stats.pendingVerifications > 0 ? `${stats.pendingVerifications} en attente` : 'Tout vérifié'} 
          positive={stats.pendingVerifications === 0} 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Performance Chart */}
        <div className="lg:col-span-2 bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-lg font-bold text-slate-900">Performance Hebdomadaire</h3>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-[10px] font-bold uppercase tracking-wider">
                <TrendingUp size={12} />
                +24%
              </div>
            </div>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fill: '#94a3b8', fontSize: 12, fontWeight: 500}} 
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fill: '#94a3b8', fontSize: 12, fontWeight: 500}}
                />
                <Tooltip 
                  contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                  cursor={{stroke: '#ef4444', strokeWidth: 2}}
                />
                <Area 
                  type="monotone" 
                  dataKey="value" 
                  stroke="#ef4444" 
                  strokeWidth={4} 
                  fillOpacity={1} 
                  fill="url(#colorValue)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Action Panel */}
        <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm flex flex-col">
          <h3 className="text-lg font-bold text-slate-900 mb-6 font-sans">Dernières Commandes</h3>
          <div className="space-y-5 flex-1">
            {recentOrders.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center opacity-40">
                <Package size={48} className="mb-4" />
                <p className="text-sm font-medium">Aucune donnée</p>
              </div>
            ) : recentOrders.map((order) => (
              <div key={order.id} className="flex items-center gap-4 group cursor-pointer hover:bg-slate-50 rounded-2xl p-2 -m-2 transition-all">
                <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400 group-hover:bg-red-50 group-hover:border-red-200 group-hover:text-red-500 transition-all shrink-0">
                  <Package size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between mb-0.5">
                    <p className="text-sm font-bold text-slate-900 truncate">#{order.id.substring(0,8).toUpperCase()}</p>
                    <span className="text-[10px] font-bold text-slate-400">{formatPrice(order.price || 0)}</span>
                  </div>
                  <p className="text-xs text-slate-500 truncate">{order.client_name}</p>
                </div>
              </div>
            ))}
          </div>
          <button className="w-full mt-6 py-4 bg-slate-900 text-white font-bold rounded-2xl hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/10">
            Explorer tout le journal
          </button>
        </div>
      </div>
    </div>
  );
}

function DashboardCard({ label, value, icon: Icon, color, trend, positive }: any) {
  const colorMap: any = {
    emerald: 'bg-emerald-500/10 text-emerald-600',
    blue: 'bg-blue-500/10 text-blue-600',
    red: 'bg-red-500/10 text-red-600',
    slate: 'bg-slate-500/10 text-slate-600',
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white p-6 rounded-[28px] border border-slate-200 shadow-sm hover:shadow-md transition-all group"
    >
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-2xl ${colorMap[color] || 'bg-slate-100'}`}>
          <Icon size={24} />
        </div>
        <div className={`flex items-center gap-1 text-[11px] font-bold ${positive ? 'text-emerald-600' : 'text-orange-600'}`}>
          {positive ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
          {trend}
        </div>
      </div>
      <h3 className="text-slate-400 text-[11px] font-bold uppercase tracking-widest">{label}</h3>
      <p className="text-2xl font-black text-slate-900 mt-1">{typeof value === 'number' ? value.toLocaleString() : value}</p>
    </motion.div>
  );
}
