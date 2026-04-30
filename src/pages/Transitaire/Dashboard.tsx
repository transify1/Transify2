import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { 
  LayoutDashboard, Package, Users, Settings, 
  BarChart3, QrCode, Plus, Search, 
  Bell, LogOut, Ship, Plane, Zap,
  TrendingUp, DollarSign, Clock, AlertCircle, CheckCircle2,
  Truck, ArrowRight, ShieldCheck, Activity
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  AreaChart, Area, PieChart, Pie, Cell 
} from 'recharts';
import { formatPrice, formatDate, cn } from '../../lib/utils';
import { getNotificationPermission, requestNotificationPermission } from '../../lib/notifications';
import TransitaireSidebar from '../../components/Transitaire/Sidebar';

const StatCard = ({ title, value, icon, trend, color, subtitle }: any) => (
  <div className="apple-card flex flex-col justify-between h-full group !p-6 !rounded-[24px]">
    <div className="flex justify-between items-start mb-4">
      <div className={cn("w-10 h-10 rounded-[12px] flex items-center justify-center transition-transform group-hover:scale-110", color)}>
        {React.cloneElement(icon, { size: 20 })}
      </div>
      {trend && (
        <div className={cn("flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium", trend > 0 ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600')}>
          <TrendingUp size={10} className={trend < 0 ? 'rotate-180' : ''} />
          {Math.abs(trend)}%
        </div>
      )}
    </div>
    <div>
      <p className="text-[13px] font-medium text-slate-400 mb-1">{title}</p>
      <h3 className="text-[26px] font-bold tracking-tight mb-0.5">{value}</h3>
      {subtitle && <p className="text-[14px] text-slate-400 font-normal">{subtitle}</p>}
    </div>
  </div>
);

export default function TransitaireDashboard() {
  const { orders, user, companies, notifications, markNotificationAsRead, markAllNotificationsAsRead, sidebarCollapsed, reviews } = useApp();
  const navigate = useNavigate();
  const [showChecklist, setShowChecklist] = React.useState(false);
  const [showNotifications, setShowNotifications] = React.useState(false);
  const [permissionStatus, setPermissionStatus] = React.useState(getNotificationPermission());

  const handleRequestPermission = async () => {
    const granted = await requestNotificationPermission();
    setPermissionStatus(granted ? 'granted' : 'denied');
  };

  const company = React.useMemo(() => companies.find(c => c.id === user?.companyId), [companies, user?.companyId]);
  const companyOrders = React.useMemo(() => orders.filter(o => o.companyId === user?.companyId), [orders, user?.companyId]);
  const companyReviews = React.useMemo(() => reviews.filter(r => r.companyId === user?.companyId), [reviews, user?.companyId]);

  const activeOrdersCount = React.useMemo(() => companyOrders.filter(o => o.status !== 'delivered' && o.status !== 'cancelled').length, [companyOrders]);
  const totalRevenue = React.useMemo(() => companyOrders.reduce((sum, o) => sum + (o.price || 0), 0), [companyOrders]);
  
  const averageRating = React.useMemo(() => companyReviews.length > 0 
    ? (companyReviews.reduce((sum, r) => sum + r.rating, 0) / companyReviews.length).toFixed(1)
    : company?.rating || "0.0", [companyReviews, company?.rating]);

  const unreadCount = React.useMemo(() => notifications.filter(n => !n.read).length, [notifications]);
  
  // Real Chart Data Preparation
  const monthlyRevenueData = React.useMemo(() => {
    const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sept', 'Oct', 'Nov', 'Déc'];
    const result = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      result.push({ 
        name: months[d.getMonth()],
        index: d.getMonth(),
        year: d.getFullYear()
      });
    }

    return result.map(month => {
      const revenue = companyOrders
        .filter(o => {
          const orderDate = new Date(o.createdAt);
          return orderDate.getMonth() === month.index && orderDate.getFullYear() === month.year;
        })
        .reduce((sum, o) => sum + (o.price || 0), 0);
      return { name: month.name, revenue };
    });
  }, [companyOrders]);

  const freightDistribution = React.useMemo(() => {
    const data = [
      { name: 'Aérien', value: companyOrders.filter(o => o.serviceType === 'aérien').length, color: '#0071E3' },
      { name: 'Maritime', value: companyOrders.filter(o => o.serviceType === 'maritime').length, color: '#818CF8' },
      { name: 'Express', value: companyOrders.filter(o => o.serviceType === 'express').length, color: '#FB923C' }
    ].filter(item => item.value > 0);

    if (data.length === 0) {
      data.push({ name: 'Aucun colis', value: 1, color: '#F1F5F9' });
    }
    return data;
  }, [companyOrders]);

  const activePackagesTrend = React.useMemo(() => {
    const daysArr = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
    const result = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      result.push({ 
        day: daysArr[d.getDay()],
        date: d.getDate(),
        month: d.getMonth(),
        year: d.getFullYear()
      });
    }

    return result.map(day => {
      const count = companyOrders.filter(o => {
        const orderDate = new Date(o.createdAt);
        return orderDate.getDate() === day.date && 
               orderDate.getMonth() === day.month && 
               orderDate.getFullYear() === day.year;
      }).length;
      return { day: day.day, count };
    });
  }, [companyOrders]);

  const topCustomers = React.useMemo(() => {
    return Object.values(companyOrders.reduce((acc: any, order) => {
      const { clientId, clientName, price } = order;
      if (!acc[clientId]) {
        acc[clientId] = { name: clientName || 'Client Inconnu', revenue: 0, orders: 0 };
      }
      acc[clientId].revenue += price || 0;
      acc[clientId].orders += 1;
      return acc;
    }, {}))
      .sort((a: any, b: any) => b.revenue - a.revenue)
      .slice(0, 3) as any[];
  }, [companyOrders]);

  const checklistItems = React.useMemo(() => [
    { id: 'name', label: 'Nom de l\'entreprise', completed: !!company?.name, path: '/transitaire/shop?tab=identity' },
    { id: 'logo', label: 'Logo professionnel', completed: !!company?.logo && !company.logo.includes('ui-avatars'), path: '/transitaire/shop?tab=identity' },
    { id: 'banner', label: 'Bannière de boutique', completed: !!company?.banner, path: '/transitaire/shop?tab=identity' },
    { id: 'slogan', label: 'Slogan / Accroche', completed: !!company?.slogan, path: '/transitaire/shop?tab=identity' },
    { id: 'description', label: 'Description détaillée', completed: !!(company?.description && company.description.length > 20), path: '/transitaire/shop?tab=presentation' },
    { id: 'address', label: "Adresses (Chine & Afrique)", completed: !!(company?.addressChina && company?.addressAfrica), path: '/transitaire/shop?tab=contact' },
    { id: 'services', label: "Services d'expédition", completed: !!(company?.services && company.services.filter(s => s.active !== false).length > 0), path: '/transitaire/shop?tab=services' },
    { id: 'contact', label: 'Contact (Email, Phone, WhatsApp)', completed: !!(company?.contact?.phone && company?.contact?.email), path: '/transitaire/shop?tab=contact' },
    { id: 'gallery', label: 'Galerie photos (min. 3)', completed: !!(company?.gallery && company.gallery.length >= 3), path: '/transitaire/shop?tab=presentation' },
    { id: 'locations', label: 'Implantations (Chine/Afrique)', completed: !!(company?.locations?.africa || company?.locations?.china), path: '/transitaire/shop?tab=contact' },
  ], [company]);

  const completedCount = React.useMemo(() => checklistItems.filter(item => item.completed).length, [checklistItems]);
  const progress = React.useMemo(() => Math.round((completedCount / checklistItems.length) * 100), [completedCount, checklistItems.length]);
  const satisfaction = React.useMemo(() => Math.round((Number(averageRating) / 5) * 100) || 95, [averageRating]);
  const stats = React.useMemo(() => ({ satisfaction }), [satisfaction]);

  return (
    <div className="min-h-screen bg-white fluid-bg">
      <TransitaireSidebar />
      <main className={cn(
        "p-4 lg:p-8 max-w-7xl mx-auto transition-all duration-300",
        sidebarCollapsed ? "lg:ml-24" : "lg:ml-72"
      )}>
        {/* Checklist Modal */}
        <AnimatePresence>
          {showChecklist && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowChecklist(false)}
                className="absolute inset-0 bg-black/60 backdrop-blur-md"
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="bg-white w-full max-w-md rounded-[40px] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.3)] relative z-10 overflow-hidden"
              >
                <div className="p-10">
                  <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-slate-50 relative mb-4">
                      <svg className="w-20 h-20 -rotate-90">
                        <circle cx="40" cy="40" r="36" fill="none" stroke="#F1F5F9" strokeWidth="6" />
                        <motion.circle
                          cx="40" cy="40" r="36" fill="none" stroke="#0071E3" strokeWidth="6"
                          strokeDasharray={226.19}
                          initial={{ strokeDashoffset: 226.19 }}
                          animate={{ strokeDashoffset: 226.19 - (226.19 * progress) / 100 }}
                          transition={{ duration: 1.5, ease: "easeOut" }}
                          strokeLinecap="round"
                        />
                      </svg>
                      <span className="absolute text-[20px] font-black tracking-tighter text-slate-900">{progress}%</span>
                    </div>
                    <h2 className="text-[22px] font-bold text-slate-900 tracking-tight mb-1">Configuration Boutique</h2>
                    <p className="text-[14px] text-slate-500 font-medium whitespace-nowrap">Complétez ces étapes pour être visible en ligne.</p>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5">
                    {checklistItems.map((item) => (
                      <button 
                        key={item.id} 
                        onClick={() => {
                          setShowChecklist(false);
                          navigate(item.path);
                        }}
                        disabled={item.completed}
                        className={cn(
                          "w-full flex items-center justify-between p-4 rounded-[20px] transition-all duration-200 border",
                          item.completed 
                            ? "bg-slate-50 border-transparent opacity-50 grayscale cursor-default" 
                            : "bg-white border-slate-100 hover:border-apple-blue hover:bg-blue-50/10 active:scale-[0.98] group"
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <div className={cn(
                            "w-6 h-6 rounded-full flex items-center justify-center transition-all",
                            item.completed ? "bg-green-500 text-white" : "bg-slate-100 text-slate-400 group-hover:bg-apple-blue group-hover:text-white"
                          )}>
                            {item.completed ? <CheckCircle2 size={12} /> : <ArrowRight size={10} />}
                          </div>
                          <span className={cn(
                            "text-[14px] font-bold tracking-tight", 
                            item.completed ? "text-slate-500" : "text-slate-900"
                          )}>
                            {item.label}
                          </span>
                        </div>
                        {!item.completed && (
                          <div className="px-2 py-1 bg-blue-50 text-apple-blue rounded-lg text-[10px] font-black uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity">
                            Remplir
                          </div>
                        )}
                      </button>
                    ))}
                  </div>

                  <button 
                    onClick={() => setShowChecklist(false)}
                    className="w-full mt-8 py-4 text-slate-400 font-bold text-[14px] hover:text-slate-600 transition-all uppercase tracking-widest"
                  >
                    Ignorer pour l'instant
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        <header className="flex flex-col md:flex-row justify-between items-end gap-6 mb-10">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-12 h-12 bg-slate-50 rounded-[14px] overflow-hidden border-2 border-white shadow-md">
                <img src={company?.logo || `https://ui-avatars.com/api/?name=${user?.name}&background=random`} alt="Logo" className="w-full h-full object-cover" />
              </div>
              {progress === 100 && (
                <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 bg-apple-blue text-white rounded-full border-2 border-white flex items-center justify-center shadow-sm">
                  <CheckCircle2 size={10} />
                </div>
              )}
            </div>
            <div>
              <h1 className="text-[28px] font-bold text-slate-900 tracking-tight mb-0.5 flex items-center gap-2">
                {user?.name}
                {progress === 100 && <ShieldCheck size={18} className="text-apple-blue" />}
              </h1>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                  <span className="text-[14px] font-medium text-green-500">Opérationnel</span>
                </div>
                <span className="text-slate-200 text-sm">•</span>
                <span className="text-[14px] font-medium text-slate-400">Dashboard Pro</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 relative">
            <button 
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2.5 apple-card !rounded-[12px] text-slate-600 hover:bg-slate-50 transition-all group"
            >
              <Bell size={18} className="group-hover:scale-110 transition-transform" />
              {unreadCount > 0 && <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-red-500 border-2 border-white rounded-full"></span>}
            </button>
            
            <AnimatePresence>
              {showNotifications && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute top-full right-0 mt-2 w-80 bg-white rounded-[24px] shadow-2xl border border-slate-100 z-50 overflow-hidden"
                >
                  <div className="p-4 border-b border-slate-50 flex justify-between items-center">
                    <h3 className="font-bold text-slate-900">Notifications</h3>
                    <button 
                      onClick={() => markAllNotificationsAsRead()}
                      className="text-[12px] text-apple-blue font-medium hover:underline"
                    >
                      Tout marquer comme lu
                    </button>
                  </div>
                  <div className="max-h-96 overflow-y-auto no-scrollbar">
                    {notifications.length > 0 ? (
                      notifications.map(notification => (
                        <div 
                          key={notification.id} 
                          onClick={() => {
                            if (!notification.read) markNotificationAsRead(notification.id);
                          }}
                          className={cn(
                            "p-4 border-b border-slate-50 last:border-0 cursor-pointer transition-colors",
                            !notification.read ? "bg-blue-50/30" : "hover:bg-slate-50"
                          )}
                        >
                          <div className="flex gap-3">
                            <div className={cn(
                               "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
                               notification.type === 'order' ? "bg-blue-100 text-blue-600" : "bg-green-100 text-green-600"
                            )}>
                              {notification.type === 'order' ? <Package size={14} /> : <Zap size={14} />}
                            </div>
                            <div className="flex-1">
                              <p className="text-[14px] font-semibold text-slate-900 mb-0.5">{notification.title}</p>
                              <p className="text-[13px] text-slate-500 mb-1 leading-tight">{notification.content}</p>
                              <p className="text-[11px] text-slate-400">{formatDate(notification.createdAt)}</p>
                            </div>
                            {!notification.read && <div className="w-2.5 h-2.5 bg-apple-blue rounded-full mt-1.5 shrink-0" />}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-8 text-center">
                        <Bell size={32} className="mx-auto text-slate-200 mb-2" />
                        <p className="text-slate-400 text-sm">Aucune notification</p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <Link to="/transitaire/scanner" className="apple-button-primary !py-2.5 !px-6 !rounded-[14px] flex items-center gap-2 shadow-xl shadow-blue-500/20">
              <QrCode size={18} /> 
              <span className="text-[15px] font-semibold">Scanner QR</span>
            </Link>
          </div>
        </header>

        {/* Hero Banner */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="relative h-64 md:h-80 w-full mb-10 rounded-[32px] overflow-hidden shadow-2xl group"
        >
          <img 
            src="https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&q=80&w=2070" 
            alt="Modern Logistics" 
            className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-900/90 via-slate-900/40 to-transparent flex flex-col justify-center px-12">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
            >
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-1 bg-apple-blue rounded-full" />
                <span className="text-white/80 text-[12px] font-black uppercase tracking-[0.2em]">Flux Global Optimisé</span>
              </div>
              <h2 className="text-white text-[32px] md:text-[42px] font-bold tracking-tight leading-none mb-4">
                Centre de Commandement <br /> Logistique
              </h2>
              <p className="text-white/60 text-[16px] max-w-md font-medium leading-relaxed">
                Gérez vos expéditions mondiales avec une précision chirurgicale et une efficacité accrue.
              </p>
            </motion.div>
          </div>
          <div className="absolute bottom-8 right-8 flex gap-3">
             <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-xl border border-white/10 flex items-center gap-2">
                <Activity size={16} className="text-apple-blue" />
                <span className="text-white text-[12px] font-bold">Système en ligne</span>
             </div>
          </div>
        </motion.div>

        {/* Browser Notifications Permission Banner */}
        <AnimatePresence>
          {permissionStatus === 'default' && (
            <motion.div 
              initial={{ opacity: 0, height: 0, marginBottom: 0 }}
              animate={{ opacity: 1, height: 'auto', marginBottom: 40 }}
              exit={{ opacity: 0, height: 0, marginBottom: 0 }}
              className="apple-card bg-apple-blue text-white border-none flex flex-col md:flex-row items-center justify-between gap-6 !p-6 !rounded-[24px]"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center shrink-0">
                  <Bell size={24} />
                </div>
                <div>
                  <h4 className="text-[17px] font-bold">Rester informé en temps réel ?</h4>
                  <p className="text-[13px] text-white/80 font-medium">Activez les notifications pour ne manquer aucune commande ou mise à jour importante.</p>
                </div>
              </div>
              <div className="flex items-center gap-3 w-full md:w-auto">
                <button 
                  onClick={() => setPermissionStatus('denied')}
                  className="px-4 py-2 text-[13px] font-bold text-white/70 hover:text-white transition-colors"
                >
                  Plus tard
                </button>
                <button 
                  onClick={handleRequestPermission}
                  className="px-6 py-2.5 bg-white text-apple-blue rounded-[12px] text-[13px] font-bold hover:bg-slate-50 transition-all shadow-lg active:scale-[0.98]"
                >
                  Activer
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Profile Completion Banner */}
        <AnimatePresence>
          {progress < 100 && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, height: 0, marginBottom: 0 }}
              className="apple-card mb-10 bg-slate-900 text-white border-none flex flex-col md:flex-row items-center justify-between gap-6 overflow-hidden relative !p-8 !rounded-[28px]"
            >
              <div className="absolute top-0 right-0 w-48 h-48 bg-apple-blue/20 rounded-full -mr-24 -mt-24 blur-3xl" />
              
              <div className="flex items-center gap-6 relative z-10">
                <div className="w-14 h-14 bg-white/10 text-white rounded-[16px] flex items-center justify-center shrink-0">
                  <AlertCircle size={28} />
                </div>
                <div>
                  <h3 className="text-[20px] font-semibold text-white tracking-tight mb-1">Complétez votre profil ({progress}%)</h3>
                  <p className="text-[15px] text-white/60 font-normal mb-4 max-w-lg">Boutique non visible • Informations manquantes</p>
                  <div className="w-full max-w-xs h-2 bg-white/10 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                      transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full bg-apple-blue shadow-[0_0_15px_rgba(0,113,227,0.6)]"
                    />
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setShowChecklist(true)}
                className="apple-button-primary !bg-white !text-slate-900 !shadow-none hover:!bg-slate-100 whitespace-nowrap relative z-10 !py-3 !px-8 !rounded-[16px] !text-[14px] font-medium"
              >
                Compléter le profil
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Stats Grid - Bento Style */}
        <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4 mb-10">
          <StatCard 
            title="Chiffre d'Affaires" 
            value={formatPrice(totalRevenue)} 
            icon={<BarChart3 />} 
            trend={12} 
            color="bg-emerald-50 text-emerald-600"
            subtitle="Paiements validés"
          />
          <StatCard 
            title="Colis Actifs" 
            value={activeOrdersCount.toString()} 
            icon={<Package />} 
            trend={8} 
            color="bg-blue-50 text-apple-blue"
            subtitle="En cours d'expédition"
          />
          <StatCard 
            title="Satisfaction Client" 
            value={`${stats.satisfaction}%`} 
            icon={<Zap />} 
            trend={2} 
            color="bg-orange-50 text-orange-600"
            subtitle="Basé sur les avis"
          />
          <StatCard 
            title="Délai Moyen" 
            value={company?.services?.find(s => s.type === 'aérien')?.delay || '7-10j'} 
            icon={<Clock />} 
            trend={-1} 
            color="bg-indigo-50 text-indigo-600"
            subtitle="Performance logistique"
          />
        </div>

        {/* Charts Section - Business Intelligence */}
        <div className="grid lg:grid-cols-2 gap-8 mb-12">
          <div className="apple-card !p-10 !rounded-[32px] group relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-apple-blue/5 rounded-full -mr-32 -mt-32 blur-3xl group-hover:bg-apple-blue/10 transition-colors" />
            <div className="flex justify-between items-start mb-8 relative z-10">
              <div>
                <h3 className="text-[20px] font-bold text-slate-900 tracking-tight">Revenu Mensuel</h3>
                <p className="text-[14px] text-slate-400 font-medium">Évolution du chiffre d'affaires</p>
              </div>
              <div className="flex gap-2">
                 <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 rounded-lg">
                    <TrendingUp size={14} className="text-green-500" />
                    <span className="text-[12px] font-bold text-slate-700">+18%</span>
                 </div>
              </div>
            </div>
            
            <div className="h-72 w-full relative z-10">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyRevenueData}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0071E3" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#0071E3" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <Tooltip 
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)' }}
                    formatter={(value: number) => [formatPrice(value), 'Revenu']}
                  />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 10, fontWeight: 700, fill: '#94A3B8' }} 
                    dy={10}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="revenue" 
                    stroke="#0071E3" 
                    strokeWidth={4}
                    fillOpacity={1} 
                    fill="url(#colorRevenue)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="apple-card !p-10 !rounded-[32px]">
            <div className="flex justify-between items-start mb-10">
              <div>
                <h3 className="text-[20px] font-bold text-slate-900 tracking-tight mb-1">Activité des Colis</h3>
                <p className="text-[14px] text-slate-400 font-medium">Colis traités par jour sur 7 jours</p>
              </div>
              <div className="w-10 h-10 bg-slate-50 text-slate-400 rounded-xl flex items-center justify-center">
                <Activity size={20} />
              </div>
            </div>
            
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activePackagesTrend}>
                  <Tooltip 
                    cursor={{ fill: '#F8FAFC' }}
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)' }}
                  />
                  <XAxis 
                    dataKey="day" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 10, fontWeight: 700, fill: '#94A3B8' }} 
                    dy={10}
                  />
                  <Bar 
                    dataKey="count" 
                    fill="#0071E3" 
                    radius={[6, 6, 0, 0]}
                    barSize={24}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Freight Distribution & Mini Analytics */}
        <div className="grid lg:grid-cols-3 gap-8 mb-12">
          <div className="apple-card !p-8 !rounded-[32px] flex flex-col items-center">
            <h3 className="text-[18px] font-bold text-slate-900 tracking-tight mb-8 w-full">Répartition Fret</h3>
            <div className="h-48 w-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={freightDistribution}
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {freightDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mb-1">
                <span className="text-[24px] font-black text-slate-900 tracking-tighter">65%</span>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Aérien</span>
              </div>
            </div>
            <div className="flex gap-4 mt-4">
              {freightDistribution.map((item, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-[11px] font-bold text-slate-400">{item.name}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2 apple-card !p-8 !rounded-[32px]">
             <div className="flex justify-between items-center mb-6">
                <h3 className="text-[18px] font-bold text-slate-900 tracking-tight">Efficacité Logistique</h3>
                <span className="text-[12px] font-bold text-green-500 bg-green-50 px-3 py-1 rounded-full">Top 5% du réseau</span>
             </div>
             <div className="space-y-6">
                {[
                  { label: "Délai de traitement", value: "1.2j", target: "1.5j", progress: 85, color: "bg-apple-blue" },
                  { label: "Taux de livraison", value: "98.5%", target: "95%", progress: 98, color: "bg-emerald-500" },
                  { label: "Paiements collectés", value: "84%", target: "100%", progress: 84, color: "bg-orange-500" }
                ].map((item, i) => (
                  <div key={i}>
                    <div className="flex justify-between items-end mb-2">
                      <div>
                        <p className="text-[13px] font-bold text-slate-900 tracking-tight">{item.label}</p>
                        <p className="text-[11px] text-slate-400 font-medium">Cible: {item.target}</p>
                      </div>
                      <p className="text-[14px] font-black text-slate-900">{item.value}</p>
                    </div>
                    <div className="w-full h-2 bg-slate-50 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${item.progress}%` }}
                        className={cn("h-full", item.color)}
                      />
                    </div>
                  </div>
                ))}
             </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid xl:grid-cols-3 gap-8">
          {/* Recent Orders Table */}
          <div className="xl:col-span-2 apple-card overflow-hidden !p-0 !rounded-[24px]">
            <div className="p-6 border-b border-slate-50 flex justify-between items-center">
              <h2 className="text-[20px] font-semibold text-slate-900 tracking-tight">Dernières Commandes</h2>
              <Link to="/transitaire/orders" className="text-apple-blue font-medium text-[14px] flex items-center gap-1.5 hover:underline">
                Voir tout <ArrowRight size={12} />
              </Link>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/50">
                    <th className="px-6 py-4 text-[12px] font-bold text-slate-500 uppercase tracking-widest">Colis</th>
                    <th className="px-6 py-4 text-[12px] font-bold text-slate-500 uppercase tracking-widest">Client</th>
                    <th className="px-6 py-4 text-[12px] font-bold text-slate-500 uppercase tracking-widest">Transport</th>
                    <th className="px-6 py-4 text-[12px] font-bold text-slate-500 uppercase tracking-widest">Statut</th>
                    <th className="px-6 py-4 text-[12px] font-bold text-slate-500 uppercase tracking-widest text-right">Montant</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {companyOrders.slice(0, 5).map(order => (
                    <tr key={order.id} onClick={() => navigate('/transitaire/orders')} className="hover:bg-slate-50/50 transition-colors group cursor-pointer">
                      <td className="px-6 py-5">
                        <span className="font-mono text-[14px] font-bold text-slate-900 tracking-tight">{order.trackingNumber}</span>
                        <p className="text-[11px] text-slate-400 font-medium">{formatDate(order.createdAt)}</p>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-slate-100 rounded-[8px] flex items-center justify-center text-[10px] font-bold text-slate-500 uppercase">
                            {order.clientName?.split(' ').map(n => n[0]).join('') || 'JC'}
                          </div>
                          <span className="font-bold text-[15px] text-slate-900 tracking-tight truncate max-w-[120px]">{order.clientName || 'Client'}</span>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-1.5 text-slate-500">
                          {order.serviceType === 'aérien' ? <Plane size={14} className="text-indigo-500" /> : order.serviceType === 'express' ? <Zap size={14} className="text-amber-500" /> : <Ship size={14} className="text-cyan-500" />}
                          <span className="text-[13px] font-bold capitalize tracking-tight">{order.serviceType}</span>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <span className={cn(
                          "px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-widest",
                          order.status === 'delivered' ? "bg-green-100 text-green-600" : 
                          order.status === 'in_transit' ? "bg-blue-100 text-apple-blue" :
                          order.status === 'problem' ? "bg-red-100 text-red-600" :
                          "bg-slate-100 text-slate-600"
                        )}>
                          {order.status === 'received' ? 'Reçu' : order.status === 'in_transit' ? 'En transit' : order.status === 'arrived' ? 'Arrivé' : order.status}
                        </span>
                      </td>
                      <td className="px-6 py-5 text-right font-black text-slate-900 text-[14px]">
                        {formatPrice(order.price || 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Sidebar - Quick Actions & Activity */}
          <div className="space-y-8">
            {/* Quick Actions Bento */}
            <div className="apple-card bg-slate-900 text-white border-none !p-8 !rounded-[24px]">
              <h3 className="text-white text-[18px] font-semibold tracking-tight mb-6">Actions Rapides</h3>
              <div className="grid grid-cols-2 gap-4">
                <Link to="/transitaire/orders" className="p-4 bg-white/5 hover:bg-white/10 rounded-[16px] flex flex-col items-center gap-3 transition-all group">
                  <div className="w-10 h-10 bg-apple-blue/20 text-apple-blue rounded-[10px] flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Plus size={20} />
                  </div>
                  <span className="text-[15px] font-medium">Nouveau Colis</span>
                </Link>
                <Link to="/transitaire/shipments" className="p-4 bg-white/5 hover:bg-white/10 rounded-[16px] flex flex-col items-center gap-3 transition-all group">
                  <div className="w-10 h-10 bg-indigo-500/20 text-indigo-400 rounded-[10px] flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Truck size={20} />
                  </div>
                  <span className="text-[15px] font-medium">Expéditions</span>
                </Link>
                <button className="p-4 bg-white/5 hover:bg-white/10 rounded-[16px] flex flex-col items-center gap-3 transition-all group">
                  <div className="w-10 h-10 bg-green-500/20 text-green-400 rounded-[10px] flex items-center justify-center group-hover:scale-110 transition-transform">
                    <TrendingUp size={20} />
                  </div>
                  <span className="text-[15px] font-medium">Rapports</span>
                </button>
                <Link to="/transitaire/settings?tab=team" className="p-4 bg-white/5 hover:bg-white/10 rounded-[16px] flex flex-col items-center gap-3 transition-all group">
                  <div className="w-10 h-10 bg-orange-500/20 text-orange-400 rounded-[10px] flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Users size={20} />
                  </div>
                  <span className="text-[15px] font-medium">Équipe</span>
                </Link>
              </div>
            </div>

            {/* Top Customers Card */}
            <div className="apple-card !p-8 !rounded-[24px]">
              <div className="flex justify-between items-center mb-8">
                <h3 className="text-slate-900 text-[18px] font-bold tracking-tight">Meilleurs Clients</h3>
                <Link to="/transitaire/orders" className="text-[11px] font-black text-apple-blue uppercase tracking-widest hover:underline">Détails</Link>
              </div>
              <div className="space-y-6">
                {topCustomers.length > 0 ? topCustomers.map((client, i) => (
                  <div key={i} className="flex items-center justify-between group cursor-pointer">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-slate-50 text-slate-400 rounded-[12px] flex items-center justify-center font-bold text-xs uppercase group-hover:bg-apple-blue group-hover:text-white transition-all shadow-sm">
                        {client.name.split(' ').map((n: string) => n[0]).join('')}
                      </div>
                      <div>
                        <p className="text-[14px] font-bold text-slate-900 mb-0.5 tracking-tight">{client.name}</p>
                        <p className="text-[11px] text-slate-400 font-medium">{client.orders} commandes</p>
                      </div>
                    </div>
                    <p className="text-[14px] font-black text-slate-900">{formatPrice(client.revenue)}</p>
                  </div>
                )) : (
                  <div className="text-center py-4">
                    <p className="text-slate-400 text-sm">Aucun client pour le moment</p>
                  </div>
                )}
              </div>
            </div>

            {/* Platform Satisfaction */}
            <div className="apple-card !p-8 !rounded-[24px] bg-blue-50/30 border-blue-100 flex items-center gap-6">
              <div className="w-14 h-14 bg-white rounded-[16px] flex items-center justify-center text-apple-blue shadow-sm shrink-0">
                <Zap size={24} />
              </div>
              <div>
                <p className="text-[12px] font-black text-apple-blue uppercase tracking-[0.15em] mb-1">Satisfaction</p>
                <div className="flex items-end gap-2 text-[20px] font-black text-slate-900 tracking-tighter">
                  {stats.satisfaction}%
                  <span className="text-[10px] text-green-500 flex items-center gap-0.5 mb-1.5"><ArrowRight size={8} className="-rotate-45" /> +2%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
