import React, { useState, useEffect } from 'react';
import { 
  Settings as SettingsIcon, 
  Shield, 
  Bell, 
  Globe, 
  CreditCard,
  Save,
  Check,
  Server,
  Mail,
  Smartphone,
  AlertTriangle
} from 'lucide-react';
import { motion } from 'framer-motion';
import { supabase } from '../../lib/supabase';

export default function AdminSettings() {
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<any>({
    name: 'Tansify Global',
    support_email: 'support@tansify.com',
    currency: 'FCFA (XOF)',
    two_factor_auth: true,
    session_timeout: '24 heures',
    force_verification: true,
    alert_new_orders: true,
    notify_payment: true,
    newsletter: false
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  async function fetchSettings() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('site_settings')
        .select('value')
        .eq('id', 'platform')
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      if (data) {
        setSettings(data.value);
      }
    } catch (e: any) {
      console.error('Error fetching settings:', e);
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const { error } = await supabase
        .from('site_settings')
        .upsert({ id: 'platform', value: settings, updated_at: new Date().toISOString() });

      if (error) throw error;
      
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (e: any) {
      console.error('Error saving settings:', e);
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const updateSetting = (key: string, value: any) => {
    setSettings((prev: any) => ({ ...prev, [key]: value }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-red-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  const sections = [
    {
      id: 'general',
      title: 'Paramètres Généraux',
      icon: <SettingsIcon size={20} />,
      desc: 'Configuration de base de la plateforme Tansify.',
      fields: [
        { label: 'Nom de la plateforme', key: 'name', type: 'text' },
        { label: 'Email support', key: 'support_email', type: 'text' },
        { label: 'Devise par défaut', key: 'currency', type: 'text' }
      ]
    },
    {
      id: 'security',
      title: 'Sécurité & Accès',
      icon: <Shield size={20} />,
      desc: 'Gestion des rôles et politiques de sécurité.',
      fields: [
        { label: 'Double authentification admin', key: 'two_factor_auth', type: 'toggle' },
        { label: 'Délai d\'expiration de session', key: 'session_timeout', type: 'text' },
        { label: 'Vérification forcée des transitaires', key: 'force_verification', type: 'toggle' }
      ]
    },
    {
      id: 'notifications',
      title: 'Notifications Système',
      icon: <Bell size={20} />,
      desc: 'Configuration des emails et push automatiques.',
      fields: [
        { label: 'Alertes nouvelles commandes', key: 'alert_new_orders', type: 'toggle' },
        { label: 'Notifications de paiement', key: 'notify_payment', type: 'toggle' },
        { label: 'Newsletter hebdomadaire', key: 'newsletter', type: 'toggle' }
      ]
    }
  ];

  return (
    <div className="space-y-6 max-w-4xl pb-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Configuration</h2>
          <p className="text-slate-500">Paramètres système et préférences globales.</p>
        </div>
        <button 
          onClick={handleSave}
          disabled={saving}
          className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm transition-all ${
            success ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white hover:bg-red-700 shadow-lg shadow-red-600/20'
          } disabled:opacity-50`}
        >
          {saving ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : success ? (
            <Check size={18} />
          ) : (
            <Save size={18} />
          )}
          <span>{success ? 'Enregistré' : 'Sauvegarder les modifications'}</span>
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600 text-sm">
          <AlertTriangle size={18} />
          <p>Une erreur est survenue lors de l'enregistrement des paramètres : {error}</p>
        </div>
      )}

      <div className="space-y-6">
        {sections.map((section) => (
          <div key={section.id} className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="p-6 border-b border-slate-100 bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600">
                  {section.icon}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">{section.title}</h3>
                  <p className="text-xs text-slate-500">{section.desc}</p>
                </div>
              </div>
            </div>
            <div className="p-6 space-y-6">
              {section.fields.map((field) => (
                <div key={field.key} className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-slate-700">{field.label}</p>
                  </div>
                  <div className="w-full md:w-64">
                    {field.type === 'toggle' ? (
                      <button 
                        onClick={() => updateSetting(field.key, !settings[field.key])}
                        className={`w-12 h-6 rounded-full relative transition-colors ${settings[field.key] ? 'bg-emerald-500' : 'bg-slate-200'}`}
                      >
                        <motion.div 
                          animate={{ x: settings[field.key] ? 24 : 4 }}
                          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                          className="absolute top-1 w-4 h-4 bg-white rounded-full" 
                        />
                      </button>
                    ) : (
                      <input 
                        type="text" 
                        value={settings[field.key] || ''}
                        onChange={(e) => updateSetting(field.key, e.target.value)}
                        className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-red-500/20"
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="p-6 bg-slate-900 rounded-3xl text-white">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center">
            <Server size={24} />
          </div>
          <div>
            <h3 className="font-bold">Status du Serveur</h3>
            <p className="text-xs text-slate-400">Node.js Production Environment</p>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-white/10">
          <div>
            <p className="text-[10px] text-white/50 uppercase font-bold tracking-widest mb-1">Version</p>
            <p className="text-sm font-bold">v3.4.2-stable</p>
          </div>
          <div>
            <p className="text-[10px] text-white/50 uppercase font-bold tracking-widest mb-1">Uptime</p>
            <p className="text-sm font-bold text-emerald-400">99.99%</p>
          </div>
          <div>
            <p className="text-[10px] text-white/50 uppercase font-bold tracking-widest mb-1">Région</p>
            <p className="text-sm font-bold">Paris (EU-West)</p>
          </div>
          <div>
            <p className="text-[10px] text-white/50 uppercase font-bold tracking-widest mb-1">DB Connection</p>
            <p className="text-sm font-bold text-emerald-400">Active</p>
          </div>
        </div>
      </div>
    </div>
  );
}
