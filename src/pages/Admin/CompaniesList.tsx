import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  Search, 
  Filter, 
  MoreVertical, 
  ShieldCheck, 
  ShieldAlert, 
  ExternalLink,
  MapPin,
  Star,
  CheckCircle2,
  XCircle,
  Clock
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { formatDate } from '../../lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

export default function AdminCompaniesList() {
  const [companies, setCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    fetchCompanies();
  }, []);

  async function fetchCompanies() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('companies')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCompanies(data || []);
    } catch (e) {
      console.error('Error fetching companies:', e);
    } finally {
      setLoading(false);
    }
  }

  const filteredCompanies = companies.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = 
      filterStatus === 'all' || 
      (filterStatus === 'verified' && c.verified) || 
      (filterStatus === 'pending' && !c.verified);
    return matchesSearch && matchesStatus;
  });

  async function toggleVerification(id: string, currentStatus: boolean) {
    try {
      const { error } = await supabase
        .from('companies')
        .update({ verified: !currentStatus })
        .eq('id', id);

      if (error) throw error;
      fetchCompanies();
    } catch (e) {
      console.error('Error toggling verification:', e);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Transitaires</h2>
          <p className="text-slate-500">Gérez et vérifiez les partenaires logistiques de la plateforme.</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col md:flex-row gap-4 items-center">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Rechercher par nom d'entreprise..." 
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20 transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2 w-full md:w-auto">
          <Filter size={18} className="text-slate-400" />
          <select 
            className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-red-500/20 text-sm font-medium"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="all">Tous les statuts</option>
            <option value="verified">Vérifiés</option>
            <option value="pending">En attente</option>
          </select>
        </div>
      </div>

      {/* Companies Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {loading ? (
          [1,2,3,4].map(i => <div key={i} className="h-48 bg-white/50 rounded-3xl animate-pulse" />)
        ) : filteredCompanies.length === 0 ? (
          <div className="xl:col-span-2 py-20 text-center bg-white rounded-3xl border border-slate-200">
            <p className="text-slate-400 font-medium">Aucun transitaire trouvé.</p>
          </div>
        ) : (
          filteredCompanies.map((c) => (
            <motion.div 
              key={c.id}
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white p-6 rounded-[24px] border border-slate-200 shadow-sm hover:shadow-md transition-all group"
            >
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 overflow-hidden">
                    {c.logo ? <img src={c.logo} alt="" className="w-full h-full object-cover" /> : <Building2 size={32} />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-slate-900 text-lg">{c.name}</h3>
                      {c.verified && <CheckCircle2 size={18} className="text-blue-500" fill="currentColor" />}
                    </div>
                    <div className="flex items-center gap-2 text-slate-500 text-sm mt-0.5">
                      <MapPin size={14} />
                      <span>{c.country || (c.countries && c.countries[0]) || 'Non spécifié'}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                    c.verified ? 'bg-emerald-50 text-emerald-600' : 'bg-orange-50 text-orange-600'
                  }`}>
                    {c.verified ? 'Vérifié' : 'En attente'}
                  </span>
                  <button className="p-2 text-slate-400 hover:bg-slate-100 rounded-lg transition-all">
                    <MoreVertical size={18} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="p-3 bg-slate-50 rounded-2xl">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Note</p>
                  <div className="flex items-center gap-1 text-slate-900 font-bold">
                    <Star size={14} className="text-amber-400" fill="currentColor" />
                    {c.rating?.toFixed(1) || '0.0'}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 rounded-2xl">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Spécialité</p>
                  <p className="text-sm font-bold text-slate-900 truncate">{c.specialty || 'Logistique'}</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-2xl">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Inscrit le</p>
                  <div className="flex items-center gap-1 text-slate-900 font-bold text-sm">
                    {formatDate(c.created_at).split(' ')[0]}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button 
                  onClick={() => toggleVerification(c.id, c.verified)}
                  className={`flex-1 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all ${
                    c.verified 
                      ? 'bg-slate-100 text-slate-600 hover:bg-orange-50 hover:text-orange-600' 
                      : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-lg shadow-emerald-600/20'
                  }`}
                >
                  {c.verified ? (
                    <>
                      <ShieldAlert size={18} />
                      <span>Révoquer vérification</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck size={18} />
                      <span>Vérifier maintenant</span>
                    </>
                  )}
                </button>
                <button className="w-12 h-12 bg-slate-900 text-white rounded-xl flex items-center justify-center hover:bg-slate-800 transition-all">
                  <ExternalLink size={18} />
                </button>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
