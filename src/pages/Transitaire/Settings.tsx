import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { WEST_AFRICAN_COUNTRIES } from '../../constants';
import { 
  Settings, Building2, Globe, Ship, 
  Plane, Zap, LayoutDashboard, Package, 
  BarChart3, Users, LogOut, Camera,
  MapPin, Phone, Mail, Shield, Bell,
  CheckCircle2, Save, AlertCircle, Trash2,
  Edit3, Plus, AlertTriangle, X, FileText,
  Download, Store, Layout, ChevronRight,
  Rocket, Check, Star, CreditCard, Search, User,
  DollarSign, Loader2, Info, ArrowRight, ChevronDown, Link as LinkIcon
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { cn } from '../../lib/utils';

import { supabase, uploadFile } from '../../lib/supabase';
import TransitaireSidebar from '../../components/Transitaire/Sidebar';

export default function TransitaireSettings() {
  const { user, companies, updateCompany, updateProfile, deleteAccount, sidebarCollapsed, supabaseStatus, addNotification, addToast, logout } = useApp();
  const company = companies.find(c => c.id === user?.companyId);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as any) || 'general';
  
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false);
  const [memberToDelete, setMemberToDelete] = useState<any>(null);
  const [memberToEdit, setMemberToEdit] = useState<any>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'general' | 'team' | 'verification' | 'subscription' | 'pricing' | 'system'>(initialTab);
  
  React.useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab && ['general', 'team', 'verification', 'subscription', 'pricing', 'system'].includes(tab)) {
      setActiveTab(tab as any);
    }
  }, [searchParams]);

  const [verificationDocs, setVerificationDocs] = useState<Record<string, {
    status: 'none' | 'pending' | 'verified' | 'rejected';
    date: string | null;
    url: string | null;
    reason?: string | null;
  }>>({
    idCard: { status: 'none', date: null, url: null, reason: null },
    rccm: { status: 'none', date: null, url: null, reason: null },
    nimea: { status: 'none', date: null, url: null, reason: null },
    agrement: { status: 'none', date: null, url: null, reason: null }
  });

  const [uploadingDoc, setUploadingDoc] = useState<string | null>(null);

  // Sync verification docs from company
  React.useEffect(() => {
    if (company?.verificationDocs) {
      setVerificationDocs(prev => ({
        ...prev,
        ...company.verificationDocs
      }));
    }
  }, [company?.id]);

  const handleDocUpload = async (type: keyof typeof verificationDocs, file: File) => {
    if (!user?.companyId) return;
    
    setUploadingDoc(type);
    try {
      const fileName = `verification/${String(user.companyId)}/${String(type)}_${Date.now()}`;
      const publicUrl = await uploadFile('verification_docs', fileName, file);
      
      const newDocs = {
        ...verificationDocs,
        [type]: {
          status: 'pending',
          date: new Date().toISOString().split('T')[0],
          url: publicUrl
        }
      };
      
      setVerificationDocs(newDocs);
      
      // Update company in DB
      await updateCompany(user.companyId, {
        verificationDocs: newDocs
      });
      
      addNotification({
        title: 'Document soumis',
        content: 'Votre document a été soumis et est en attente de vérification.',
        type: 'system',
        timestamp: new Date().toISOString()
      });
      
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error("Error uploading document:", error);
      alert("Une erreur est survenue lors de l'envoi du document.");
    } finally {
      setUploadingDoc(null);
    }
  };
  
  const [newMember, setNewMember] = useState({
    name: '',
    email: '',
    country: WEST_AFRICAN_COUNTRIES[0].name,
    role: 'Agent Logistique'
  });

  const [addMemberStep, setAddMemberStep] = useState(1);
  const [team, setTeam] = useState<any[]>([]);

  // Fetch real team members from profiles
  React.useEffect(() => {
    const fetchTeam = async () => {
      if (!user?.companyId) return;
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('company_id', String(user.companyId));
      
      if (!error && data) {
        setTeam(data.map(profile => ({
          id: profile.id,
          name: profile.name,
          role: profile.role || 'Agent Logistique',
          email: profile.email,
          phone: profile.phone || 'Non renseigné',
          country: profile.country || 'Sénégal',
          status: 'active' // We don't have an inactive status in DB yet, assume active
        })));
      }
    };
    fetchTeam();
  }, [user?.companyId]);

  const roles = [
    'Agent Logistique',
    'Support Client',
    'Commercial / Sales',
    'Gestionnaire de Stock',
    'Scanner (Afrique)',
    'Client Partenaire',
    'Admin'
  ];

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'Admin': return 'bg-slate-900 text-white';
      case 'Commercial / Sales': return 'bg-blue-100 text-apple-blue';
      case 'Support Client': return 'bg-green-100 text-green-600';
      case 'Gestionnaire de Stock': return 'bg-orange-100 text-orange-600';
      case 'Scanner (Afrique)': return 'bg-purple-100 text-purple-600';
      case 'Client Partenaire': return 'bg-indigo-100 text-indigo-600';
      default: return 'bg-slate-100 text-slate-600';
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Starting handleAddMember", { companyId: user?.companyId, newMember });
    
    let currentCompanyId = user?.companyId;

    // Last resort auto-fix if companyId is still null in state but exists in DB
    if (!currentCompanyId && user?.role === 'transitaire' && user?.id) {
      const { data: ownedCompanies } = await supabase
        .from('companies')
        .select('id')
        .eq('owner_id', user.id)
        .limit(1);
      
      if (ownedCompanies && ownedCompanies.length > 0) {
        currentCompanyId = ownedCompanies[0].id;
        await updateProfile({ companyId: currentCompanyId });
      }
    }
    
    if (!currentCompanyId) {
      alert("Votre compte n'est pas associé à une entreprise. Veuillez créer votre entreprise avant d'ajouter des membres.");
      return;
    }

    setIsSaving(true);
    try {
      // Generate a unique invitation token
      const invitationToken = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      
      let finalData = null;
      
      // Try to insert into invitations table first
      const { data, error } = await supabase.from('invitations').insert([{
        name: newMember.name,
        email: newMember.email,
        country: newMember.country,
        role: newMember.role,
        company_id: currentCompanyId,
        status: 'pending',
        token: invitationToken
      }]).select().single();

      if (error) {
        console.warn("Error inserting into invitations table, trying fallback to profiles:", error.message);
        // Fallback if table doesn't exist or other error: use profiles with pending status
        const { data: profileData, error: profileError } = await supabase.from('profiles').insert([{
          name: newMember.name,
          email: newMember.email,
          country: newMember.country,
          role: newMember.role,
          company_id: currentCompanyId,
          status: 'pending',
          invitation_token: invitationToken
        }]).select().single();
        
        if (profileError) {
          console.error("Profile insertion error:", profileError);
          throw profileError;
        }
        
        if (profileData) {
          finalData = profileData;
          setTeam(prev => [{
            id: profileData.id,
            name: profileData.name,
            role: profileData.role,
            email: profileData.email,
            phone: profileData.phone || 'Non renseigné',
            country: profileData.country,
            status: 'pending',
            invitation_token: invitationToken
          }, ...prev]);
        }
      } else if (data) {
        finalData = data;
        setTeam(prev => [{
          id: data.id,
          name: data.name,
          role: data.role,
          email: data.email,
          phone: 'Non renseigné',
          country: data.country,
          status: 'pending',
          invitation_token: invitationToken
        }, ...prev]);
      }
      
      setShowAddModal(false);
      setAddMemberStep(1);
      const nameOfMember = finalData?.name || newMember.name;
      setNewMember({ name: '', email: '', country: WEST_AFRICAN_COUNTRIES[0].name, role: 'Agent Logistique' });
      
      addNotification({
        title: 'Invitation prête',
        content: `L'invitation pour ${nameOfMember} a été créée. Copiez le lien pour lui envoyer.`,
        type: 'system',
        timestamp: new Date().toISOString()
      });

      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error: any) {
      console.error("Critical error in handleAddMember:", error);
      alert("Erreur: " + (error.message || "Impossible d'ajouter ce membre. Vérifiez si l'email n'est pas déjà utilisé."));
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberToEdit) return;

    setIsSaving(true);
    try {
      const { error } = await supabase.from('profiles').update({
        name: memberToEdit.name,
        email: memberToEdit.email,
        country: memberToEdit.country,
        role: memberToEdit.role
      }).eq('id', memberToEdit.id);

      if (error) throw error;

      setTeam(prev => prev.map(m => m.id === memberToEdit.id ? memberToEdit : m));
      setShowEditModal(false);
      setMemberToEdit(null);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error("Error updating member:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (memberToDelete) {
      setIsSaving(true);
      try {
        const { error } = await supabase.from('profiles').update({
          company_id: null
        }).eq('id', memberToDelete.id);

        if (error) throw error;

        setTeam(prev => prev.filter(m => m.id !== memberToDelete.id));
        setShowDeleteModal(false);
        setMemberToDelete(null);
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 3000);
      } catch (error) {
        console.error("Error deleting member:", error);
      } finally {
        setIsSaving(false);
      }
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await deleteAccount();
      navigate('/login');
    } catch (error) {
      console.error(error);
    }
  };

  const handleEditClick = (member: any) => {
    setMemberToEdit({ ...member });
    setShowEditModal(true);
  };

  const toggleStatus = (id: string) => {
    // Local toggle for UX, but real status would need DB field
    setTeam(prev => prev.map(m => 
      m.id === id ? { ...m, status: m.status === 'active' ? 'inactive' : 'active' } : m
    ));
  };

  const filteredTeam = team.filter(member => 
    member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    member.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const [pricingPolicy, setPricingPolicy] = useState<any>(company?.pricingPolicy || {
    tiers: [
      { id: '1', name: 'Standard', minRange: 0, maxRange: 10, discountPercentage: 0, description: 'Pour les petits colis' },
      { id: '2', name: 'Volume', minRange: 11, maxRange: 50, discountPercentage: 5, description: 'Remise pour envoi groupé' },
      { id: '3', name: 'Grossiste', minRange: 51, maxRange: 1000, discountPercentage: 10, description: 'Tarif spécial partenaires' }
    ],
    extraFees: [
      { id: 'f1', name: 'Assurance', amount: 2, type: 'percentage', description: 'Assurance perte et casse' },
      { id: 'f2', name: 'Frais de dossier', amount: 2500, type: 'fixed', description: 'Traitement administratif' }
    ],
    insuranceRules: 'Valable pour les marchandises non périssables.',
    customNotes: 'Les tarifs peuvent varier selon la nature des produits.'
  });

  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    country: user?.country || WEST_AFRICAN_COUNTRIES[0].name,
    avatar: user?.avatar || `https://ui-avatars.com/api/?name=${user?.name}&background=random`
  });

  // Sync states with context
  React.useEffect(() => {
    if (company && company.pricingPolicy) {
      setPricingPolicy(company.pricingPolicy);
    }
  }, [company?.id]);

  // Auto-fix for companyId if missing but user owns a company
  React.useEffect(() => {
    const fixCompanyId = async () => {
      if (user && !user.companyId && user.role === 'transitaire') {
        const { data: ownedCompanies, error } = await supabase
          .from('companies')
          .select('id')
          .eq('owner_id', user.id)
          .limit(1);
        
        if (!error && ownedCompanies && ownedCompanies.length > 0) {
          const companyId = ownedCompanies[0].id;
          console.log("Auto-fixing companyId for transitaire:", companyId);
          await updateProfile({ companyId });
          addToast({
            title: "Profil synchronisé",
            content: "Votre compte a été associé à votre entreprise.",
            type: "system"
          });
        }
      }
    };
    fixCompanyId();
  }, [user?.id, user?.companyId]);

  React.useEffect(() => {
    if (user) {
      setProfileData({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        country: user.country || '',
        avatar: user.avatar || `https://ui-avatars.com/api/?name=${user.name}&background=random`
      });
    }
  }, [user?.id]);

  const plans = [
    {
      id: 'starter',
      name: 'Starter',
      price: '0 FCFA',
      period: '15 jours',
      description: 'Idéal pour tester la plateforme et débuter votre activité.',
      features: [
        '50 colis / mois',
        'Gestion commandes basique',
        'Tous types de transport',
        '1 pays desservi',
        'Stats essentielles',
        '3 membres d\'équipe',
        '20 SMS inclus',
        'Support Email (48h)'
      ],
      color: 'bg-slate-100',
      textColor: 'text-slate-900',
      buttonColor: 'bg-slate-900',
      icon: <Zap size={24} className="text-slate-600" />
    },
    {
      id: 'pro',
      name: 'Pro',
      price: '14 500 FCFA',
      period: 'par mois',
      description: 'Pour les transitaires en pleine croissance.',
      features: [
        'Colis illimités',
        'Gestion commandes avancée',
        'Pays illimités',
        'Stats & Reporting complets',
        '15 membres d\'équipe',
        '500 SMS inclus',
        'Badge "Vérifié"',
        'Support Chat (24h)'
      ],
      color: 'bg-blue-600',
      textColor: 'text-white',
      buttonColor: 'bg-white text-blue-600',
      icon: <Rocket size={24} className="text-white" />,
      popular: true
    }
  ];

  const handleSubscribe = (planId: string) => {
    navigate(`/transitaire/payment?plan=${planId}`);
  };

  const handleProfileSave = async () => {
    setIsSaving(true);
    try {
      await updateProfile({
        name: profileData.name,
        email: profileData.email,
        phone: profileData.phone,
        country: profileData.country,
        avatar: profileData.avatar
      });
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error(error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    
    setIsSaving(true);
    try {
      const publicUrl = await uploadFile('avatars', `avatar-${user.id}-${Date.now()}`, file);
      setProfileData(prev => ({ ...prev, avatar: publicUrl }));
      await updateProfile({ avatar: publicUrl });
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error("Avatar upload error:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSave = async () => {
    if (activeTab === 'general') {
      await handleProfileSave();
    } else if (activeTab === 'pricing') {
      if (!user?.companyId) return;
      setIsSaving(true);
      try {
        await updateCompany(user.companyId, {
          pricingPolicy: pricingPolicy
        });
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 3000);
      } catch (error) {
        console.error(error);
      } finally {
        setIsSaving(false);
      }
    } else {
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    }
  };

  const handleDeleteClick = (member: any) => {
    setMemberToDelete(member);
    setShowDeleteModal(true);
  };

  const handleAddPricingTier = () => {
    const newTier = {
      id: Date.now().toString(),
      name: 'Nouveau palier',
      minRange: 0,
      maxRange: 0,
      discountPercentage: 0,
      description: ''
    };
    setPricingPolicy({ ...pricingPolicy, tiers: [...pricingPolicy.tiers, newTier] });
  };

  const handleRemovePricingTier = (id: string) => {
    setPricingPolicy({
      ...pricingPolicy,
      tiers: pricingPolicy.tiers.filter((t: any) => t.id !== id)
    });
  };

  const handleUpdateTier = (id: string, field: string, value: any) => {
    setPricingPolicy({
      ...pricingPolicy,
      tiers: pricingPolicy.tiers.map((t: any) => t.id === id ? { ...t, [field]: value } : t)
    });
  };

  const handleAddExtraFee = () => {
    const newFee = {
      id: Date.now().toString(),
      name: 'Nouveau frais',
      amount: 0,
      type: 'fixed',
      description: ''
    };
    setPricingPolicy({ ...pricingPolicy, extraFees: [...pricingPolicy.extraFees, newFee] });
  };

  const handleRemoveExtraFee = (id: string) => {
    setPricingPolicy({
      ...pricingPolicy,
      extraFees: pricingPolicy.extraFees.filter((f: any) => f.id !== id)
    });
  };

  const handleUpdateFee = (id: string, field: string, value: any) => {
    setPricingPolicy({
      ...pricingPolicy,
      extraFees: pricingPolicy.extraFees.map((f: any) => f.id === id ? { ...f, [field]: value } : f)
    });
  };

  const tabs = [
    { id: 'general', label: 'Paramètres', icon: <Settings size={18} />, completed: !!(profileData.name && profileData.email) },
    { id: 'verification', label: 'Vérification', icon: <Shield size={18} />, completed: !!company?.verified },
    { id: 'team', label: 'Gestion d\'Équipe', icon: <Users size={18} />, completed: team.length > 0 },
    { id: 'pricing', label: 'Politique de Prix', icon: <DollarSign size={18} />, completed: pricingPolicy.tiers.length > 0 },
    { id: 'subscription', label: 'Abonnement', icon: <CreditCard size={18} />, completed: !!user?.subscription },
    { id: 'system', label: 'État Système', icon: <BarChart3 size={18} />, completed: true },
  ];

  return (
    <div className="min-h-screen bg-[#FDFEFE]">
      <TransitaireSidebar />
      <main className={cn(
        "p-4 lg:p-10 transition-all duration-300",
        sidebarCollapsed ? "lg:ml-24" : "lg:ml-72"
      )}>
        <div className="max-w-6xl mx-auto">
          {/* Streamlined Header */}
          <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-black text-apple-blue uppercase tracking-widest bg-blue-50 px-2 py-0.5 rounded">Console</span>
                <h1 className="text-[28px] font-bold text-slate-900 tracking-tight">Paramètres du Compte</h1>
              </div>
              <p className="text-slate-500 text-[14px]">Gérez vos paramètres administratifs et vos accès d'équipe.</p>
            </div>

            <div className="flex flex-wrap items-center gap-3 justify-start md:justify-end">
              <Link 
                to="/transitaire/shop"
                className="group px-4 py-2.5 bg-white border border-slate-100 rounded-[12px] font-bold text-slate-600 hover:bg-slate-50 transition-all shadow-sm flex items-center gap-2 text-[11px] uppercase tracking-widest whitespace-nowrap"
              >
                <Store size={16} className="text-apple-blue group-hover:scale-110 transition-transform" /> 
                Ma boutique publique
              </Link>
              
              <AnimatePresence>
                {showSuccess && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="bg-green-500 text-white px-4 py-2 rounded-full flex items-center gap-2 shadow-lg shadow-green-100 text-[11px] font-bold whitespace-nowrap"
                  >
                    <Check size={14} /> Enregistré
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </header>

          <div className="grid lg:grid-cols-12 gap-10">
            {/* Sub-Navigation Sidebar */}
            <aside className="lg:col-span-3 space-y-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={cn(
                    "w-full flex items-center justify-between p-3.5 rounded-[14px] text-[14px] font-semibold transition-all group",
                    activeTab === tab.id 
                    ? "bg-slate-900 text-white shadow-lg shadow-slate-100" 
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <span className={cn(
                      "transition-colors",
                      activeTab === tab.id ? "text-apple-blue" : "text-slate-400 group-hover:text-slate-600"
                    )}>
                      {tab.icon}
                    </span>
                    {tab.label}
                  </div>
                  {!tab.completed && (
                    <div className="w-2 h-2 bg-red-500 rounded-full" />
                  )}
                </button>
              ))}

              <div className="pt-8 px-4 space-y-8">
                {/* Profile Progress Card */}
                <div className="p-5 bg-white border border-slate-100 rounded-[24px] shadow-sm">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-[12px] font-bold text-slate-900 tracking-tight">Profil</h3>
                    <span className="text-apple-blue font-bold text-[12px]">{user?.profileProgress || 20}%</span>
                  </div>
                  <div className="w-full h-1 bg-slate-100 rounded-full overflow-hidden mb-4">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${user?.profileProgress || 20}%` }}
                      className="h-full bg-apple-blue"
                    />
                  </div>
                  <div className="space-y-2">
                    {[
                      { label: 'Identité KYC', done: company?.verified },
                      { label: 'Équipe', done: team.length > 0 },
                      { label: 'Abonnement', done: !!user?.subscription }
                    ].map((item, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <div className={`w-3 h-3 rounded-full flex items-center justify-center ${item.done ? 'bg-green-100 text-green-600' : 'bg-slate-100 text-slate-300'}`}>
                          <Check size={8} />
                        </div>
                        <span className={`text-[11px] font-medium ${item.done ? 'text-slate-900' : 'text-slate-400'}`}>{item.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-5 bg-slate-50 border border-slate-100 rounded-[24px]">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Compte {user?.subscription || 'Starter'}</p>
                  <p className="text-[12px] text-slate-500 font-medium leading-relaxed mb-4">
                    Gérez vos paramètres administratifs privés ici.
                  </p>
                  <div className="space-y-4 pt-4 border-t border-slate-200">
                    <div className="flex justify-between items-center">
                      <span className="text-[11px] font-medium text-slate-500">Membres</span>
                      <span className="text-[12px] font-bold text-slate-900">{team.length}</span>
                    </div>
                  </div>
                </div>
              </div>
            </aside>

            {/* Main Content Area */}
            <div className="lg:col-span-9">
              <AnimatePresence mode="wait">
              {activeTab === 'general' && (
                <motion.div
                  key="general"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-8"
                >
                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-[16px] flex items-start gap-4 mb-2">
                       <div className="p-2 bg-white rounded-xl text-slate-500 shadow-sm shrink-0">
                          <Shield size={16} />
                       </div>
                       <div>
                          <p className="text-[14px] font-bold text-slate-900 mb-1">Informations du Compte</p>
                          <p className="text-[12px] text-slate-500 leading-relaxed font-medium">
                             Gérez vos informations personnelles et les paramètres de sécurité de votre accès.
                          </p>
                       </div>
                    </div>

                  <div className="apple-card">
                    <h3 className="text-[16px] font-medium text-slate-900 tracking-tight mb-8 flex items-center gap-2.5">
                      <Settings className="text-apple-blue" size={18} /> Profil & Paramètres Généraux
                    </h3>

                    <div className="flex flex-col md:flex-row items-center gap-8 mb-10">
                      <div className="relative group">
                        <div className="w-32 h-32 bg-slate-100 rounded-[32px] overflow-hidden border-4 border-white shadow-xl">
                          <img src={profileData.avatar} alt="Avatar" className="w-full h-full object-cover" />
                        </div>
                        <button 
                          onClick={handleAvatarChange}
                          className="absolute -bottom-2 -right-2 p-3 bg-apple-blue text-white rounded-[14px] shadow-lg hover:scale-110 transition-transform"
                        >
                          <Camera size={18} />
                        </button>
                      </div>
                      <div className="text-center md:text-left">
                        <h4 className="text-[18px] font-bold text-slate-900 mb-1">{profileData.name}</h4>
                        <p className="text-[14px] text-slate-500 mb-4">{profileData.email}</p>
                        <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 text-apple-blue rounded-full text-[10px] font-bold uppercase tracking-widest">
                          {user?.role}
                        </div>
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-400 uppercase tracking-widest mb-1.5">Nom complet</label>
                        <input 
                          type="text" 
                          value={profileData.name} 
                          onChange={(e) => setProfileData({...profileData, name: e.target.value})}
                          className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-[14px] focus:ring-2 focus:ring-apple-blue transition-all font-medium text-slate-900 text-[15px]" 
                          placeholder="Votre nom"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-400 uppercase tracking-widest mb-1.5">Email</label>
                        <input 
                          type="email" 
                          value={profileData.email} 
                          onChange={(e) => setProfileData({...profileData, email: e.target.value})}
                          className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-[14px] focus:ring-2 focus:ring-apple-blue transition-all font-medium text-slate-900 text-[15px]" 
                          placeholder="votre@email.com"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-400 uppercase tracking-widest mb-1.5">Téléphone</label>
                        <input 
                          type="text" 
                          value={profileData.phone} 
                          onChange={(e) => setProfileData({...profileData, phone: e.target.value})}
                          className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-[14px] focus:ring-2 focus:ring-apple-blue transition-all font-medium text-slate-900 text-[15px]" 
                          placeholder="+221 ..."
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-400 uppercase tracking-widest mb-1.5">Pays</label>
                        <select 
                          value={profileData.country}
                          onChange={(e) => setProfileData({...profileData, country: e.target.value})}
                          className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-[14px] focus:ring-2 focus:ring-apple-blue transition-all font-medium appearance-none text-[15px]"
                        >
                          {WEST_AFRICAN_COUNTRIES.map(c => (
                            <option key={c.code} value={c.name}>{c.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="apple-card bg-orange-50/30 border-orange-100/50">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-white rounded-[16px] shadow-sm flex items-center justify-center text-orange-500 shrink-0">
                        <Shield size={24} />
                      </div>
                      <div>
                        <h4 className="text-[16px] font-bold text-slate-900 mb-1">Sécurité & Connexion</h4>
                        <p className="text-[14px] text-slate-500 font-normal leading-relaxed mb-4">Votre mot de passe doit respecter les normes de sécurité élevées pour protéger votre entreprise.</p>
                        <button 
                          onClick={() => setActiveTab('verification')}
                          className="text-[13px] font-bold text-apple-blue hover:underline uppercase tracking-wide"
                        >
                          Vérifier mon identité →
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Danger Zone */}
                  <div className="apple-card bg-red-50/30 border-red-100/50 mt-8">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-white rounded-[16px] shadow-sm flex items-center justify-center text-red-500 shrink-0">
                        <Trash2 size={24} />
                      </div>
                      <div>
                        <h4 className="text-[16px] font-bold text-slate-900 mb-1">Zone de danger</h4>
                        <p className="text-[14px] text-slate-500 font-normal leading-relaxed mb-4">La suppression de votre compte est irréversible. Toutes les données de votre entreprise, vos commandes et vos historiques seront définitivement effacés.</p>
                        <button 
                          onClick={() => setShowDeleteAccountModal(true)}
                          className="px-5 py-2.5 bg-white border border-red-100 text-red-500 rounded-xl text-[12px] font-bold uppercase tracking-widest hover:bg-red-50 transition-all shadow-sm"
                        >
                          Supprimer mon compte transitaire
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
              {activeTab === 'verification' && (
              <div className="space-y-8">
                <div className="apple-card !p-8 !rounded-[28px] bg-slate-900 border-none text-white relative overflow-hidden">
                  <div className="relative z-10 max-w-xl">
                    <h3 className="text-[20px] font-bold mb-2">Vérification de l'identité</h3>
                    <p className="text-white/60 text-[14px] mb-6 font-medium">Pour assurer la sécurité de nos utilisateurs, nous vérifions l'identité de tous les transitaires. La vérification est obligatoire pour apparaître en haut des résultats de recherche.</p>
                    <div className="flex items-center gap-3 py-2 px-4 bg-white/10 rounded-full w-fit">
                      {Object.values(verificationDocs).every((doc: any) => doc.status === 'verified') ? (
                        <>
                          <div className="w-2 h-2 bg-green-400 rounded-full" />
                          <span className="text-[12px] font-bold uppercase tracking-widest">Profil Validé</span>
                        </>
                      ) : Object.values(verificationDocs).some((doc: any) => doc.status === 'rejected') ? (
                        <>
                          <div className="w-2 h-2 bg-red-400 rounded-full animate-pulse" />
                          <span className="text-[12px] font-bold uppercase tracking-widest text-red-200">Action Requise - Rejeté</span>
                        </>
                      ) : Object.values(verificationDocs).some((doc: any) => doc.status === 'pending') ? (
                        <>
                          <div className="w-2 h-2 bg-orange-400 rounded-full animate-pulse" />
                          <span className="text-[12px] font-bold uppercase tracking-widest">En attente de validation</span>
                        </>
                      ) : (
                        <>
                          <div className="w-2 h-2 bg-slate-400 rounded-full" />
                          <span className="text-[12px] font-bold uppercase tracking-widest text-white/60">Vérification non démarrée</span>
                        </>
                      )}
                    </div>
                  </div>
                  <Shield size={180} className="absolute -right-10 -bottom-10 text-white/5 rotate-12" />
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div className="apple-card !p-8 !rounded-[28px]">
                    <h3 className="text-[16px] font-bold text-slate-900 mb-6">Documents de l'entreprise</h3>
                    <div className="space-y-6">
                      {/* Pièce d'Identité */}
                      <div 
                        onClick={() => document.getElementById('idCard-upload')?.click()}
                        className={cn(
                          "flex items-start justify-between p-4 rounded-[20px] transition-all cursor-pointer border border-transparent",
                          verificationDocs.idCard.status === 'verified' ? "bg-green-50/50" : 
                          verificationDocs.idCard.status === 'rejected' ? "bg-red-50/50 border-red-100" : "hover:bg-slate-50 hover:border-slate-100"
                        )}
                      >
                        <div className="flex gap-4">
                          <div className={cn(
                            "w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0",
                            verificationDocs.idCard.status === 'verified' ? "bg-green-100 text-green-600" : 
                            verificationDocs.idCard.status === 'rejected' ? "bg-red-100 text-red-600" : "bg-slate-100 text-slate-400"
                          )}>
                            <Shield size={20} />
                          </div>
                          <div className="flex-1">
                            <p className="text-[14px] font-bold text-slate-900">Pièce d'Identité</p>
                            <p className="text-[12px] text-slate-500 font-medium">CNI ou Passeport en cours de validité</p>
                            <div className="flex flex-col gap-1.5 mt-2">
                              <div className="flex items-center gap-2">
                                {verificationDocs.idCard.status === 'verified' ? (
                                  <span className="text-[10px] font-black text-green-600 uppercase tracking-widest px-2 py-0.5 bg-green-100 rounded-full border border-green-200">Validé</span>
                                ) : verificationDocs.idCard.status === 'pending' ? (
                                  <span className="text-[10px] font-black text-orange-600 uppercase tracking-widest px-2 py-0.5 bg-orange-100 rounded-full border border-orange-200">En attente</span>
                                ) : verificationDocs.idCard.status === 'rejected' ? (
                                  <span className="text-[10px] font-black text-red-600 uppercase tracking-widest px-2 py-0.5 bg-red-100 rounded-full border border-red-200">Rejeté</span>
                                ) : (
                                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2 py-0.5 bg-slate-100 rounded-full border border-slate-200">Non soumis</span>
                                )}
                                {uploadingDoc === 'idCard' && <Loader2 size={12} className="animate-spin text-apple-blue" />}
                              </div>
                              
                              {verificationDocs.idCard.status === 'rejected' && verificationDocs.idCard.reason && (
                                <p className="text-[11px] text-red-500 font-semibold bg-red-50 p-2 rounded-lg border border-red-100 mt-1">
                                  Note: {verificationDocs.idCard.reason}
                                </p>
                              )}
                              
                              {(verificationDocs.idCard.status === 'verified' || verificationDocs.idCard.status === 'rejected') && verificationDocs.idCard.date && (
                                <p className="text-[10px] text-slate-400 font-medium italic">Décision du {verificationDocs.idCard.date}</p>
                              )}
                            </div>
                          </div>
                        </div>
                        {verificationDocs.idCard.status === 'verified' ? <CheckCircle2 size={20} className="text-green-500" /> : verificationDocs.idCard.status === 'rejected' ? <AlertTriangle size={20} className="text-red-500 animate-pulse" /> : <ChevronRight size={20} className="text-slate-300" />}
                        <input 
                          type="file" 
                          id="idCard-upload" 
                          className="hidden" 
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleDocUpload('idCard', file);
                          }}
                        />
                      </div>

                      {/* RCCM */}
                      <div 
                        onClick={() => document.getElementById('rccm-upload')?.click()}
                        className={cn(
                          "flex items-start justify-between p-4 rounded-[20px] transition-all cursor-pointer border border-transparent",
                          verificationDocs.rccm.status === 'verified' ? "bg-green-50/50" : 
                          verificationDocs.rccm.status === 'rejected' ? "bg-red-50/50 border-red-100" : "hover:bg-slate-50 hover:border-slate-100"
                        )}
                      >
                        <div className="flex gap-4">
                          <div className={cn(
                            "w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0",
                            verificationDocs.rccm.status === 'verified' ? "bg-green-100 text-green-600" : 
                            verificationDocs.rccm.status === 'rejected' ? "bg-red-100 text-red-600" : "bg-slate-100 text-slate-400"
                          )}>
                            <FileText size={20} />
                          </div>
                          <div className="flex-1">
                            <p className="text-[14px] font-bold text-slate-900">Registre du Commerce (RCCM)</p>
                            <p className="text-[12px] text-slate-500 font-medium">Extrait de moins de 3 mois</p>
                            <div className="flex flex-col gap-1.5 mt-2">
                              <div className="flex items-center gap-2">
                                {verificationDocs.rccm.status === 'verified' ? (
                                  <span className="text-[10px] font-black text-green-600 uppercase tracking-widest px-2 py-0.5 bg-green-100 rounded-full border border-green-200">Validé</span>
                                ) : verificationDocs.rccm.status === 'pending' ? (
                                  <span className="text-[10px] font-black text-orange-600 uppercase tracking-widest px-2 py-0.5 bg-orange-100 rounded-full border border-orange-200">En attente</span>
                                ) : verificationDocs.rccm.status === 'rejected' ? (
                                  <span className="text-[10px] font-black text-red-600 uppercase tracking-widest px-2 py-0.5 bg-red-100 rounded-full border border-red-200">Rejeté</span>
                                ) : (
                                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2 py-0.5 bg-slate-100 rounded-full border border-slate-200">Non soumis</span>
                                )}
                                {uploadingDoc === 'rccm' && <Loader2 size={12} className="animate-spin text-apple-blue" />}
                              </div>

                              {verificationDocs.rccm.status === 'rejected' && verificationDocs.rccm.reason && (
                                <p className="text-[11px] text-red-500 font-semibold bg-red-50 p-2 rounded-lg border border-red-100 mt-1">
                                  Note: {verificationDocs.rccm.reason}
                                </p>
                              )}

                              {(verificationDocs.rccm.status === 'verified' || verificationDocs.rccm.status === 'rejected') && verificationDocs.rccm.date && (
                                <p className="text-[10px] text-slate-400 font-medium italic">Décision du {verificationDocs.rccm.date}</p>
                              )}
                            </div>
                          </div>
                        </div>
                        {verificationDocs.rccm.status === 'verified' ? <CheckCircle2 size={20} className="text-green-500" /> : verificationDocs.rccm.status === 'rejected' ? <AlertTriangle size={20} className="text-red-500 animate-pulse" /> : <ChevronRight size={20} className="text-slate-300" />}
                        <input 
                          type="file" 
                          id="rccm-upload" 
                          className="hidden" 
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleDocUpload('rccm', file);
                          }}
                        />
                      </div>

                      {/* NIMEA / NIF */}
                      <div 
                        onClick={() => document.getElementById('nimea-upload')?.click()}
                        className={cn(
                          "flex items-start justify-between p-4 rounded-[20px] transition-all cursor-pointer border border-transparent",
                          verificationDocs.nimea.status === 'verified' ? "bg-green-50/50" : 
                          verificationDocs.nimea.status === 'rejected' ? "bg-red-50/50 border-red-100" : "hover:bg-slate-50 hover:border-slate-100"
                        )}
                      >
                        <div className="flex gap-4">
                          <div className={cn(
                            "w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0",
                            verificationDocs.nimea.status === 'verified' ? "bg-green-100 text-green-600" : 
                            verificationDocs.nimea.status === 'rejected' ? "bg-red-100 text-red-600" : "bg-slate-100 text-slate-400"
                          )}>
                            <FileText size={20} />
                          </div>
                          <div className="flex-1">
                            <p className="text-[14px] font-bold text-slate-900">NIMEA / NIF</p>
                            <p className="text-[12px] text-slate-500 font-medium">Numéro d'identification fiscale</p>
                            <div className="flex flex-col gap-1.5 mt-2">
                              <div className="flex items-center gap-2">
                                {verificationDocs.nimea.status === 'verified' ? (
                                  <span className="text-[10px] font-black text-green-600 uppercase tracking-widest px-2 py-0.5 bg-green-100 rounded-full border border-green-200">Validé</span>
                                ) : verificationDocs.nimea.status === 'pending' ? (
                                  <span className="text-[10px] font-black text-orange-600 uppercase tracking-widest px-2 py-0.5 bg-orange-100 rounded-full border border-orange-200">En attente</span>
                                ) : verificationDocs.nimea.status === 'rejected' ? (
                                  <span className="text-[10px] font-black text-red-600 uppercase tracking-widest px-2 py-0.5 bg-red-100 rounded-full border border-red-200">Rejeté</span>
                                ) : (
                                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2 py-0.5 bg-slate-100 rounded-full border border-slate-200">Non soumis</span>
                                )}
                                {uploadingDoc === 'nimea' && <Loader2 size={12} className="animate-spin text-apple-blue" />}
                              </div>

                              {verificationDocs.nimea.status === 'rejected' && verificationDocs.nimea.reason && (
                                <p className="text-[11px] text-red-500 font-semibold bg-red-50 p-2 rounded-lg border border-red-100 mt-1">
                                  Note: {verificationDocs.nimea.reason}
                                </p>
                              )}

                              {(verificationDocs.nimea.status === 'verified' || verificationDocs.nimea.status === 'rejected') && verificationDocs.nimea.date && (
                                <p className="text-[10px] text-slate-400 font-medium italic">Décision du {verificationDocs.nimea.date}</p>
                              )}
                            </div>
                          </div>
                        </div>
                        {verificationDocs.nimea.status === 'verified' ? <CheckCircle2 size={20} className="text-green-500" /> : verificationDocs.nimea.status === 'rejected' ? <AlertTriangle size={20} className="text-red-500 animate-pulse" /> : <ChevronRight size={20} className="text-slate-300" />}
                        <input 
                          type="file" 
                          id="nimea-upload" 
                          className="hidden" 
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleDocUpload('nimea', file);
                          }}
                        />
                      </div>

                      {/* Agrément Douanier */}
                      <div 
                        onClick={() => document.getElementById('agrement-upload')?.click()}
                        className={cn(
                          "flex items-start justify-between p-4 rounded-[20px] transition-all cursor-pointer border border-transparent",
                          verificationDocs.agrement.status === 'verified' ? "bg-green-50/50" : 
                          verificationDocs.agrement.status === 'rejected' ? "bg-red-50/50 border-red-100" : "hover:bg-slate-50 hover:border-slate-100"
                        )}
                      >
                        <div className="flex gap-4">
                          <div className={cn(
                            "w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0",
                            verificationDocs.agrement.status === 'verified' ? "bg-green-100 text-green-600" : 
                            verificationDocs.agrement.status === 'rejected' ? "bg-red-100 text-red-600" : "bg-slate-100 text-slate-400"
                          )}>
                            <Shield size={20} />
                          </div>
                          <div className="flex-1">
                            <p className="text-[14px] font-bold text-slate-900">Agrément Douanier</p>
                            <p className="text-[12px] text-slate-500 font-medium">Copie certifiée de l'agrément en douane</p>
                            <div className="flex flex-col gap-1.5 mt-2">
                              <div className="flex items-center gap-2">
                                {verificationDocs.agrement.status === 'verified' ? (
                                  <span className="text-[10px] font-black text-green-600 uppercase tracking-widest px-2 py-0.5 bg-green-100 rounded-full border border-green-200">Validé</span>
                                ) : verificationDocs.agrement.status === 'pending' ? (
                                  <span className="text-[10px] font-black text-orange-600 uppercase tracking-widest px-2 py-0.5 bg-orange-100 rounded-full border border-orange-200">En attente</span>
                                ) : verificationDocs.agrement.status === 'rejected' ? (
                                  <span className="text-[10px] font-black text-red-600 uppercase tracking-widest px-2 py-0.5 bg-red-100 rounded-full border border-red-200">Rejeté</span>
                                ) : (
                                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2 py-0.5 bg-slate-100 rounded-full border border-slate-200">Non soumis</span>
                                )}
                                {uploadingDoc === 'agrement' && <Loader2 size={12} className="animate-spin text-apple-blue" />}
                              </div>

                              {verificationDocs.agrement.status === 'rejected' && verificationDocs.agrement.reason && (
                                <p className="text-[11px] text-red-500 font-semibold bg-red-50 p-2 rounded-lg border border-red-100 mt-1">
                                  Note: {verificationDocs.agrement.reason}
                                </p>
                              )}

                              {(verificationDocs.agrement.status === 'verified' || verificationDocs.agrement.status === 'rejected') && verificationDocs.agrement.date && (
                                <p className="text-[10px] text-slate-400 font-medium italic">Décision du {verificationDocs.agrement.date}</p>
                              )}
                            </div>
                          </div>
                        </div>
                        {verificationDocs.agrement.status === 'verified' ? <CheckCircle2 size={20} className="text-green-500" /> : verificationDocs.agrement.status === 'rejected' ? <AlertTriangle size={20} className="text-red-500 animate-pulse" /> : <ChevronRight size={20} className="text-slate-300" />}
                        <input 
                          type="file" 
                          id="agrement-upload" 
                          className="hidden" 
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleDocUpload('agrement', file);
                          }}
                        />
                      </div>

                      <div className="p-6 bg-slate-50 border border-dashed border-slate-200 rounded-[20px] text-center">
                        <Plus size={24} className="mx-auto text-slate-300 mb-2" />
                        <p className="text-[13px] font-bold text-slate-900">Ajouter un document</p>
                        <p className="text-[11px] text-slate-500 font-medium mt-1">PDF, JPG ou PNG (Max 5MB)</p>
                        <input type="file" className="hidden" id="doc-upload" />
                        <label htmlFor="doc-upload" className="mt-4 inline-block px-4 py-2 bg-white border border-slate-100 rounded-[10px] text-[11px] font-bold text-apple-blue uppercase tracking-widest cursor-pointer hover:bg-slate-50 shadow-sm transition-all">Parcourir</label>
                      </div>
                    </div>
                  </div>

                  <div className="apple-card !p-8 !rounded-[28px] border-apple-blue/10 bg-blue-50/20">
                    <h3 className="text-[16px] font-bold text-slate-900 mb-6 font-display">Pourquoi la vérification ?</h3>
                    <ul className="space-y-4">
                      {[
                        { title: "Badge de confiance", text: "Un badge bleu apparaîtra sur votre profil public." },
                        { title: "Priorité de recherche", text: "Vos services sont affichés en haut de liste." },
                        { title: "Paiements Simplifiés", text: "Accédez à de nouveaux modes de paiement." },
                        { title: "Support Dédié", text: "Une ligne directe vers notre équipe juridique." }
                      ].map((item, i) => (
                        <li key={i} className="flex gap-3">
                          <div className="w-5 h-5 rounded-full bg-apple-blue text-white flex items-center justify-center shrink-0 mt-0.5">
                            <Check size={12} />
                          </div>
                          <div>
                            <p className="text-[14px] font-bold text-slate-900 mb-0.5">{item.title}</p>
                            <p className="text-[12px] text-slate-500 font-medium">{item.text}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
              {activeTab === 'pricing' && (
                <motion.div
                  key="pricing"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-8"
                >
                  {/* Pricing Tiers */}
                  <div className="apple-card">
                    <div className="flex justify-between items-center mb-6">
                      <h3 className="text-[16px] font-medium text-slate-900 tracking-tight flex items-center gap-2.5">
                        <BarChart3 className="text-apple-blue" size={18} /> Paliers de Remises (Volume)
                      </h3>
                      <button 
                        onClick={handleAddPricingTier}
                        className="p-2 bg-blue-50 text-apple-blue rounded-[10px] hover:bg-apple-blue hover:text-white transition-all shadow-sm"
                      >
                        <Plus size={16} />
                      </button>
                    </div>

                    <div className="space-y-4">
                      {pricingPolicy.tiers.map((tier: any) => (
                        <div key={tier.id} className="p-4 rounded-[20px] bg-slate-50 border border-slate-100 relative group">
                          <button 
                            onClick={() => handleRemovePricingTier(tier.id)}
                            className="absolute top-2 right-2 p-1.5 bg-white text-slate-400 rounded-full opacity-0 group-hover:opacity-100 hover:text-red-500 transition-all shadow-sm"
                          >
                            <Trash2 size={12} />
                          </button>
                          
                          <div className="grid md:grid-cols-4 gap-4">
                            <div className="md:col-span-2">
                              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Nom du palier</label>
                              <input 
                                type="text"
                                value={tier.name}
                                onChange={(e) => handleUpdateTier(tier.id, 'name', e.target.value)}
                                className="w-full px-4 py-2 bg-white border-none rounded-[12px] focus:ring-1 focus:ring-apple-blue font-medium text-[14px]"
                                placeholder="ex: Client VIP"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Plage (kg/cbm)</label>
                              <div className="flex items-center gap-2">
                                <input 
                                  type="number"
                                  value={tier.minRange}
                                  onChange={(e) => handleUpdateTier(tier.id, 'minRange', Number(e.target.value))}
                                  className="w-16 px-2 py-2 bg-white border-none rounded-[12px] focus:ring-1 focus:ring-apple-blue text-center text-[13px]"
                                />
                                <span className="text-slate-400">-</span>
                                <input 
                                  type="number"
                                  value={tier.maxRange}
                                  onChange={(e) => handleUpdateTier(tier.id, 'maxRange', Number(e.target.value))}
                                  className="w-16 px-2 py-2 bg-white border-none rounded-[12px] focus:ring-1 focus:ring-apple-blue text-center text-[13px]"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Remise (%)</label>
                              <div className="flex items-center gap-2">
                                <input 
                                  type="number"
                                  value={tier.discountPercentage}
                                  onChange={(e) => handleUpdateTier(tier.id, 'discountPercentage', Number(e.target.value))}
                                  className="w-full px-4 py-2 bg-white border-none rounded-[12px] focus:ring-1 focus:ring-apple-blue text-center text-[13px] font-bold"
                                />
                                <span className="text-[12px] font-bold text-apple-blue">%</span>
                              </div>
                            </div>
                          </div>
                          <div className="mt-3">
                            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Description optionnelle</label>
                            <input 
                              type="text"
                              value={tier.description}
                              onChange={(e) => handleUpdateTier(tier.id, 'description', e.target.value)}
                              className="w-full px-4 py-2 bg-white border-none rounded-[12px] focus:ring-1 focus:ring-apple-blue font-medium text-[13px] text-slate-500"
                              placeholder="Décrivez les conditions de ce palier..."
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Extra Fees */}
                  <div className="apple-card">
                    <div className="flex justify-between items-center mb-6">
                      <h3 className="text-[16px] font-medium text-slate-900 tracking-tight flex items-center gap-2.5">
                        <Zap className="text-apple-blue" size={18} /> Frais Supplémentaires & Options
                      </h3>
                      <button 
                        onClick={handleAddExtraFee}
                        className="p-2 bg-blue-50 text-apple-blue rounded-[10px] hover:bg-apple-blue hover:text-white transition-all shadow-sm"
                      >
                        <Plus size={16} />
                      </button>
                    </div>

                    <div className="space-y-4">
                      {pricingPolicy.extraFees.map((fee: any) => (
                        <div key={fee.id} className="p-4 rounded-[20px] bg-slate-50 border border-slate-100 relative group">
                          <button 
                            onClick={() => handleRemoveExtraFee(fee.id)}
                            className="absolute top-2 right-2 p-1.5 bg-white text-slate-400 rounded-full opacity-0 group-hover:opacity-100 hover:text-red-500 transition-all shadow-sm"
                          >
                            <Trash2 size={12} />
                          </button>
                          
                          <div className="grid md:grid-cols-4 gap-4">
                            <div className="md:col-span-2">
                              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Nom du frais / Option</label>
                              <input 
                                type="text"
                                value={fee.name}
                                onChange={(e) => handleUpdateFee(fee.id, 'name', e.target.value)}
                                className="w-full px-4 py-2 bg-white border-none rounded-[12px] focus:ring-1 focus:ring-apple-blue font-medium text-[14px]"
                                placeholder="ex: Emballage fragile"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Montant</label>
                              <input 
                                type="number"
                                value={fee.amount}
                                onChange={(e) => handleUpdateFee(fee.id, 'amount', Number(e.target.value))}
                                className="w-full px-4 py-2 bg-white border-none rounded-[12px] focus:ring-1 focus:ring-apple-blue text-center text-[13px] font-bold"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Type</label>
                              <select 
                                value={fee.type}
                                onChange={(e) => handleUpdateFee(fee.id, 'type', e.target.value)}
                                className="w-full px-4 py-2.5 bg-white border-none rounded-[12px] focus:ring-1 focus:ring-apple-blue text-[13px] font-bold appearance-none"
                              >
                                <option value="fixed">Fixe (FCFA)</option>
                                <option value="percentage">Pourcentage (%)</option>
                              </select>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Insurance & Notes */}
                  <div className="grid md:grid-cols-2 gap-8">
                    <div className="apple-card">
                      <h3 className="text-[16px] font-medium text-slate-900 tracking-tight mb-6 flex items-center gap-2.5">
                        <Shield className="text-apple-blue" size={18} /> Politique d'Assurance
                      </h3>
                      <textarea 
                        rows={4}
                        value={pricingPolicy.insuranceRules}
                        onChange={(e) => setPricingPolicy({...pricingPolicy, insuranceRules: e.target.value})}
                        className="w-full px-5 py-4 bg-slate-50 border-none rounded-[20px] focus:ring-2 focus:ring-apple-blue transition-all font-medium text-slate-600 leading-relaxed text-[14px] resize-none"
                        placeholder="Détaillez vos conditions d'assurance..."
                      />
                    </div>
                    <div className="apple-card">
                      <h3 className="text-[16px] font-medium text-slate-900 tracking-tight mb-6 flex items-center gap-2.5">
                        <FileText className="text-apple-blue" size={18} /> Notes Additionnelles
                      </h3>
                      <textarea 
                        rows={4}
                        value={pricingPolicy.customNotes}
                        onChange={(e) => setPricingPolicy({...pricingPolicy, customNotes: e.target.value})}
                        className="w-full px-5 py-4 bg-slate-50 border-none rounded-[20px] focus:ring-2 focus:ring-apple-blue transition-all font-medium text-slate-600 leading-relaxed text-[14px] resize-none"
                        placeholder="Autres informations tarifaires..."
                      />
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'team' && (
                <motion.div
                  key="team"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  {/* Warning if no company associated */}
                  {!user?.companyId && (
                    <div className="p-6 bg-amber-50 border border-amber-100 rounded-[24px] flex items-start gap-4">
                      <div className="p-3 bg-white rounded-2xl text-amber-500 shadow-sm shrink-0">
                        <AlertTriangle size={20} />
                      </div>
                      <div>
                        <h4 className="text-[15px] font-bold text-slate-900 mb-1">Entreprise non configurée</h4>
                        <p className="text-[13px] text-slate-600 leading-relaxed mb-4">
                          Votre compte n'est pas encore associé à une entreprise. Pour ajouter des membres à votre équipe, vous devez d'abord créer ou lier votre profil d'entreprise.
                        </p>
                        <button 
                          onClick={() => navigate('/register/transitaire')}
                          className="px-4 py-2 bg-slate-900 text-white rounded-xl text-[11px] font-bold uppercase tracking-widest hover:bg-slate-800 transition-all"
                        >
                          Finaliser ma configuration →
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Team Search & Add */}
                  <div className="flex flex-col md:flex-row gap-4">
                    <div className="relative flex-1">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                      <input 
                        type="text"
                        placeholder="Rechercher un membre..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-12 pr-4 py-3 bg-white rounded-[16px] border border-slate-100 focus:ring-2 focus:ring-apple-blue transition-all text-[13px] font-medium"
                      />
                    </div>
                    <button 
                      onClick={() => { setShowAddModal(true); setAddMemberStep(1); }}
                      className="apple-button-primary flex items-center justify-center gap-2.5 !py-3 !px-6 !text-[12px] !font-bold uppercase tracking-wider"
                    >
                      <Plus size={18} /> Ajouter un membre
                    </button>
                  </div>

                  {/* Team Management Section */}
                  <div className="apple-card">
                    <h3 className="text-[16px] font-medium text-slate-900 tracking-tight mb-6 flex items-center gap-2.5">
                      <Users className="text-apple-blue" size={18} /> Gestion de l'Équipe
                    </h3>

                    <div className="space-y-2.5">
                      {filteredTeam.map((member) => (
                        <div key={member.id} className="p-3.5 rounded-[16px] border border-slate-50 bg-slate-50/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <img src={`https://ui-avatars.com/api/?name=${member.name}&background=random`} className="w-9 h-9 rounded-[10px]" alt="Avatar" />
                            <div>
                              <h4 className="font-semibold text-[13px] text-slate-900">{member.name}</h4>
                              <p className="text-[11px] text-slate-500 font-normal">{member.email}</p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-3">
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest ${getRoleColor(member.role)}`}>
                              {member.role}
                            </span>
                            <div className="flex items-center gap-2">
                              {member.status === 'pending' ? (
                                <div className="flex items-center gap-1.5 px-2 py-0.5 bg-orange-50 rounded-full">
                                  <div className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-pulse" />
                                  <span className="text-[10px] font-bold text-orange-600 uppercase tracking-widest">Invitation envoyée</span>
                                </div>
                              ) : (
                                <button 
                                  onClick={() => toggleStatus(member.id)}
                                  className="flex items-center gap-1.5 hover:opacity-70 transition-opacity"
                                >
                                  <div className={`w-1.5 h-1.5 rounded-full ${member.status === 'active' ? 'bg-green-500' : 'bg-slate-300'}`} />
                                  <span className="text-[11px] font-semibold text-slate-500 capitalize">{member.status}</span>
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {member.status === 'pending' && (
                              <button 
                                onClick={() => {
                                  const inviteLink = `${window.location.origin}/accept-invitation?token=${member.invitation_token}`;
                                  navigator.clipboard.writeText(inviteLink);
                                  addNotification({
                                    title: 'Lien copié',
                                    content: 'Lien d\'invitation copié dans le presse-papier.',
                                    type: 'system',
                                    timestamp: new Date().toISOString()
                                  });
                                }}
                                title="Copier le lien d'invitation"
                                className="p-2 bg-orange-50 text-orange-500 rounded-[8px] hover:bg-orange-100 transition-all shadow-sm"
                              >
                                <LinkIcon size={14} />
                              </button>
                            )}
                            <button 
                              onClick={() => handleEditClick(member)}
                              className="p-2 bg-white text-slate-400 rounded-[8px] hover:bg-blue-50 hover:text-apple-blue transition-all shadow-sm"
                            >
                              <Edit3 size={14} />
                            </button>
                            <button 
                              onClick={() => handleDeleteClick(member)}
                              className="p-2 bg-white text-slate-400 rounded-[8px] hover:bg-red-50 hover:text-red-500 transition-all shadow-sm"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'subscription' && (
                <motion.div
                  key="subscription"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-8"
                >
                  {/* Current Plan Info */}
                  <div className="apple-card bg-slate-900 text-white border-none !p-8 !rounded-[28px] relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-apple-blue/20 rounded-full -mr-32 -mt-32 blur-3xl" />
                    <div className="relative z-10">
                      <div className="flex items-center gap-4 mb-6">
                        <div className="w-12 h-12 bg-white/10 rounded-[14px] flex items-center justify-center text-apple-blue">
                          <Rocket size={24} />
                        </div>
                        <div>
                          <p className="text-[11px] font-bold text-white/50 uppercase tracking-widest">Forfait Actuel</p>
                          <h3 className="text-[20px] font-bold text-white tracking-tight">Plan Pro</h3>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-8">
                        <div>
                          <p className="text-[12px] font-semibold text-white/50 uppercase tracking-widest mb-1">Prochain paiement</p>
                          <p className="text-[16px] font-semibold text-white">12 Mai 2026</p>
                        </div>
                        <div>
                          <p className="text-[12px] font-semibold text-white/50 uppercase tracking-widest mb-1">Montant</p>
                          <p className="text-[16px] font-semibold text-white">14 500 FCFA</p>
                        </div>
                        <div>
                          <p className="text-[12px] font-semibold text-white/50 uppercase tracking-widest mb-1">Statut</p>
                          <span className="px-2 py-0.5 bg-green-500/20 text-green-400 rounded-full text-[11px] font-bold uppercase tracking-widest">Actif</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Plans Grid */}
                  <div className="grid md:grid-cols-2 gap-6">
                    {plans.map((plan) => (
                      <div 
                        key={plan.id}
                        className={cn(
                          "apple-card !p-6 !rounded-[24px] flex flex-col transition-all border-2",
                          user?.subscription === plan.id ? "border-apple-blue" : "border-transparent"
                        )}
                      >
                        <div className="flex items-center gap-3 mb-4">
                          <div className={cn("w-10 h-10 rounded-[12px] flex items-center justify-center", plan.id === 'pro' ? 'bg-blue-50 text-apple-blue' : 'bg-slate-50 text-slate-400')}>
                            {plan.icon}
                          </div>
                          <div>
                            <h4 className="font-semibold text-slate-900 text-[16px]">{plan.name}</h4>
                            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest">{plan.price}</p>
                          </div>
                        </div>
                        <p className="text-[13px] text-slate-500 font-normal mb-6 flex-1">{plan.description}</p>
                        <div className="space-y-2.5 mb-6">
                          {plan.features.slice(0, 4).map((f, i) => (
                            <div key={i} className="flex items-center gap-2">
                              <Check size={12} className="text-green-500" />
                              <span className="text-[12px] font-medium text-slate-700">{f}</span>
                            </div>
                          ))}
                        </div>
                        <button 
                          onClick={() => handleSubscribe(plan.id)}
                          className={cn(
                            "w-full py-2.5 rounded-[12px] font-bold text-[11px] uppercase tracking-widest transition-all",
                            user?.subscription === plan.id ? "bg-slate-100 text-slate-400 cursor-default" : "bg-slate-900 text-white hover:bg-apple-blue"
                          )}
                        >
                          {user?.subscription === plan.id ? 'Forfait actuel' : 'Changer'}
                        </button>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {activeTab === 'system' && (
                <motion.div
                  key="system"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-8"
                >
                  <div className="apple-card !p-8 !rounded-[32px]">
                    <div className="flex items-center gap-4 mb-8">
                      <div className={cn(
                        "w-12 h-12 rounded-[16px] flex items-center justify-center font-black",
                        supabaseStatus?.success ? "bg-green-50 text-green-500" : "bg-red-50 text-red-500"
                      )}>
                        {supabaseStatus?.success ? <CheckCircle2 size={24} /> : <AlertTriangle size={24} />}
                      </div>
                      <div>
                        <h3 className="text-[18px] font-bold text-slate-900 tracking-tight">Status de la Base de Données</h3>
                        <p className="text-[12px] text-slate-400 font-medium uppercase tracking-widest">Supabase Real-time Backend</p>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-4 bg-slate-50 rounded-[20px] border border-slate-100">
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Etat de Connexion</p>
                          <div className="flex items-center gap-2">
                            <div className={cn("w-2 h-2 rounded-full", supabaseStatus?.success ? "bg-green-500" : "bg-red-500")} />
                            <span className="text-[14px] font-bold text-slate-900">{supabaseStatus?.message || 'Vérification...'}</span>
                          </div>
                        </div>
                        <div className="p-4 bg-slate-50 rounded-[20px] border border-slate-100">
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Type de Configuration</p>
                          <span className="text-[14px] font-bold text-slate-900">
                            {supabaseStatus?.usingFallback ? 'Configuration par Défaut (Limité)' : 'Déploiement Client'}
                          </span>
                        </div>
                      </div>

                      <div className="p-6 bg-slate-900 rounded-[24px] text-white overflow-hidden relative">
                         <div className="relative z-10">
                            <h4 className="text-[15px] font-bold mb-2">Informations Techniques</h4>
                            <div className="space-y-3 opacity-80">
                               <div className="flex justify-between items-center text-[12px]">
                                  <span className="font-medium text-white/60">Version SDK</span>
                                  <span className="font-mono bg-white/10 px-2 py-0.5 rounded">v2.43.0</span>
                               </div>
                               <div className="flex justify-between items-center text-[12px]">
                                  <span className="font-medium text-white/60">Environnement</span>
                                  <span className="font-mono bg-white/10 px-2 py-0.5 rounded">Production</span>
                               </div>
                               <div className="flex justify-between items-center text-[12px]">
                                  <span className="font-medium text-white/60">Temps de Réponse</span>
                                  <span className="font-mono bg-white/10 px-2 py-0.5 rounded">Fast</span>
                               </div>
                            </div>
                         </div>
                         <div className="absolute top-0 right-0 p-4 opacity-20">
                            <Globe size={80} className="rotate-12 translate-x-4 -translate-y-4" />
                         </div>
                      </div>

                      {supabaseStatus && !supabaseStatus.success && (
                        <div className="p-6 bg-red-50 border border-red-100 rounded-[24px] flex items-start gap-4">
                          <div className="p-2 bg-white rounded-xl text-red-500 shadow-sm shrink-0">
                            <AlertCircle size={20} />
                          </div>
                          <div>
                            <p className="text-[14px] font-bold text-red-900 mb-1">Attention : Erreur de connexion</p>
                            <p className="text-[12px] text-red-700 leading-relaxed">
                              La base de données rencontre des difficultés à répondre. Cela peut être dû à des clés API invalides ou à des restrictions réseau.
                            </p>
                            <button className="mt-3 text-[11px] font-black text-red-500 uppercase tracking-widest hover:underline">Consulter la console →</button>
                          </div>
                        </div>
                      )}

                      {supabaseStatus?.usingFallback && (
                         <div className="p-6 bg-blue-50 border border-blue-100 rounded-[24px] flex items-start gap-4">
                            <div className="p-2 bg-white rounded-xl text-blue-500 shadow-sm shrink-0">
                               <Info size={20} />
                            </div>
                            <div>
                               <p className="text-[14px] font-bold text-blue-900 mb-1">Mode de Démonstration Actif</p>
                               <p className="text-[12px] text-blue-700 leading-relaxed font-medium">
                                  L'application utilise actuellement des clés de test génériques. Pour activer toutes les fonctionnalités et sécuriser vos données, veuillez configurer vos propres clés Supabase dans les paramètres du projet.
                                </p>
                            </div>
                         </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </main>
      {/* Modals Section */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md overflow-hidden">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-[40px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              {/* Header */}
              <div className="p-8 pb-4 border-b border-slate-50 flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <div className="w-10 h-10 bg-blue-50 text-apple-blue rounded-2xl flex items-center justify-center">
                      <Plus size={22} strokeWidth={2.5} />
                    </div>
                    <h3 className="text-[24px] font-bold text-slate-900 tracking-tight">Ajouter un membre</h3>
                  </div>
                  <div className="flex items-center gap-2 mb-2 ml-13">
                    <div className={cn("px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest", addMemberStep === 1 ? "bg-apple-blue text-white" : "bg-slate-100 text-slate-400")}>Étape 1</div>
                    <div className="w-4 h-px bg-slate-200" />
                    <div className={cn("px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest", addMemberStep === 2 ? "bg-apple-blue text-white" : "bg-slate-100 text-slate-400")}>Étape 2</div>
                  </div>
                  <p className="text-slate-500 font-medium text-[14px] ml-13">
                    {addMemberStep === 1 ? "Commencez par ses informations d'identification." : "Configurez sa localisation et ses permissions."}
                  </p>
                </div>
                <button onClick={() => { setShowAddModal(false); setAddMemberStep(1); }} className="p-2 hover:bg-slate-100 rounded-full transition-all text-slate-400">
                  <X size={24} />
                </button>
              </div>

              {/* Scrollable Content Area */}
              <form id="add-member-form" onSubmit={(e) => {
                e.preventDefault();
                if (addMemberStep === 1) setAddMemberStep(2);
                else handleAddMember(e);
              }} className="flex-1 flex flex-col min-h-0">
                {/* Scrollable Content */}
                <div className="flex-1 overflow-y-auto p-8 pt-6 custom-scrollbar">
                  <AnimatePresence mode="wait">
                    {addMemberStep === 1 ? (
                      <motion.div 
                        key="step1"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        className="space-y-6"
                      >
                        <label className="block">
                          <span className="text-[12px] font-bold text-slate-400 uppercase tracking-widest mb-3 ml-1 block">Nom complet du collaborateur</span>
                          <input 
                            type="text" required value={newMember.name} autoFocus
                            onChange={e => setNewMember({...newMember, name: e.target.value})}
                            className="w-full px-6 py-5 bg-slate-50 border-none rounded-[24px] focus:ring-2 focus:ring-apple-blue/20 transition-all text-[16px] font-bold placeholder:text-slate-300"
                            placeholder="Ex: Moussa Diop"
                          />
                        </label>
                        <label className="block">
                          <span className="text-[12px] font-bold text-slate-400 uppercase tracking-widest mb-3 ml-1 block">Adresse Email</span>
                          <div className="relative">
                            <Mail className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
                            <input 
                              type="email" required value={newMember.email}
                              onChange={e => setNewMember({...newMember, email: e.target.value})}
                              className="w-full pl-15 pr-6 py-5 bg-slate-50 border-none rounded-[24px] focus:ring-2 focus:ring-apple-blue/20 transition-all text-[16px] font-bold placeholder:text-slate-300"
                              placeholder="moussa@entreprise.com"
                            />
                          </div>
                          <p className="mt-3 text-[12px] text-slate-400 ml-1 font-medium italic">Un lien d'invitation sera envoyé à cette adresse.</p>
                        </label>
                      </motion.div>
                    ) : (
                      <motion.div 
                        key="step2"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="space-y-8"
                      >
                        <label className="block">
                          <span className="text-[12px] font-bold text-slate-400 uppercase tracking-widest mb-3 ml-1 block">Pays d'affectation</span>
                          <div className="relative">
                             <div className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300">
                                <MapPin size={20} />
                             </div>
                            <select 
                              required value={newMember.country}
                              onChange={e => setNewMember({...newMember, country: e.target.value})}
                              className="w-full pl-15 pr-6 py-5 bg-slate-50 border-none rounded-[24px] focus:ring-2 focus:ring-apple-blue/20 transition-all text-[16px] font-bold appearance-none cursor-pointer"
                            >
                              {WEST_AFRICAN_COUNTRIES.map(c => (
                                <option key={c.code} value={c.name}>{c.name}</option>
                              ))}
                            </select>
                            <div className="absolute right-6 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                              <ChevronDown size={20} />
                            </div>
                          </div>
                        </label>

                        <div>
                          <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest mb-4 ml-1 block">Rôle & Permissions</label>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {roles.map(role => (
                              <button
                                key={role} type="button"
                                onClick={() => setNewMember({...newMember, role})}
                                className={cn(
                                  "px-5 py-4 rounded-[22px] transition-all border-2 flex flex-col items-start gap-1 group relative",
                                  newMember.role === role 
                                    ? "bg-apple-blue border-apple-blue text-white shadow-xl shadow-blue-100" 
                                    : "bg-white border-slate-100 text-slate-600 hover:border-slate-200"
                                )}
                              >
                                <span className={cn("text-[13px] font-black uppercase tracking-wider", newMember.role === role ? "text-white" : "text-slate-900")}>{role}</span>
                                <span className={cn("text-[10px] font-medium leading-tight", newMember.role === role ? "text-white/80" : "text-slate-400")}>
                                  Accès aux fonctionnalités {role.toLowerCase()}
                                </span>
                                {newMember.role === role && (
                                  <div className="absolute top-4 right-4 text-white">
                                    <CheckCircle2 size={18} fill="currentColor" className="text-white" />
                                  </div>
                                )}
                              </button>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Footer inside form */}
                <div className="p-8 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-4">
                  {addMemberStep === 2 ? (
                    <button 
                      type="button"
                      onClick={() => setAddMemberStep(1)}
                      className="flex-1 py-4.5 px-6 rounded-[22px] font-bold text-[15px] text-slate-500 hover:bg-white transition-all flex items-center justify-center gap-2 border border-transparent hover:border-slate-100"
                    >
                      Précédent
                    </button>
                  ) : (
                    <button 
                      type="button"
                      onClick={() => { setShowAddModal(false); setAddMemberStep(1); }}
                      className="flex-1 py-4.5 px-6 rounded-[22px] font-bold text-[15px] text-slate-400 hover:text-slate-600 transition-all text-center"
                    >
                      Fermer
                    </button>
                  )}
                  
                  <button 
                    type="submit" 
                    disabled={isSaving}
                    className={cn(
                      "flex-[1.5] py-4.5 px-8 bg-slate-900 text-white rounded-[24px] font-bold shadow-2xl shadow-slate-200 hover:bg-black hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3",
                      isSaving && "opacity-70 cursor-not-allowed"
                    )}
                  >
                    {isSaving ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : addMemberStep === 1 ? (
                      <>Continuer <ArrowRight size={18} /></>
                    ) : (
                      <>Confirmer l'invitation <Plus size={18} /></>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {showEditModal && memberToEdit && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md overflow-hidden">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-[40px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-8 pb-4 border-b border-slate-50 flex justify-between items-start">
                <div>
                  <h3 className="text-[24px] font-bold text-slate-900 tracking-tight">Modifier le membre</h3>
                </div>
                <button onClick={() => setShowEditModal(false)} className="p-2 hover:bg-slate-50 rounded-full transition-all text-slate-400">
                  <X size={24} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-8 pt-6 space-y-6">
                <form id="edit-member-form" onSubmit={handleUpdateMember} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <label className="block">
                      <span className="text-[12px] font-bold text-slate-400 uppercase tracking-widest mb-2 block">Nom complet</span>
                      <input 
                        type="text" required value={memberToEdit.name}
                        onChange={e => setMemberToEdit({...memberToEdit, name: e.target.value})}
                        className="w-full px-5 py-4 bg-slate-50 border-none rounded-[20px] focus:ring-2 focus:ring-apple-blue/20 transition-all font-bold"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[12px] font-bold text-slate-400 uppercase tracking-widest mb-2 block">Email</span>
                      <input 
                        type="email" required value={memberToEdit.email}
                        onChange={e => setMemberToEdit({...memberToEdit, email: e.target.value})}
                        className="w-full px-5 py-4 bg-slate-50 border-none rounded-[20px] focus:ring-2 focus:ring-apple-blue/20 transition-all font-bold"
                      />
                    </label>
                  </div>

                  <div>
                    <label className="block">
                      <span className="text-[12px] font-bold text-slate-400 uppercase tracking-widest mb-2 block">Pays</span>
                      <select 
                        required value={memberToEdit.country}
                        onChange={e => setMemberToEdit({...memberToEdit, country: e.target.value})}
                        className="w-full px-5 py-4 bg-slate-50 border-none rounded-[20px] focus:ring-2 focus:ring-apple-blue/20 transition-all font-bold appearance-none cursor-pointer"
                      >
                        {WEST_AFRICAN_COUNTRIES.map(c => (
                          <option key={c.code} value={c.name}>{c.name}</option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div>
                    <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest mb-3 block">Rôle assigné</label>
                    <div className="grid grid-cols-2 gap-2">
                      {roles.map(role => (
                        <button
                          key={role} type="button"
                          onClick={() => setMemberToEdit({...memberToEdit, role})}
                          className={cn(
                            "px-4 py-3 rounded-[16px] text-[11px] font-black uppercase tracking-[0.1em] transition-all border-2 flex items-center justify-between",
                            memberToEdit.role === role ? "bg-apple-blue border-apple-blue text-white shadow-lg" : "bg-white border-slate-100 text-slate-400"
                          )}
                        >
                          {role}
                          {memberToEdit.role === role && <Check size={14} strokeWidth={3} />}
                        </button>
                      ))}
                    </div>
                  </div>
                </form>
              </div>

              <div className="p-8 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row gap-4">
                <button 
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="flex-1 py-4 px-6 rounded-[20px] font-bold text-[15px] text-slate-500 hover:bg-white transition-all"
                >
                  Annuler
                </button>
                <button form="edit-member-form" type="submit" className="flex-1 py-4 px-6 bg-slate-900 text-white rounded-[22px] font-bold shadow-xl hover:bg-black transition-all">
                  Enregistrer les modifications
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {showDeleteModal && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md overflow-hidden">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-[40px] shadow-2xl p-10 overflow-hidden text-center"
            >
              <div className="w-20 h-20 bg-red-50 text-red-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-inner">
                <Trash2 size={32} />
              </div>
              <h3 className="text-[26px] font-bold text-slate-900 mb-4 tracking-tight">Supprimer le membre ?</h3>
              <p className="text-slate-500 font-medium mb-8 leading-relaxed">
                Voulez-vous vraiment retirer <span className="text-slate-900 font-bold">{memberToDelete?.name}</span> de votre équipe ? Cette action est irréversible.
              </p>
              <div className="flex flex-col gap-3">
                <button 
                  onClick={confirmDelete} 
                  className="w-full py-4 bg-red-500 text-white rounded-[22px] font-bold hover:bg-red-600 transition-all shadow-lg shadow-red-200"
                >
                  Oui, supprimer définitivement
                </button>
                <button 
                  onClick={() => setShowDeleteModal(false)} 
                  className="w-full py-4 bg-slate-50 text-slate-500 rounded-[22px] font-bold hover:bg-slate-100 transition-all font-display"
                >
                  Conserver le membre
                </button>
              </div>
            </motion.div>
          </div>
        )}
        {showDeleteAccountModal && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md overflow-hidden">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-[40px] shadow-2xl p-10 overflow-hidden text-center"
            >
              <div className="w-20 h-20 bg-red-50 text-red-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-inner">
                <AlertTriangle size={32} />
              </div>
              <h3 className="text-[26px] font-bold text-slate-900 mb-4 tracking-tight">Supprimer votre compte ?</h3>
              <p className="text-slate-500 font-medium mb-8 leading-relaxed">
                Cette action supprimera définitivement votre profil et vos accès. Si vous êtes l'unique administrateur, votre boutique sera également supprimée.
                <br /><br />
                <span className="font-bold text-red-600 underline">Tapez "SUPPRIMER" pour confirmer</span>
              </p>
              
              <input 
                type="text"
                placeholder="SUPPRIMER"
                id="delete-account-confirm-input"
                className="w-full mb-6 px-4 py-3 bg-red-50 border border-red-100 rounded-xl text-center font-bold text-red-600 focus:ring-2 focus:ring-red-500 outline-none"
              />

              <div className="flex flex-col gap-3">
                <button 
                  onClick={() => {
                    const input = document.getElementById('delete-account-confirm-input') as HTMLInputElement;
                    if (input?.value === 'SUPPRIMER') {
                      handleDeleteAccount();
                    } else {
                      addToast({
                        title: "Validation",
                        content: "Veuillez taper SUPPRIMER pour confirmer.",
                        type: "system"
                      });
                    }
                  }}
                  className="w-full py-4 bg-red-500 text-white rounded-[22px] font-bold hover:bg-red-600 transition-all shadow-lg shadow-red-200"
                >
                  Oui, supprimer mon compte
                </button>
                <button 
                  onClick={() => setShowDeleteAccountModal(false)} 
                  className="w-full py-4 bg-slate-50 text-slate-500 rounded-[22px] font-bold hover:bg-slate-100 transition-all"
                >
                  Annuler
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
