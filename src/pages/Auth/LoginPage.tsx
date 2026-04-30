import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import Logo from '../../components/Logo';
import { supabase } from '../../lib/supabase';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  
  // Real-time validation states
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const { user, setUser, loading: appLoading } = useApp();
  const navigate = useNavigate();
  const emailInputRef = useRef<HTMLInputElement>(null);

  // Email validation regex
  const validateEmail = useCallback((emailVal: string) => {
    if (!emailVal) return "L'email est requis";
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailVal)) return "Format d'email invalide";
    return null;
  }, []);

  // Real-time validation handlers
  const handleEmailChange = (val: string) => {
    setEmail(val);
    if (val.length > 0) {
      setEmailError(validateEmail(val));
    } else {
      setEmailError(null);
    }
  };

  const handlePasswordChange = (val: string) => {
    setPassword(val);
    if (val.length > 0 && val.length < 6) {
      setPasswordError("Minimum 6 caractères");
    } else {
      setPasswordError(null);
    }
  };

  // Persistence for user experience
  useEffect(() => {
    emailInputRef.current?.focus();
  }, []);

  /* 
  // Redirect if already logged in - Removed as per user request to disable automatic connection
  useEffect(() => {
    if (user && !appLoading) {
      const target = user.role === 'transitaire' ? '/transitaire/dashboard' : '/client/dashboard';
      navigate(target, { replace: true });
    }
  }, [user, appLoading, navigate]);
  */

  const handleLogin = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    // Instant visual feedback
    setLoading(true);
    setError(null);

    try {
      const { data, error: loginError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (loginError) {
        setLoading(false);
        setError(loginError.message === 'Invalid login credentials' 
          ? 'Email ou mot de passe incorrect' 
          : loginError.message);
        return;
      }

      if (data.session) {
        // Force profile fetch to get the TRUE role from DB before navigating
        const { data: profile, error: profileErr } = await supabase
          .from('profiles')
          .select('role, name')
          .eq('id', data.session.user.id)
          .maybeSingle();

        if (profileErr) {
          console.error("Error fetching profile roles:", profileErr);
        }

        const finalRole = profile?.role || data.session.user.user_metadata?.role || 'client';
        
        // Update local user state immediately to avoid route guard rejection
        setUser({
          id: data.session.user.id,
          name: profile?.name || data.session.user.user_metadata?.name || 'Utilisateur',
          email: data.session.user.email || '',
          role: finalRole,
          country: '',
          phone: '',
          favorites: [],
          profileProgress: 0,
          addresses: []
        } as any);

        let targetPath = '/client/dashboard';
        if (finalRole === 'transitaire') targetPath = '/transitaire/dashboard';
        else if (finalRole === 'admin') targetPath = '/admin/dashboard';
        
        // Small delay to ensure state propagates
        setTimeout(() => {
          navigate(targetPath, { replace: true });
        }, 100);
      } else {
        setError("Session non établie.");
        setLoading(false);
      }
    } catch (err: any) {
      setError(err.message || "Erreur de connexion.");
      setLoading(false);
    }
  }, [email, password, navigate, loading, setUser]);

  return (
    <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-6 font-sans">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-[480px] w-full"
      >
        <div className="bg-white rounded-[24px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 overflow-hidden">
          <div className="p-8 md:p-12">
            {/* Header Logo */}
            <div className="flex justify-center mb-8">
              <Logo size={48} />
            </div>

            <div className="text-center mb-10">
              <h2 className="text-[24px] font-bold text-slate-900 mb-2">Bon retour sur Transify</h2>
              <p className="text-slate-500 text-[15px]">Connectez-vous pour accéder à votre dashboard</p>
            </div>

            <AnimatePresence mode="wait">
              {error && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mb-6 overflow-hidden"
                >
                  <div className="p-4 bg-red-50 border border-red-100 text-red-600 rounded-[12px] text-[14px] font-medium flex items-center gap-2">
                    <div className="w-1.5 h-1.5 bg-red-600 rounded-full animate-pulse" />
                    {error}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={handleLogin} className="space-y-6">
              <div>
                <label className="block text-[15px] font-medium text-slate-900 mb-2.5">Adresse email</label>
                <div className="relative group">
                  <input 
                    ref={emailInputRef}
                    type="email" 
                    required
                    value={email}
                    onChange={(e) => handleEmailChange(e.target.value)}
                    className={`w-full px-5 py-4 bg-[#eff6ff] hover:bg-[#e0eeff] border ${emailError ? 'border-red-300 bg-red-50/50' : 'border-transparent focus:border-[#3b82f6]/30'} rounded-[12px] focus:ring-4 ${emailError ? 'focus:ring-red-500/10' : 'focus:ring-[#3b82f6]/10'} focus:bg-white transition-all duration-300 text-[15px] font-medium placeholder:text-slate-400 outline-none`}
                    placeholder="votre@email.com"
                    autoComplete="email"
                  />
                  {emailError && (
                    <motion.p 
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-[12px] text-red-500 font-medium mt-1.5 ml-1"
                    >
                      {emailError}
                    </motion.p>
                  )}
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-2.5">
                  <label className="text-[15px] font-medium text-slate-900">Mot de passe</label>
                  <Link to="#" className="text-[13px] font-medium text-[#3b82f6] hover:underline">Mot de passe oublié ?</Link>
                </div>
                <div className="relative group">
                  <input 
                    type={showPassword ? "text" : "password"} 
                    required
                    value={password}
                    onChange={(e) => handlePasswordChange(e.target.value)}
                    className={`w-full px-5 py-4 bg-[#eff6ff] hover:bg-[#e0eeff] border ${passwordError ? 'border-red-300 bg-red-50/50' : 'border-transparent focus:border-[#3b82f6]/30'} rounded-[12px] focus:ring-4 ${passwordError ? 'focus:ring-red-500/10' : 'focus:ring-[#3b82f6]/10'} focus:bg-white transition-all duration-300 text-[15px] font-medium placeholder:text-slate-400 outline-none`}
                    placeholder="••••••••••••"
                  />
                  {passwordError && (
                    <motion.p 
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-[12px] text-red-500 font-medium mt-1.5 ml-1"
                    >
                      {passwordError}
                    </motion.p>
                  )}
                  <button 
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>

              <button 
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-[#3b82f6] text-white rounded-[12px] font-bold text-[16px] hover:bg-blue-600 transition-all shadow-lg shadow-blue-500/20 active:scale-[0.98] mt-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading && <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                {loading ? 'Connexion en cours...' : 'Se connecter'}
              </button>

              {/* Quick connection buttons removed as per user request */}
            </form>
          </div>

          <div className="bg-[#fcfdfe] border-t border-slate-50 p-6 text-center">
            <p className="text-slate-500 text-[14px]">
              Pas encore de compte ? <Link to="/signup" className="text-[#3b82f6] font-medium hover:underline ml-1">Créer un compte</Link>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
