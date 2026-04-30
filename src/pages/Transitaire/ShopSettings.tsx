import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Store, Camera, Image as ImageIcon, Globe, 
  Ship, Plane, Zap, ShieldCheck, Star, 
  Phone, Mail, MessageCircle, Eye, Save, 
  CheckCircle2, Plus, Layout, Info,
  MapPin, Clock, ToggleLeft, ToggleRight,
  ArrowRight, X, AlertTriangle, User,
  Settings as SettingsIcon, Rocket, DollarSign
} from 'lucide-react';
import { cn } from '../../lib/utils';
import TransitaireSidebar from '../../components/Transitaire/Sidebar';
import { useApp } from '../../context/AppContext';
import { uploadFile } from '../../lib/supabase';

export default function ShopSettings() {
  const { user, companies, updateCompany, sidebarCollapsed } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as any) || 'identity';
  
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  
  const company = companies.find(c => c.id === user?.companyId);

  const [shopData, setShopData] = useState({
    name: company?.name || "Sénégal Fret Express",
    slogan: company?.slogan || "Votre partenaire logistique fiable",
    description: company?.description || "Nous sommes spécialisés dans le transport aérien et maritime entre la Chine et l'Afrique. Avec plus de 10 ans d'expérience, nous garantissons la sécurité et la rapidité de vos envois.",
    status: company?.status || 'open',
    showPrice: company?.showPrice || 'full',
    showReviews: company?.showReviews ?? true,
    contact: {
      phone: company?.contact?.phone || '+221 33 800 00 00',
      whatsapp: company?.contact?.whatsapp || '+221 77 000 00 00',
      email: company?.contact?.email || 'contact@fret-express.sn'
    },
    services: {
      express: {
        active: company?.services.find(s => s.type === 'express')?.active ?? true,
        delay: company?.services.find(s => s.type === 'express')?.delay || '3-5 jours',
        pricePerUnit: company?.services.find(s => s.type === 'express')?.pricePerUnit || 9000,
        priceInfo: company?.services.find(s => s.type === 'express')?.priceInfo || '9000 FCFA / kg',
        unit: company?.services.find(s => s.type === 'express')?.unit || 'kg'
      },
      aérien: {
        active: company?.services.find(s => s.type === 'aérien')?.active ?? true,
        delay: company?.services.find(s => s.type === 'aérien')?.delay || '7-10 jours',
        pricePerUnit: company?.services.find(s => s.type === 'aérien')?.pricePerUnit || 6500,
        priceInfo: company?.services.find(s => s.type === 'aérien')?.priceInfo || '6500 FCFA / kg',
        unit: company?.services.find(s => s.type === 'aérien')?.unit || 'kg'
      },
      maritime: {
        active: company?.services.find(s => s.type === 'maritime')?.active ?? true,
        delay: company?.services.find(s => s.type === 'maritime')?.delay || '30-45 jours',
        pricePerUnit: company?.services.find(s => s.type === 'maritime')?.pricePerUnit || 350000,
        priceInfo: company?.services.find(s => s.type === 'maritime')?.priceInfo || '350000 FCFA / CBM',
        unit: company?.services.find(s => s.type === 'maritime')?.unit || 'cbm'
      }
    },
    style: company?.style || 'minimalist',
    locations: company?.locations || {
      africa: true,
      china: true
    },
    gallery: company?.gallery && company.gallery.length > 0 ? company.gallery : [
      'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=2015&auto=format&fit=crop', // Dashboard preview
      'https://picsum.photos/seed/warehouse1/800/600',
      'https://picsum.photos/seed/warehouse2/800/600'
    ],
    logo: company?.logo || 'https://picsum.photos/seed/fret1/200/200',
    banner: company?.banner || 'https://picsum.photos/seed/logistics/1200/400',
    addressChina: company?.addressChina || "",
    addressAfrica: company?.addressAfrica || ""
  });

  // Sync state with company data from context
  useEffect(() => {
    if (company) {
      setShopData({
        name: company.name || "",
        slogan: company.slogan || "",
        description: company.description || "",
        status: company.status || 'open',
        showPrice: company.showPrice || 'full',
        showReviews: company.showReviews ?? true,
        contact: {
          phone: company.contact?.phone || "",
          whatsapp: company.contact?.whatsapp || "",
          email: company.contact?.email || ""
        },
        services: {
          express: {
            active: company.services.find(s => s.type === 'express')?.active ?? false,
            delay: company.services.find(s => s.type === 'express')?.delay || '3-5 jours',
            pricePerUnit: company.services.find(s => s.type === 'express')?.pricePerUnit || 0,
            priceInfo: company.services.find(s => s.type === 'express')?.priceInfo || 'À définir',
            unit: company.services.find(s => s.type === 'express')?.unit || 'kg'
          },
          aérien: {
            active: company.services.find(s => s.type === 'aérien')?.active ?? false,
            delay: company.services.find(s => s.type === 'aérien')?.delay || '7-10 jours',
            pricePerUnit: company.services.find(s => s.type === 'aérien')?.pricePerUnit || 0,
            priceInfo: company.services.find(s => s.type === 'aérien')?.priceInfo || 'À définir',
            unit: company.services.find(s => s.type === 'aérien')?.unit || 'kg'
          },
          maritime: {
            active: company.services.find(s => s.type === 'maritime')?.active ?? false,
            delay: company.services.find(s => s.type === 'maritime')?.delay || '30-45 jours',
            pricePerUnit: company.services.find(s => s.type === 'maritime')?.pricePerUnit || 0,
            priceInfo: company.services.find(s => s.type === 'maritime')?.priceInfo || 'À définir',
            unit: company.services.find(s => s.type === 'maritime')?.unit || 'cbm'
          }
        },
        style: company.style || 'minimalist',
        locations: company.locations || { africa: true, china: true },
        gallery: company.gallery && company.gallery.length > 0 ? company.gallery : [
          'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=2015&auto=format&fit=crop',
          'https://picsum.photos/seed/warehouse1/800/600',
          'https://picsum.photos/seed/warehouse2/800/600'
        ],
        logo: company.logo || `https://ui-avatars.com/api/?name=${company.name}&background=random`,
        banner: company.banner || 'https://picsum.photos/seed/logistics/1200/400',
        addressChina: company.addressChina || "",
        addressAfrica: company.addressAfrica || ""
      });
    }
  }, [company?.id]);

  const [activeTab, setActiveTab] = useState<'identity' | 'presentation' | 'services' | 'contact' | 'design'>(initialTab);

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab && ['identity', 'presentation', 'services', 'contact', 'design'].includes(tab)) {
      setActiveTab(tab as any);
    }
  }, [searchParams]);

  const getTabStatus = (tabId: string) => {
    switch (tabId) {
      case 'identity':
        return !!(shopData.name && shopData.logo && !shopData.logo.includes('ui-avatars') && shopData.banner);
      case 'presentation':
        return !!(shopData.description && shopData.description.length > 20 && shopData.gallery.length >= 3);
      case 'services':
        return Object.values(shopData.services).some((s: any) => s.active);
      case 'contact':
        return !!(shopData.contact.phone && shopData.contact.email && shopData.addressChina && shopData.addressAfrica);
      case 'design':
        return !!shopData.style;
      default:
        return true;
    }
  };

  const tabs = [
    { id: 'identity', label: 'Identité', icon: <ImageIcon size={18} />, completed: getTabStatus('identity') },
    { id: 'presentation', label: 'Présentation', icon: <Info size={18} />, completed: getTabStatus('presentation') },
    { id: 'services', label: 'Services', icon: <Zap size={18} />, completed: getTabStatus('services') },
    { id: 'contact', label: 'Contact', icon: <Phone size={18} />, completed: getTabStatus('contact') },
    { id: 'design', label: 'Design', icon: <Layout size={18} />, completed: getTabStatus('design') },
  ];

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && user?.companyId) {
      try {
        setIsSaving(true);
        const fileName = `${user.companyId}/gallery_${Date.now()}_${file.name}`;
        const publicUrl = await uploadFile('companies', fileName, file);
        setShopData(prev => ({
          ...prev,
          gallery: [publicUrl, ...prev.gallery]
        }));
      } catch (error) {
        console.error("Error uploading gallery image:", error);
      } finally {
        setIsSaving(false);
      }
    }
  };

  const handleSave = () => {
    if (!user?.companyId || !company) return;
    setIsSaving(true);
    
    // Map services back to the format expected by Company type
    const updatedServices = company.services.map(s => {
      const edited = shopData.services[s.type as keyof typeof shopData.services];
      if (edited) {
        return {
          ...s,
          active: edited.active,
          delay: edited.delay,
          pricePerUnit: Number(edited.pricePerUnit),
          priceInfo: edited.priceInfo,
          unit: edited.unit as 'kg' | 'cbm'
        };
      }
      return s;
    });

    // Update company in context
    updateCompany(user.companyId, {
      name: shopData.name,
      slogan: shopData.slogan,
      description: shopData.description,
      status: shopData.status as any,
      showPrice: shopData.showPrice as any,
      showReviews: shopData.showReviews,
      contact: shopData.contact,
      style: shopData.style,
      locations: shopData.locations,
      gallery: shopData.gallery,
      logo: shopData.logo,
      banner: shopData.banner,
      addressChina: shopData.addressChina,
      addressAfrica: shopData.addressAfrica,
      services: updatedServices as any
    });

    setTimeout(() => {
      setIsSaving(false);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    }, 1000);
  };

  const handleAddImage = () => {
    // Trigger file input for real upload
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e: any) => {
      handleGalleryUpload(e);
    };
    input.click();
  };

  const handleDeleteImage = (index: number) => {
    setShopData(prev => ({
      ...prev,
      gallery: prev.gallery.filter((_, i) => i !== index)
    }));
  };

  const handleFileChange = async (type: 'logo' | 'banner', e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && user?.companyId) {
      try {
        setIsSaving(true);
        const fileName = `${user.companyId}/${type}_${Date.now()}_${file.name}`;
        const publicUrl = await uploadFile('companies', fileName, file);
        setShopData(prev => ({
          ...prev,
          [type]: publicUrl
        }));
      } catch (error) {
        console.error(`Error uploading ${type}:`, error);
      } finally {
        setIsSaving(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFEFE]">
      <TransitaireSidebar />
      
      <main className={cn(
        "p-4 lg:p-10 transition-all duration-300",
        sidebarCollapsed ? "lg:ml-24" : "lg:ml-72"
      )}>
        <div className="max-w-6xl mx-auto">
          {/* Builder-style Header */}
          <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className={cn(
                  "text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded",
                  shopData.status === 'open' ? "bg-green-50 text-green-600" : "bg-red-50 text-red-600"
                )}>
                  {shopData.status === 'open' ? "Boutique Active" : "Boutique Hors-ligne"}
                </span>
                <h1 className="text-[28px] font-bold text-slate-900 tracking-tight flex items-center gap-3">
                  Ma Boutique Transify
                </h1>
              </div>
              <p className="text-slate-500 text-[14px]">Personnalisez votre vitrine publique pour attirer plus de clients.</p>
            </div>

            <div className="flex flex-wrap items-center gap-3 justify-start md:justify-end">
              <Link 
                to="/transitaire/settings"
                className="px-4 py-2.5 bg-white border border-slate-100 rounded-[12px] font-bold text-slate-600 hover:bg-slate-50 transition-all shadow-sm flex items-center gap-2 text-[11px] uppercase tracking-widest whitespace-nowrap"
              >
                <SettingsIcon size={16} className="text-slate-400" /> Mon Compte
              </Link>

              <button 
                onClick={() => {
                  const previewServices = company?.services.map(s => {
                    if (s.type === 'express') return { ...s, active: shopData.services.express.active };
                    if (s.type === 'aérien') return { ...s, active: shopData.services.aérien.active };
                    if (s.type === 'maritime') return { ...s, active: shopData.services.maritime.active };
                    return s;
                  });

                  navigate(`/client/transitaire/${user?.companyId}`, { 
                    state: { 
                      previewData: {
                        ...shopData,
                        style: shopData.style,
                        services: previewServices
                      } 
                    } 
                  });
                }}
                className="group px-4 py-2.5 bg-blue-50 text-apple-blue rounded-[12px] font-bold hover:bg-apple-blue hover:text-white transition-all shadow-sm flex items-center gap-2 text-[11px] uppercase tracking-widest whitespace-nowrap"
              >
                <Eye size={16} className="group-hover:scale-110 transition-transform" /> Aperçu boutique
              </button>
              
              <button 
                onClick={handleSave}
                disabled={isSaving}
                className="apple-button-primary flex items-center gap-2 !py-2.5 !px-5 !text-[12px] !font-semibold uppercase tracking-wider !rounded-[12px] whitespace-nowrap"
              >
                {isSaving ? <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}><Save size={16} /></motion.div> : <Save size={16} />}
                Publier
              </button>
            </div>
          </header>

          <AnimatePresence>
            {showSuccess && (
              <motion.div 
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="bg-green-600 text-white p-4 rounded-[20px] mb-8 flex items-center justify-center gap-3 shadow-xl"
              >
                <CheckCircle2 size={18} />
                <span className="text-[14px] font-bold">Votre boutique a été mise à jour en temps réel !</span>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="grid lg:grid-cols-12 gap-10">
            {/* Visual Steps Sidebar */}
            <aside className="lg:col-span-3 space-y-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={cn(
                    "w-full flex items-center justify-between p-4 rounded-[16px] text-[15px] font-bold transition-all group",
                    activeTab === tab.id 
                    ? "bg-apple-blue text-white shadow-xl shadow-blue-100" 
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                  )}
                >
                  <div className="flex items-center gap-3">
                    {tab.icon}
                    {tab.label}
                  </div>
                  {tab.completed ? (
                    <CheckCircle2 size={16} className={activeTab === tab.id ? "text-white/60" : "text-green-500"} />
                  ) : (
                    <div className="w-1.5 h-1.5 bg-orange-400 rounded-full animate-pulse" />
                  )}
                </button>
              ))}

              <div className="mt-10 p-5 bg-slate-900 rounded-[24px] text-white overflow-hidden relative">
                <div className="relative z-10">
                  <h4 className="text-[14px] font-bold mb-1">Score de Complétion</h4>
                  <p className="text-[28px] font-black tracking-tighter mb-4">
                    {Math.round((tabs.filter(t => t.completed).length / tabs.length) * 100)}%
                  </p>
                  <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-apple-blue" 
                      style={{ width: `${(tabs.filter(t => t.completed).length / tabs.length) * 100}%` }} 
                    />
                  </div>
                  <p className="text-[11px] text-white/50 mt-4 font-medium italic">Un profil complet attire 3x plus de nouveaux clients.</p>
                </div>
                <Rocket size={100} className="absolute -bottom-6 -right-6 text-white/5 rotate-12" />
              </div>
            </aside>

            {/* Editor Area */}
            <div className="lg:col-span-9">
              <AnimatePresence mode="wait">
              {activeTab === 'identity' && (
                <motion.div
                  key="identity"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-8"
                >
                  <section className="apple-card">
                    <div className="p-4 bg-blue-50 border border-blue-100 rounded-[16px] flex items-start gap-4 mb-8">
                       <div className="p-2 bg-white rounded-xl text-blue-500 shadow-sm shrink-0">
                          <Eye size={16} />
                       </div>
                       <div>
                          <p className="text-[14px] font-bold text-blue-900 mb-1">Visibilité de la Boutique</p>
                          <p className="text-[12px] text-blue-700 leading-relaxed font-medium">
                             Les informations ci-dessous constituent votre vitrine publique. C'est ce que tous les clients de la plateforme verront en visitant votre boutique Transify.
                          </p>
                       </div>
                    </div>
                    <h3 className="text-[16px] font-semibold text-slate-900 tracking-tight mb-6 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <ImageIcon className="text-apple-blue" size={20} /> Identité Visuelle
                      </div>
                      {(!shopData.name || !shopData.logo || !shopData.banner) && (
                        <span className="px-2.5 py-1 bg-red-50 text-red-500 text-[10px] font-bold uppercase tracking-widest rounded-full border border-red-100 flex items-center gap-1.5 animate-pulse">
                          <AlertTriangle size={12} /> À compléter
                        </span>
                      )}
                    </h3>
                    
                    <div className="space-y-6">
                      {/* Banner Upload */}
                      <div>
                        <label className="text-[11px] font-medium text-slate-400 uppercase tracking-widest mb-2 block">Image de couverture</label>
                        <div className="relative h-48 bg-slate-50 rounded-[24px] overflow-hidden group cursor-pointer border border-dashed border-slate-200 hover:border-apple-blue transition-all duration-500">
                          <img src={shopData.banner} className="w-full h-full object-cover group-hover:scale-105 transition-all duration-700" alt="Cover" />
                          <label 
                            htmlFor="banner-upload"
                            className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/20 transition-all cursor-pointer"
                          >
                            <div className="bg-white/90 backdrop-blur-xl p-3 rounded-[12px] shadow-2xl flex items-center gap-2 border border-white/20">
                              <Camera size={16} className="text-apple-blue" />
                              <span className="font-medium text-[10px] uppercase tracking-widest text-slate-900">Changer la bannière</span>
                            </div>
                            <input 
                              id="banner-upload"
                              type="file" 
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => handleFileChange('banner', e)}
                            />
                          </label>
                        </div>
                      </div>

                      <div className="flex flex-col md:flex-row gap-6">
                        {/* Logo Upload */}
                        <div className="shrink-0">
                          <label className="text-[11px] font-medium text-slate-400 uppercase tracking-widest mb-2 block">Logo / Profil</label>
                          <div className="relative w-24 h-24 bg-slate-50 rounded-[24px] border border-dashed border-slate-200 flex items-center justify-center group cursor-pointer hover:border-apple-blue transition-all duration-500 overflow-hidden">
                            <img src={shopData.logo} className="w-full h-full object-cover" alt="Logo" />
                            <label 
                              htmlFor="logo-upload"
                              className="absolute inset-0 bg-slate-900/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all duration-500 cursor-pointer"
                            >
                              <Camera size={20} className="text-white" />
                              <input 
                                id="logo-upload"
                                type="file" 
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => handleFileChange('logo', e)}
                              />
                            </label>
                          </div>
                        </div>

                        <div className="flex-1 space-y-4">
                          <div>
                            <label className="text-[11px] font-medium text-slate-400 uppercase tracking-widest mb-1.5 block">Nom de la boutique</label>
                            <input 
                              type="text" 
                              value={shopData.name}
                              onChange={(e) => setShopData({...shopData, name: e.target.value})}
                              className="w-full px-4 py-2.5 bg-slate-50 border-none rounded-[12px] focus:ring-2 focus:ring-apple-blue transition-all font-normal text-slate-900 text-[15px]"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] font-medium text-slate-400 uppercase tracking-widest mb-1.5 block">Slogan publicitaire</label>
                            <input 
                              type="text" 
                              value={shopData.slogan}
                              onChange={(e) => setShopData({...shopData, slogan: e.target.value})}
                              className="w-full px-4 py-2.5 bg-slate-50 border-none rounded-[12px] focus:ring-2 focus:ring-apple-blue transition-all font-normal text-slate-600 text-[15px]"
                              placeholder="Ex: Votre partenaire logistique fiable"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </section>
                </motion.div>
              )}

              {activeTab === 'presentation' && (
                <motion.div
                  key="presentation"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-8"
                >
                  {/* Presentation */}
                  <section className="apple-card">
                    <h3 className="text-[16px] font-semibold text-slate-900 tracking-tight mb-6 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Info className="text-apple-blue" size={20} /> Présentation
                      </div>
                      {(!shopData.description || shopData.description.length <= 20) && (
                        <span className="px-2.5 py-1 bg-red-50 text-red-500 text-[10px] font-bold uppercase tracking-widest rounded-full border border-red-100 flex items-center gap-1.5 animate-pulse">
                          <AlertTriangle size={12} /> À compléter
                        </span>
                      )}
                    </h3>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest mb-2 block">À propos de votre entreprise</label>
                      <textarea 
                        rows={6}
                        value={shopData.description}
                        onChange={(e) => setShopData({...shopData, description: e.target.value})}
                        className="w-full px-5 py-4 bg-slate-50 border-none rounded-[20px] focus:ring-2 focus:ring-apple-blue transition-all font-medium text-slate-600 leading-relaxed text-[15px]"
                      />
                      <p className="mt-2 text-[10px] text-slate-400 font-semibold uppercase tracking-widest">Cette description sera affichée sur votre profil public.</p>
                    </div>
                  </section>

                  {/* Gallery */}
                  <section className="apple-card">
                    <div className="flex justify-between items-center mb-6">
                      <h3 className="text-[16px] font-semibold text-slate-900 tracking-tight flex items-center gap-3">
                        <ImageIcon className="text-apple-blue" size={20} /> Galerie Photos
                        {shopData.gallery.length < 3 && (
                          <span className="ml-2 w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                        )}
                      </h3>
                      <button 
                        onClick={handleAddImage}
                        className="apple-button-secondary !py-1.5 !px-3 !text-[10px] !font-semibold uppercase tracking-widest flex items-center gap-2"
                      >
                        <Plus size={14} /> Ajouter
                      </button>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {shopData.gallery.map((img, i) => (
                        <div key={i} className="aspect-square bg-slate-50 rounded-[20px] overflow-hidden relative group shadow-sm">
                          <img src={img} className="w-full h-full object-cover group-hover:scale-110 transition-all duration-700" alt="Gallery" />
                          <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all duration-500">
                            <button 
                              onClick={() => handleDeleteImage(i)}
                              className="p-2 bg-white/20 backdrop-blur-xl text-white rounded-[8px] hover:bg-red-500 transition-all"
                            >
                              <X size={16} />
                            </button>
                          </div>
                        </div>
                      ))}
                      <label 
                        className="aspect-square border border-dashed border-slate-200 rounded-[20px] flex flex-col items-center justify-center gap-1.5 text-slate-400 hover:border-apple-blue hover:text-apple-blue transition-all duration-500 cursor-pointer group"
                      >
                        <Plus size={24} className="group-hover:scale-110 transition-transform" />
                        <span className="text-[9px] font-semibold uppercase tracking-widest">Upload</span>
                        <input 
                          type="file" 
                          accept="image/*"
                          className="hidden"
                          onChange={handleGalleryUpload}
                        />
                      </label>
                    </div>
                  </section>
                </motion.div>
              )}

              {activeTab === 'services' && (
                <motion.div
                  key="services"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-8"
                >
                  {/* Services Visibility */}
                  <section className="apple-card">
                    <h3 className="text-[16px] font-semibold text-slate-900 tracking-tight mb-6 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Zap className="text-apple-blue" size={20} /> Services Disponibles
                      </div>
                      {!Object.values(shopData.services).some((s: any) => s.active) && (
                        <span className="px-2.5 py-1 bg-red-50 text-red-500 text-[10px] font-bold uppercase tracking-widest rounded-full border border-red-100 flex items-center gap-1.5 animate-pulse">
                          <AlertTriangle size={12} /> À compléter
                        </span>
                      )}
                    </h3>
                    <div className="space-y-6">
                      {[
                        { id: 'express', label: 'Fret Aérien Express', icon: <Zap size={20} />, unit: 'kg', color: 'blue' },
                        { id: 'aérien', label: 'Fret Aérien Classique', icon: <Plane size={20} />, unit: 'kg', color: 'blue' },
                        { id: 'maritime', label: 'Conteneur Maritime', icon: <Ship size={20} />, unit: 'cbm', color: 'blue' }
                      ].map((service) => {
                        const sData = shopData.services[service.id as keyof typeof shopData.services];
                        return (
                        <div 
                          key={service.id}
                          className={cn(
                            "p-8 rounded-[28px] border-2 transition-all group relative overflow-hidden",
                            sData.active ? 'border-apple-blue bg-white shadow-xl shadow-blue-50' : 'border-slate-100 opacity-60 bg-slate-50 shadow-none'
                          )}
                        >
                          {sData.active && (
                            <div className="absolute top-0 right-0 p-4 opacity-5">
                              {service.icon}
                            </div>
                          )}
                          
                          <div className="flex items-center justify-between mb-8">
                            <div className="flex items-center gap-4">
                              <div className={cn(
                                "w-14 h-14 rounded-[20px] flex items-center justify-center transition-all",
                                sData.active ? 'bg-apple-blue text-white shadow-lg shadow-blue-200' : 'bg-slate-200 text-slate-400'
                              )}>
                                {React.cloneElement(service.icon as React.ReactElement, { size: 24 })}
                              </div>
                              <div>
                                <span className="font-black text-[18px] text-slate-900 block tracking-tight">{service.label}</span>
                                <span className="text-[11px] text-slate-400 font-bold uppercase tracking-widest">Base {service.unit}</span>
                              </div>
                            </div>
                            <button 
                              onClick={() => setShopData({
                                ...shopData, 
                                services: { 
                                  ...shopData.services, 
                                  [service.id]: { ...sData, active: !sData.active } 
                                }
                               })}
                               className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ring-0 appearance-none"
                            >
                              <div className={cn(
                                "h-6 w-11 rounded-full transition-colors",
                                sData.active ? 'bg-apple-blue' : 'bg-slate-200'
                              )} />
                              <div className={cn(
                                "absolute left-0.5 h-5 w-5 rounded-full bg-white transition-transform shadow-sm",
                                sData.active ? 'translate-x-5' : 'translate-x-0'
                              )} />
                            </button>
                          </div>
                          
                          {sData.active ? (
                            <motion.div 
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="grid md:grid-cols-2 gap-6"
                            >
                              <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest pl-1">Délai indicatif</label>
                                <div className="relative">
                                  <Clock size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                  <input 
                                    type="text"
                                    value={sData.delay}
                                    onChange={(e) => setShopData({
                                      ...shopData,
                                      services: {
                                        ...shopData.services,
                                        [service.id]: { ...sData, delay: e.target.value }
                                      }
                                    })}
                                    className="w-full pl-10 pr-4 py-3.5 bg-slate-50 border-none rounded-[16px] focus:ring-2 focus:ring-apple-blue text-[14px] font-bold text-slate-900"
                                  />
                                </div>
                              </div>
                              <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest pl-1">Prix public par {service.unit}</label>
                                <div className="relative">
                                  <DollarSign size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                  <input 
                                    type="number"
                                    value={sData.pricePerUnit}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setShopData({
                                        ...shopData,
                                        services: {
                                          ...shopData.services,
                                          [service.id]: { 
                                            ...sData, 
                                            pricePerUnit: Number(val),
                                            priceInfo: `${val} FCFA / ${service.unit}`
                                          }
                                        }
                                      });
                                    }}
                                    className="w-full pl-10 pr-4 py-3.5 bg-slate-50 border-none rounded-[16px] focus:ring-2 focus:ring-apple-blue text-[14px] font-bold text-slate-900"
                                  />
                                </div>
                              </div>
                            </motion.div>
                          ) : (
                            <div className="py-4 text-center border-2 border-dashed border-slate-100 rounded-[20px]">
                              <p className="text-[12px] font-bold text-slate-300 uppercase tracking-widest">Service DÉSACTIVÉ</p>
                            </div>
                          )}
                        </div>
                      )})}
                    </div>
                  </section>

                  {/* Pricing Display */}
                  <section className="apple-card">
                    <h3 className="text-[16px] font-semibold text-slate-900 tracking-tight mb-6 flex items-center gap-3">
                      <Layout className="text-apple-blue" size={20} /> Affichage des Prix
                    </h3>
                    <div className="grid md:grid-cols-3 gap-4">
                      {[
                        { id: 'hide', label: 'Masquer', desc: 'Les prix ne sont pas visibles' },
                        { id: 'starting', label: 'À partir de', desc: 'Affiche le prix minimum' },
                        { id: 'full', label: 'Prix complet', desc: 'Affiche tous les tarifs' }
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          onClick={() => setShopData({...shopData, showPrice: opt.id})}
                          className={cn(
                            "p-4 rounded-[20px] text-left transition-all border",
                            shopData.showPrice === opt.id ? 'border-apple-blue bg-blue-50/30' : 'border-slate-50 bg-slate-50/30 hover:bg-slate-50'
                          )}
                        >
                          <div className={cn(
                            "w-4 h-4 rounded-full border-2 mb-3 flex items-center justify-center",
                            shopData.showPrice === opt.id ? 'border-apple-blue' : 'border-slate-300'
                          )}>
                            {shopData.showPrice === opt.id && <div className="w-2 h-2 bg-apple-blue rounded-full" />}
                          </div>
                          <p className="font-semibold text-[14px] text-slate-900 mb-1">{opt.label}</p>
                          <p className="text-[11px] text-slate-500 font-normal leading-tight">{opt.desc}</p>
                        </button>
                      ))}
                    </div>
                  </section>
                </motion.div>
              )}

              {activeTab === 'contact' && (
                <motion.div
                  key="contact"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-8"
                >
                  {/* Shop Status */}
                  <section className="apple-card">
                    <h3 className="text-[16px] font-semibold text-slate-900 tracking-tight mb-6 flex items-center gap-3">
                      <Clock className="text-apple-blue" size={20} /> État de la Boutique
                    </h3>
                    <div 
                      onClick={() => setShopData({...shopData, status: shopData.status === 'open' ? 'closed' : 'open'})}
                      className={cn(
                        "p-6 rounded-[24px] border transition-all cursor-pointer flex items-center justify-between group",
                        shopData.status === 'open' ? 'border-green-100 bg-green-50/30' : 'border-red-100 bg-red-50/30'
                      )}
                    >
                      <div className="flex items-center gap-4">
                        <div className={cn("w-3 h-3 rounded-full animate-pulse", shopData.status === 'open' ? 'bg-green-500' : 'bg-red-500')} />
                        <div>
                          <span className="font-semibold text-[18px] text-slate-900 block">{shopData.status === 'open' ? 'Boutique Ouverte' : 'Boutique Fermée'}</span>
                          <span className="text-[12px] text-slate-500 font-normal">
                            {shopData.status === 'open' ? 'Les clients peuvent voir vos services et commander.' : 'Votre boutique est temporairement invisible.'}
                          </span>
                        </div>
                      </div>
                      {shopData.status === 'open' ? <ToggleRight size={32} className="text-green-600" /> : <ToggleLeft size={32} className="text-red-600" />}
                    </div>
                  </section>

                  {/* Addresses */}
                  <section className="apple-card">
                    <h3 className="text-[16px] font-semibold text-slate-900 tracking-tight mb-6 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <MapPin className="text-apple-blue" size={20} /> Adresses des Bureaux
                      </div>
                      {(!shopData.addressChina || !shopData.addressAfrica) && (
                        <span className="px-2.5 py-1 bg-red-50 text-red-500 text-[10px] font-bold uppercase tracking-widest rounded-full border border-red-100 flex items-center gap-1.5 animate-pulse">
                          <AlertTriangle size={12} /> À compléter
                        </span>
                      )}
                    </h3>
                    <div className="space-y-6">
                      <div>
                        <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest mb-1.5 block">Adresse en Chine (Entrepôt)</label>
                        <div className="flex items-start gap-3 p-4 bg-slate-50 rounded-[16px]">
                          <Globe size={18} className="text-slate-400 mt-0.5" />
                          <textarea 
                            rows={2}
                            value={shopData.addressChina}
                            onChange={(e) => setShopData({...shopData, addressChina: e.target.value})}
                            className="bg-transparent border-none p-0 focus:ring-0 font-medium text-slate-900 text-[14px] flex-1 resize-none"
                            placeholder="Ex: Guangzhou, District de Yuexiu, Rue de la Paix 123"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest mb-1.5 block">Adresse en Afrique (Bureau local)</label>
                        <div className="flex items-start gap-3 p-4 bg-slate-50 rounded-[16px]">
                          <MapPin size={18} className="text-slate-400 mt-0.5" />
                          <textarea 
                            rows={2}
                            value={shopData.addressAfrica}
                            onChange={(e) => setShopData({...shopData, addressAfrica: e.target.value})}
                            className="bg-transparent border-none p-0 focus:ring-0 font-medium text-slate-900 text-[14px] flex-1 resize-none"
                            placeholder="Ex: Dakar, Plateau, Avenue Lamine Gueye"
                          />
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Public Contact */}
                  <section className="apple-card">
                    <h3 className="text-[16px] font-semibold text-slate-900 tracking-tight mb-6 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Phone className="text-apple-blue" size={20} /> Informations de Contact
                      </div>
                      {(!shopData.contact.phone || !shopData.contact.email) && (
                        <span className="px-2.5 py-1 bg-red-50 text-red-500 text-[10px] font-bold uppercase tracking-widest rounded-full border border-red-100 flex items-center gap-1.5 animate-pulse">
                          <AlertTriangle size={12} /> À compléter
                        </span>
                      )}
                    </h3>
                    <div className="grid md:grid-cols-2 gap-6">
                      <div>
                        <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest mb-1.5 block">Téléphone public</label>
                        <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-[16px]">
                          <Phone size={18} className="text-slate-400" />
                          <input 
                            type="text" 
                            value={shopData.contact.phone}
                            onChange={(e) => setShopData({...shopData, contact: {...shopData.contact, phone: e.target.value}})}
                            className="bg-transparent border-none p-0 focus:ring-0 font-semibold text-slate-900 text-[15px] flex-1"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest mb-1.5 block">WhatsApp</label>
                        <div className="flex items-center gap-3 p-4 bg-green-50/50 rounded-[16px] border border-green-100">
                          <MessageCircle size={18} className="text-green-600" />
                          <input 
                            type="text" 
                            value={shopData.contact.whatsapp}
                            onChange={(e) => setShopData({...shopData, contact: {...shopData.contact, whatsapp: e.target.value}})}
                            className="bg-transparent border-none p-0 focus:ring-0 font-semibold text-slate-900 text-[15px] flex-1"
                          />
                        </div>
                      </div>
                      <div className="md:col-span-2">
                        <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest mb-1.5 block">Email public</label>
                        <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-[16px]">
                          <Mail size={18} className="text-slate-400" />
                          <input 
                            type="email" 
                            value={shopData.contact.email}
                            onChange={(e) => setShopData({...shopData, contact: {...shopData.contact, email: e.target.value}})}
                            className="bg-transparent border-none p-0 focus:ring-0 font-semibold text-slate-900 text-[15px] flex-1"
                          />
                        </div>
                      </div>
                    </div>

                  </section>
                </motion.div>
              )}

              {activeTab === 'design' && (
                <motion.div
                  key="design"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-8"
                >
                  <section className="apple-card">
                    <h3 className="text-[16px] font-semibold text-slate-900 tracking-tight mb-6 flex items-center gap-3">
                      <Layout className="text-apple-blue" size={20} /> Style de la Boutique
                    </h3>
                    
                    <div className="grid md:grid-cols-2 gap-6">
                      {[
                        { 
                          id: 'modern', 
                          label: 'Moderne (Défaut)', 
                          desc: 'Style coloré avec des ombres marquées et des gradients.',
                          icon: <Rocket size={24} className="text-blue-500" />
                        },
                        { 
                          id: 'minimalist', 
                          label: 'Minimaliste', 
                          desc: 'Design épuré, noir et blanc, typographie soignée et sans fioritures.',
                          icon: <CheckCircle2 size={24} className="text-slate-900" />
                        }
                      ].map((theme) => (
                        <button
                          key={theme.id}
                          onClick={() => setShopData({...shopData, style: theme.id})}
                          className={cn(
                            "relative overflow-hidden p-6 rounded-[28px] border-4 text-left transition-all",
                            shopData.style === theme.id 
                            ? "border-apple-blue bg-blue-50/20 shadow-xl shadow-blue-50" 
                            : "border-slate-50 bg-white hover:border-slate-100"
                          )}
                        >
                          <div className="flex items-center gap-4 mb-4">
                            <div className={cn(
                              "w-12 h-12 rounded-[16px] flex items-center justify-center",
                              shopData.style === theme.id ? "bg-white shadow-sm" : "bg-slate-50"
                            )}>
                              {theme.icon}
                            </div>
                            <div>
                              <p className="font-bold text-slate-900 text-[16px]">{theme.label}</p>
                              {shopData.style === theme.id && (
                                <span className="text-[10px] font-black text-apple-blue uppercase tracking-widest">Actif</span>
                              )}
                            </div>
                          </div>
                          <p className="text-[13px] text-slate-500 font-medium leading-relaxed">{theme.desc}</p>
                          
                          {shopData.style === theme.id && (
                            <div className="absolute top-4 right-4">
                              <div className="w-5 h-5 bg-apple-blue rounded-full flex items-center justify-center">
                                <CheckCircle2 size={12} className="text-white" />
                              </div>
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  </section>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="space-y-8">
            {/* Shop Preview Card */}
            <div className="apple-card !p-0 overflow-hidden">
              <div className="h-24 bg-slate-100 relative">
                <img src={shopData.banner} className="w-full h-full object-cover opacity-50" alt="Preview Cover" />
                <div className="absolute -bottom-6 left-6 w-12 h-12 bg-white rounded-[12px] shadow-lg p-1">
                  <img src={shopData.logo} className="w-full h-full object-cover rounded-[10px]" alt="Preview Logo" />
                </div>
              </div>
              <div className="p-6 pt-8">
                <h4 className="font-semibold text-slate-900 text-[16px] mb-1">{shopData.name}</h4>
                <p className="text-[12px] text-slate-500 font-normal mb-4">{shopData.slogan}</p>
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {Object.entries(shopData.services).map(([key, sData]) => (sData as any).active && (
                    <span key={key} className="px-2 py-0.5 bg-slate-50 text-slate-400 rounded-full text-[9px] font-semibold uppercase tracking-widest">
                      {key}
                    </span>
                  ))}
                </div>
                <button 
                  onClick={() => {
                    const previewServices = company?.services.map(s => {
                      if (s.type === 'express') return { ...s, active: shopData.services.express.active };
                      if (s.type === 'aérien') return { ...s, active: shopData.services.aérien.active };
                      if (s.type === 'maritime') return { ...s, active: shopData.services.maritime.active };
                      return s;
                    });

                    navigate(`/client/transitaire/${user?.companyId}`, { 
                      state: { 
                        previewData: {
                          ...shopData,
                          services: previewServices
                        } 
                      } 
                    });
                  }}
                  className="w-full py-2.5 bg-slate-900 text-white rounded-[12px] font-semibold text-[12px] uppercase tracking-widest hover:bg-apple-blue transition-all"
                >
                  Voir ma boutique
                </button>
              </div>
            </div>

            {/* Visibility Score */}
            <div className="apple-card !p-5">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-[14px] font-semibold text-slate-900 tracking-tight">Score de Visibilité</h3>
                <span className="text-apple-blue font-bold text-[12px]">
                  {(() => {
                    let score = 0;
                    if (shopData.name) score += 10;
                    if (shopData.logo && !shopData.logo.includes('ui-avatars')) score += 10;
                    if (shopData.banner) score += 5;
                    if (shopData.description && shopData.description.length > 20) score += 15;
                    if (shopData.contact?.phone) score += 5;
                    if (shopData.contact?.email) score += 5;
                    if (shopData.contact?.whatsapp) score += 5;
                    if (shopData.gallery && shopData.gallery.length >= 3) score += 5;
                    if (shopData.locations.africa || shopData.locations.china) score += 5;
                    if (Object.values(shopData.services).some(v => v)) score += 15;
                    // Add remaining points to reach 100
                    if (shopData.addressChina) score += 10;
                    if (shopData.addressAfrica) score += 10;
                    return Math.min(score, 100);
                  })()}%
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mb-4">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${(() => {
                    let score = 0;
                    if (shopData.name) score += 10;
                    if (shopData.logo && !shopData.logo.includes('ui-avatars')) score += 10;
                    if (shopData.banner) score += 5;
                    if (shopData.description && shopData.description.length > 20) score += 15;
                    if (shopData.contact?.phone) score += 5;
                    if (shopData.contact?.email) score += 5;
                    if (shopData.contact?.whatsapp) score += 5;
                    if (shopData.gallery && shopData.gallery.length >= 3) score += 5;
                    if (shopData.locations.africa || shopData.locations.china) score += 5;
                    if (Object.values(shopData.services).some(v => v)) score += 15;
                    if (shopData.addressChina) score += 10;
                    if (shopData.addressAfrica) score += 10;
                    return Math.min(score, 100);
                  })()}%` }}
                  className="h-full bg-apple-blue"
                />
              </div>
              <p className="text-[11px] text-slate-400 font-normal leading-relaxed">
                {(() => {
                  const score = (() => {
                    let s = 0;
                    if (shopData.name) s += 10;
                    if (shopData.logo && !shopData.logo.includes('ui-avatars')) s += 10;
                    if (shopData.banner) s += 5;
                    if (shopData.description && shopData.description.length > 20) s += 15;
                    if (shopData.contact?.phone) s += 5;
                    if (shopData.contact?.email) s += 5;
                    if (shopData.contact?.whatsapp) s += 5;
                    if (shopData.gallery && shopData.gallery.length >= 3) s += 5;
                    if (shopData.locations.africa || shopData.locations.china) s += 5;
                    if (Object.values(shopData.services).some(v => v)) s += 15;
                    if (shopData.addressChina) s += 10;
                    if (shopData.addressAfrica) s += 10;
                    return s;
                  })();
                  if (score === 100) return "Félicitations ! Votre profil est complet et optimisé pour la visibilité.";
                  if (shopData.gallery.length < 3) return "Ajoutez au moins 3 photos à votre galerie pour améliorer votre score.";
                  if (shopData.description.length <= 20) return "Rédigez une description plus longue pour mieux présenter vos services.";
                  return "Complétez toutes les sections pour atteindre 100% et être mieux classé.";
                })()}
              </p>
            </div>

          </div>
        </div>
      </div>
    </main>
    </div>
  );
}
