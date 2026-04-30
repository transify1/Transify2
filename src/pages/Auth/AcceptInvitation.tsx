import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  CheckCircle2, 
  Loader2, 
  ShieldCheck, 
  Key, 
  ArrowRight, 
  Eye, 
  EyeOff, 
  Lock,
  Mail,
  User,
  XCircle,
  Building2,
  MapPin
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useApp } from '../../context/AppContext';
import Logo from '../../components/Logo';
import { cn } from '../../lib/utils';

export default function AcceptInvitation() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();
  const { setUser } = useApp();

  const [invitation, setInvitation] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [companyName, setCompanyName] = useState('');

  useEffect(() => {
    const fetchInvitation = async () => {
      if (!token) {
        setError("Lien d'invitation invalide ou manquant.");
        setLoading(false);
        return;
      }

      try {
        let { data, error: fetchError } = await supabase
          .from('invitations')
          .select('*, company:companies(*)')
          .eq('token', token)
          .eq('status', 'pending')
          .single();

        if (fetchError || !data) {
          // Try fallback to profiles
          const { data: profileData, error: profileError } = await supabase
            .from('profiles')
            .select('*, company:companies(*)')
            .eq('invitation_token', token)
            .eq('status', 'pending')
            .single();
            
          if (profileError || !profileData) {
            setError("Cette invitation est invalide, a expiré ou a déjà été acceptée.");
            setLoading(false);
            return;
          }
          data = profileData;
        }

        setInvitation(data);
      } catch (err) {
        setError("Une erreur est survenue lors de la récupération de l'invitation.");
      } finally {
        setLoading(false);
      }
    };

    fetchInvitation();
  }, [token]);

  const handleAccept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      alert("Les mots de passe ne correspondent pas.");
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Create the auth user
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email: invitation.email,
        password: password,
        options: {
          data: {
            name: invitation.name,
            role: 'transitaire',
            companyId: invitation.company_id
          }
        }
      });

      if (signUpError) throw signUpError;
      if (!authData.user) throw new Error("Erreur lors de la création du compte.");

      // 2. Link the profile and update status
      // We try to update invitations if it exists, otherwise we update profiles
      const { error: inviteUpdateError } = await supabase
        .from('invitations')
        .update({ status: 'accepted' })
        .eq('token', token);

      // Now we ensure the profile is correctly linked
      // This is necessary because Supabase trigger might have created a profile for the new user already
      // Or we are using the pending profile from Settings.tsx
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('*')
        .eq('invitation_token', token)
        .maybeSingle();

      if (existingProfile) {
        // If there was a pending profile, we update its ID to match the auth user 
        // Note: This might fail if ID is PK and already exists, so we handle it 
        await supabase.from('profiles').delete().eq('id', existingProfile.id);
      }

      // Upsert the full profile for the new user
      const { error: profileError } = await supabase
        .from('profiles')
        .upsert({
          id: authData.user.id,
          name: invitation.name,
          email: invitation.email,
          role: invitation.role || 'transitaire',
          company_id: invitation.company_id,
          country: invitation.country || 'Sénégal',
          status: 'active'
        });

      if (profileError) throw profileError;

      // Determine the real system role
      const systemRole = (invitation.role && invitation.role.toLowerCase().includes('client')) ? 'client' : 'transitaire';

      // 3. Set the app user state
      setUser({
        id: authData.user.id,
        name: invitation.name,
        email: invitation.email,
        role: systemRole, 
        companyId: invitation.company_id
      });

      setIsSuccess(true);
      setTimeout(() => {
        navigate(systemRole === 'client' ? '/client/dashboard' : '/transitaire/dashboard');
      }, 2000);

    } catch (err: any) {
      console.error("Error accepting invitation:", err);
      alert(err.message || "Une erreur est survenue.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDecline = async () => {
    if (!window.confirm("Êtes-vous sûr de vouloir refuser cette invitation ?")) return;
    
    try {
      // Try invitations table
      await supabase
        .from('invitations')
        .update({ status: 'declined' })
        .eq('token', token);

      // Try profiles table
      await supabase
        .from('profiles')
        .update({ status: 'declined', invitation_token: null })
        .eq('invitation_token', token);
      
      navigate('/');
    } catch (err) {
      console.error("Error declining invitation:", err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-4">
          <Loader2 size={40} className="text-apple-blue animate-spin" />
          <p className="text-[14px] font-bold text-slate-400 uppercase tracking-widest">Chargement de l'invitation...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full bg-white rounded-[32px] p-10 shadow-2xl shadow-slate-200 border border-slate-100 text-center"
        >
          <div className="w-20 h-20 bg-red-50 rounded-[24px] flex items-center justify-center mx-auto mb-8 text-red-500">
            <XCircle size={40} />
          </div>
          <h2 className="text-[24px] font-black text-slate-900 mb-4 tracking-tight">Oups !</h2>
          <p className="text-slate-500 mb-10 leading-relaxed font-medium">{error}</p>
          <Link 
            to="/" 
            className="inline-flex items-center gap-2 px-8 py-4 bg-slate-900 text-white rounded-[20px] font-bold text-[15px] hover:bg-black transition-all"
          >
            Retour à l'accueil
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-6 sm:p-10 font-sans selection:bg-blue-100 italic-none">
      <div className="absolute top-10 left-10 hidden sm:block">
        <Logo />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-[480px] w-full"
      >
        <AnimatePresence mode="wait">
          {!isSuccess ? (
            <motion.div 
              key="form"
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-[40px] p-10 sm:p-12 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)] border border-white relative overflow-hidden"
            >
              {/* Context Header */}
              <div className="text-center mb-10">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 text-apple-blue rounded-full mb-6">
                  <ShieldCheck size={16} />
                  <span className="text-[12px] font-black uppercase tracking-widest">Invitation Sécurisée</span>
                </div>
                <h1 className="text-[32px] font-black text-slate-900 tracking-tight leading-[1.1] mb-4">
                  Bienvenue, {invitation?.name} !
                </h1>
                <p className="text-slate-500 font-medium text-[15px] leading-relaxed">
                  Vous avez été invité à rejoindre l'équipe de <span className="text-slate-900 font-bold underline decoration-apple-blue/30 underline-offset-4">{companyName}</span> en tant que <span className="text-apple-blue font-bold">{invitation?.role}</span>.
                </p>
              </div>

              {/* User Identity Confirmation */}
              <div className="mb-10 p-5 bg-slate-50 rounded-[24px] border border-slate-100 flex items-center gap-4">
                 <div className="w-12 h-12 rounded-[16px] bg-white flex items-center justify-center text-slate-400 shadow-sm">
                    <Mail size={22} />
                 </div>
                 <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Identifiant de connexion</p>
                    <p className="text-[14px] font-bold text-slate-900">{invitation?.email}</p>
                 </div>
              </div>

              <form onSubmit={handleAccept} className="space-y-6">
                <div className="space-y-4">
                  <label className="block group">
                    <span className="text-[12px] font-bold text-slate-400 uppercase tracking-widest mb-2.5 ml-1 block group-focus-within:text-apple-blue transition-colors">Définir un mot de passe</span>
                    <div className="relative">
                      <Lock className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-apple-blue transition-colors" size={20} />
                      <input 
                        type={showPassword ? "text" : "password"}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full pl-14 pr-14 py-5 bg-slate-50/50 border-2 border-transparent rounded-[24px] focus:bg-white focus:border-apple-blue/10 focus:ring-4 focus:ring-apple-blue/5 transition-all text-[16px] font-bold placeholder:text-slate-300 outline-none"
                        placeholder="Créer un mot de passe robuste"
                      />
                      <button 
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-500 transition-colors"
                      >
                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </div>
                  </label>

                  <label className="block group">
                    <span className="text-[12px] font-bold text-slate-400 uppercase tracking-widest mb-2.5 ml-1 block group-focus-within:text-apple-blue transition-colors">Confirmer le mot de passe</span>
                    <div className="relative">
                      <Key className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-apple-blue transition-colors" size={20} />
                      <input 
                        type={showPassword ? "text" : "password"}
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full pl-14 pr-6 py-5 bg-slate-50/50 border-2 border-transparent rounded-[24px] focus:bg-white focus:border-apple-blue/10 focus:ring-4 focus:ring-apple-blue/5 transition-all text-[16px] font-bold placeholder:text-slate-300 outline-none"
                        placeholder="Confirmez pour valider"
                      />
                    </div>
                  </label>
                </div>

                <div className="pt-4 space-y-4">
                  <button 
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-5 bg-slate-900 text-white rounded-[24px] font-black text-[15px] uppercase tracking-widest shadow-2xl shadow-slate-200 hover:bg-black hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3 disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>Accepter l'invitation <ArrowRight size={20} /></>
                    )}
                  </button>

                  <button 
                    type="button"
                    onClick={handleDecline}
                    className="w-full py-4 text-slate-400 font-bold text-[13px] uppercase tracking-[0.15em] hover:text-red-500 transition-colors"
                  >
                    Refuser cette invitation
                  </button>
                </div>
              </form>
            </motion.div>
          ) : (
            <motion.div 
              key="success"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white rounded-[40px] p-12 shadow-2xl text-center"
            >
              <div className="w-24 h-24 bg-green-50 rounded-[32px] flex items-center justify-center mx-auto mb-8 text-green-500">
                <CheckCircle2 size={48} />
              </div>
              <h2 className="text-[28px] font-black text-slate-900 mb-4 tracking-tight">Compte activé !</h2>
              <p className="text-slate-500 font-medium mb-12 leading-relaxed">
                Votre profil a été configuré avec succès. Vous allez être redirigé vers votre tableau de bord.
              </p>
              <Loader2 className="w-10 h-10 animate-spin text-apple-blue mx-auto" />
            </motion.div>
          )}
        </AnimatePresence>

        <p className="text-center mt-12 text-[13px] text-slate-400 font-medium tracking-tight">
          Besoin d'aide ? Contactez notre <span className="text-slate-900 font-bold hover:underline cursor-pointer">support client</span>.
        </p>
      </motion.div>
    </div>
  );
}
