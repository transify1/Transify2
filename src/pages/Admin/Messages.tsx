import React, { useState, useEffect } from 'react';
import { 
  MessageSquare, 
  Search, 
  User, 
  Send, 
  MoreVertical,
  Clock,
  CheckCheck,
  ChevronRight,
  Filter
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { formatDate } from '../../lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

export default function AdminMessages() {
  const [conversations, setConversations] = useState<any[]>([]);
  const [selectedConv, setSelectedConv] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [msgLoading, setMsgLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [reply, setReply] = useState('');

  useEffect(() => {
    fetchConversations();
  }, []);

  async function fetchConversations() {
    try {
      setLoading(true);
      // Pour l'admin, on veut les derniers messages groupés par "conversation"
      // On simplifie en prenant les derniers messages uniques par sender/receiver
      const { data, error } = await supabase
        .from('messages')
        .select(`
          id,
          content,
          created_at,
          sender_id,
          receiver_id,
          sender:profiles!sender_id(name, email, avatar),
          receiver:profiles!receiver_id(name, email, avatar)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Grouper grossièrement (logique simplifiée)
      const uniqueConvs: any[] = [];
      const pairedIds = new Set();

      data?.forEach(msg => {
        const pair = [msg.sender_id, msg.receiver_id].sort().join('-');
        if (!pairedIds.has(pair)) {
          pairedIds.add(pair);
          uniqueConvs.push(msg);
        }
      });

      setConversations(uniqueConvs);
    } catch (e) {
      console.error('Error fetching messages:', e);
    } finally {
      setLoading(false);
    }
  }

  async function fetchMessages(conv: any) {
    try {
      setMsgLoading(true);
      setSelectedConv(conv);
      const { data, error } = await supabase
        .from('messages')
        .select(`
          *,
          sender:profiles!sender_id(name, avatar)
        `)
        .or(`and(sender_id.eq.${conv.sender_id},receiver_id.eq.${conv.receiver_id}),and(sender_id.eq.${conv.receiver_id},receiver_id.eq.${conv.sender_id})`)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setMessages(data || []);
    } catch (e) {
      console.error('Error fetching conversation:', e);
    } finally {
      setMsgLoading(false);
    }
  }

  return (
    <div className="h-[calc(100vh-160px)] flex flex-col space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Messages & Discussions</h2>
          <p className="text-slate-500">Supervisez les échanges sur la plateforme.</p>
        </div>
      </div>

      <div className="flex-1 bg-white rounded-[32px] border border-slate-200 overflow-hidden flex shadow-sm">
        {/* Sidebar Conversations */}
        <div className="w-80 border-r border-slate-100 flex flex-col bg-slate-50/50">
          <div className="p-4 border-b border-slate-100 bg-white">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="text" 
                placeholder="Rechercher..." 
                className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 transition-all shadow-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {loading ? (
              [1,2,3].map(i => <div key={i} className="h-20 bg-white border border-slate-100 rounded-2xl animate-pulse" />)
            ) : conversations.length === 0 ? (
              <div className="text-center py-12 px-6">
                <MessageSquare className="mx-auto text-slate-300 mb-2" size={32} />
                <p className="text-slate-400 text-sm font-medium">Aucune discussion active</p>
              </div>
            ) : (
              conversations.map((msg) => (
                <button 
                  key={msg.id}
                  onClick={() => fetchMessages(msg)}
                  className={cn(
                    "w-full p-4 rounded-2xl transition-all text-left flex items-start gap-3 border",
                    selectedConv?.id === msg.id 
                      ? "bg-white border-red-500/20 shadow-md shadow-red-500/5 ring-1 ring-red-500/10" 
                      : "bg-white/60 border-slate-100 hover:bg-white hover:border-slate-200"
                  )}
                >
                  <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 font-bold overflow-hidden shrink-0">
                    {msg.sender?.avatar ? <img src={msg.sender?.avatar} alt="" className="w-full h-full object-cover" /> : msg.sender?.name?.[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <p className="text-sm font-bold text-slate-900 truncate">{msg.sender?.name}</p>
                      <span className="text-[10px] text-slate-400">{formatDate(msg.created_at).split(' ')[0]}</span>
                    </div>
                    <p className="text-xs text-slate-500 truncate">{msg.content}</p>
                  </div>
                  {selectedConv?.id === msg.id && <ChevronRight size={14} className="text-red-500 mt-1" />}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 flex flex-col bg-white">
          {selectedConv ? (
            <>
              {/* Chat Header */}
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-white z-10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 font-bold overflow-hidden">
                    {selectedConv.sender?.avatar ? <img src={selectedConv.sender?.avatar} alt="" className="w-full h-full object-cover" /> : selectedConv.sender?.name?.[0]}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{selectedConv.sender?.name}</h3>
                    <p className="text-[11px] text-emerald-500 font-bold flex items-center gap-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      En ligne
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button className="p-2 text-slate-400 hover:bg-slate-50 rounded-lg transition-all">
                    <Filter size={18} />
                  </button>
                  <button className="p-2 text-slate-400 hover:bg-slate-50 rounded-lg transition-all">
                    <MoreVertical size={18} />
                  </button>
                </div>
              </div>

              {/* Messages List */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/30">
                {msgLoading ? (
                  <div className="h-full flex items-center justify-center">
                    <div className="w-6 h-6 border-2 border-slate-200 border-t-red-600 rounded-full animate-spin" />
                  </div>
                ) : (
                  messages.map((m, idx) => (
                    <div 
                      key={m.id} 
                      className={cn(
                        "flex gap-3",
                        m.sender_id === selectedConv.sender_id ? "flex-row" : "flex-row-reverse text-right"
                      )}
                    >
                      <div className="w-8 h-8 rounded-lg bg-slate-200 flex items-center justify-center text-slate-400 text-[10px] font-bold overflow-hidden shrink-0 mt-1">
                        {m.sender?.avatar ? <img src={m.sender?.avatar} alt="" className="w-full h-full object-cover" /> : m.sender?.name?.[0]}
                      </div>
                      <div className={cn(
                        "max-w-[70%] space-y-1",
                        m.sender_id === selectedConv.sender_id ? "items-start" : "items-end"
                      )}>
                        <div className={cn(
                          "px-4 py-3 rounded-2xl text-sm shadow-sm",
                          m.sender_id === selectedConv.sender_id 
                            ? "bg-white text-slate-900 rounded-tl-none border border-slate-100" 
                            : "bg-red-600 text-white rounded-tr-none shadow-red-200 shadow-md"
                        )}>
                          {m.content}
                        </div>
                        <p className="text-[10px] text-slate-400">{formatDate(m.timestamp)}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Reply Area */}
              <div className="p-4 bg-white border-t border-slate-100">
                <div className="relative">
                  <input 
                    type="text" 
                    placeholder="Tapez votre intervention admin..." 
                    className="w-full pl-6 pr-14 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-red-500/20 transition-all font-medium"
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                  />
                  <button className="absolute right-2 top-1/2 -translate-y-1/2 bg-red-600 text-white p-2.5 rounded-xl hover:bg-red-700 transition-all shadow-lg shadow-red-600/20">
                    <Send size={18} />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-50/20">
              <div className="w-24 h-24 bg-white rounded-3xl border border-slate-200 flex items-center justify-center text-slate-200 shadow-sm mb-6 rotate-3">
                <MessageSquare size={48} />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Gérez les échanges</h3>
              <p className="text-slate-500 max-w-sm mt-3 leading-relaxed">
                Sélectionnez une discussion dans la liste de gauche pour visualiser l'historique complet et intervenir si nécessaire.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function cn(...classes: any[]) {
  return classes.filter(Boolean).join(' ');
}
