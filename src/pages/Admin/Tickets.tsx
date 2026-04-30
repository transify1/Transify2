import React, { useState, useEffect } from 'react';
import { 
  LifeBuoy, 
  Search, 
  Filter, 
  Clock, 
  AlertCircle,
  CheckCircle2,
  User,
  MoreVertical,
  MessageCircle,
  ArrowRight,
  ShieldCheck,
  RotateCcw
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { formatDate } from '../../lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

export default function AdminTickets() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    fetchTickets();
  }, []);

  async function fetchTickets() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('tickets')
        .select(`
          *,
          user:profiles!user_id(name, email)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTickets(data || []);
    } catch (e) {
      console.error('Error fetching tickets:', e);
    } finally {
      setLoading(false);
    }
  }

  async function updateTicketStatus(id: string, status: string) {
    try {
      setUpdatingId(id);
      const { error } = await supabase
        .from('tickets')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', id);

      if (error) throw error;
      setTickets(prev => prev.map(t => t.id === id ? { ...t, status } : t));
    } catch (e) {
      console.error('Error updating ticket:', e);
    } finally {
      setUpdatingId(null);
    }
  }

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'open': return 'bg-orange-50 text-orange-600 border-orange-100';
      case 'resolved': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      case 'closed': return 'bg-slate-100 text-slate-500 border-slate-200';
      case 'in_progress': return 'bg-blue-50 text-blue-600 border-blue-100';
      default: return 'bg-slate-50 text-slate-400 border-slate-100';
    }
  };

  const filteredTickets = tickets.filter(t => filterStatus === 'all' || t.status === filterStatus);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Tickets Support</h2>
          <p className="text-slate-500">Gérez les demandes d'assistance des utilisateurs.</p>
        </div>
        <div className="flex items-center gap-3 bg-white p-1.5 rounded-2xl border border-slate-200">
          <Filter size={16} className="text-slate-400 ml-2" />
          <div className="flex gap-1">
            {['all', 'open', 'in_progress', 'resolved'].map((s) => (
              <button
                key={s}
                onClick={() => setFilterStatus(s)}
                className={`px-4 py-1.5 rounded-xl text-[13px] font-bold transition-all ${
                  filterStatus === s 
                    ? 'bg-slate-900 text-white shadow-lg shadow-slate-900/10' 
                    : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                {s === 'all' ? 'Tous' : s === 'in_progress' ? 'En cours' : s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {loading ? (
          [1,2,3].map(i => <div key={i} className="h-32 bg-white rounded-3xl animate-pulse" />)
        ) : filteredTickets.length === 0 ? (
          <div className="py-24 text-center bg-white rounded-[32px] border border-slate-200 shadow-sm">
            <div className="w-20 h-20 bg-slate-50 rounded-3xl flex items-center justify-center text-slate-300 mx-auto mb-6">
              <LifeBuoy size={40} />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Aucun ticket</h3>
            <p className="text-slate-400 mt-2">Aucun ticket d'assistance ne correspond à vos critères.</p>
          </div>
        ) : (
          filteredTickets.map((ticket) => (
            <motion.div 
              key={ticket.id}
              layout
              className="bg-white p-6 rounded-[28px] border border-slate-200 shadow-sm hover:shadow-md transition-all group relative overflow-hidden"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-start gap-4 flex-1">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border-2 transition-colors ${
                    ticket.priority === 'high' ? 'bg-red-50 text-red-600 border-red-100' : 'bg-slate-50 text-slate-400 border-slate-100'
                  }`}>
                    {ticket.status === 'resolved' ? <CheckCircle2 size={28} /> : <AlertCircle size={28} />}
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${getStatusStyle(ticket.status)}`}>
                        {ticket.status.replace('_', ' ')}
                      </span>
                      <span className="text-xs text-slate-400 font-bold tracking-tight">#{ticket.id.substring(0,8).toUpperCase()}</span>
                      {ticket.priority === 'high' && (
                        <span className="px-2 py-0.5 bg-red-600 text-white rounded-full text-[9px] font-black uppercase tracking-tighter shadow-sm animate-pulse">URGENT</span>
                      )}
                    </div>
                    <h3 className="font-bold text-slate-900 text-lg group-hover:text-red-600 transition-colors">{ticket.subject}</h3>
                    <p className="text-sm text-slate-500 line-clamp-1">{ticket.content}</p>
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-1 mt-4">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500">
                          <User size={12} />
                        </div>
                        <span className="text-xs font-bold text-slate-700">{ticket.user?.name || 'Utilisateur'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock size={14} className="text-slate-400" />
                        <span className="text-xs text-slate-400 font-medium">Reçu {formatDate(ticket.created_at)}</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="flex flex-col gap-3 min-w-[200px]">
                  <div className="flex items-center gap-2">
                    {ticket.status !== 'resolved' ? (
                      <button 
                        onClick={() => updateTicketStatus(ticket.id, 'resolved')}
                        disabled={updatingId === ticket.id}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/10 disabled:opacity-50"
                      >
                        <ShieldCheck size={16} />
                        <span>Marquer Résolu</span>
                      </button>
                    ) : (
                      <button 
                        onClick={() => updateTicketStatus(ticket.id, 'open')}
                        disabled={updatingId === ticket.id}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-200 transition-all disabled:opacity-50"
                      >
                        <RotateCcw size={16} />
                        <span>Réouvrir</span>
                      </button>
                    )}
                    <button className="p-2.5 bg-slate-900 text-white rounded-xl hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/10">
                      <MessageCircle size={18} />
                    </button>
                  </div>
                  
                  <div className="flex items-center justify-between px-2">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Priorité: {ticket.priority}</p>
                    <button className="p-1 text-slate-300 hover:text-slate-600 transition-all">
                      <MoreVertical size={16} />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
