import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Mail, Lock, User, Eye, EyeOff, Globe, Phone, ArrowRight, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import Logo from '../../components/Logo';
import { WEST_AFRICAN_COUNTRIES } from '../../constants';
import { supabase } from '../../lib/supabase';

// Memoized Role Selector
const RoleSelector = React.memo(({ role, setRole }: { role: 'client' | 'transitaire', setRole: (r: 'client' | 'transitaire') => void }) => (
  <div className="flex p-1 bg-[#f1f5f9] rounded-[14px] mb-8">
    <button 
      type="button"
      onClick={() => setRole('client')}
      className={`flex-1 py-3 rounded-[11px] text-[15px] font-medium transition-all duration-200 ${role === 'client' ? 'bg-white text-[#3b82f6] shadow-sm scale-[1.02]' : 'text-slate-500 hover:text-slate-700'}`}
    >
      Client
    </button>
    <button 
      type="button"
      onClick={() => setRole('transitaire')}
      className={`flex-1 py-3 rounded-[11px] text-[15px] font-medium transition-all duration-200 ${role === 'transitaire' ? 'bg-white text-[#3b82f6] shadow-sm scale-[1.02]' : 'text-slate-500 hover:text-slate-700'}`}
    >
      Transitaire
    </button>
  </div>
));

export default function SignupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [role, setRole] = useState<'client' | 'transitaire'>('client');
  const [country, setCountry] = useState(WEST_AFRICAN_COUNTRIES[0].name);
  const [phoneIndicator, setPhoneIndicator] = useState(WEST_AFRICAN_COUNTRIES[0].indicator);
  const [phone, setPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Real-time validation states
  const [nameError, setNameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmPasswordError, setConfirmPasswordError] = useState<string | null>(null);

  const { setUser } = useApp();

  // Validation logic
  const validateEmail = (val: string) => {
    if (!val) return "L'email est requis";
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(val)) return "Format d'email invalide";
    return null;
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (val.length > 0 && val.length < 2) {
      setNameError("Nom trop court");
    } else {
      setNameError(null);
    }
  };

  const handleEmailChange = (val: string) => {
    setEmail(val);
    if (val.length > 0) {
      setEmailError(validateEmail(val));
    } else {
      setEmailError(null);
    }
  };

  const handlePhoneChange = (val: string) => {
    const numeric = val.replace(/\D/g, '');
    setPhone(numeric);
    if (numeric.length > 0 && numeric.length < 8) {
      setPhoneError("Numéro invalide");
    } else {
      setPhoneError(null);
    }
  };

  const handlePasswordChange = (val: string) => {
    setPassword(val);
    if (val.length > 0 && val.length < 6) {
      setPasswordError("Minimum 6 caractères");
    } else {
      setPasswordError(null);
    }
    // Re-validate confirm password if it's already filled
    if (confirmPassword && val !== confirmPassword) {
      setConfirmPasswordError("Les mots de passe ne correspondent pas");
    } else {
      setConfirmPasswordError(null);
    }
  };

  const handleConfirmPasswordChange = (val: string) => {
    setConfirmPassword(val);
    if (val !== password) {
      setConfirmPasswordError("Les mots de passe ne correspondent pas");
    } else {
      setConfirmPasswordError(null);
    }
  };

  const navigate = useNavigate();
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Prefetch for speed
  useEffect(() => {
    const prefetch = () => {
      // Warm up the dashboard components
      if (role === 'transitaire') {
        import('../Transitaire/Dashboard');
      } else {
        import('../Client/Dashboard');
      }
    };
    prefetch();
    nameInputRef.current?.focus();
  }, [role]);

  const handleSignup = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || isSuccess) return;

    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      return;
    }

    if (role === 'transitaire') {
      navigate('/register/transitaire', { 
        state: { name, email, password, country, phone, phoneIndicator } 
      });
      return;
    }

    setIsSubmitting(true);
    setError(null);
    
    try {
      // 1. Check if email already has a profile/role to prevent cross-role signup
      const { data: existingProfile, error: checkError } = await supabase
        .from('profiles')
        .select('role')
        .eq('email', email.trim())
        .maybeSingle();

      if (checkError) {
        console.error("Error checking existing email:", checkError);
      }

      if (existingProfile) {
        setIsSubmitting(false);
        setError(`Cet email est déjà associé à un compte ${existingProfile.role}.`);
        return;
      }

      const { data, error: authError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            name,
            role,
          }
        }
      });

      if (authError) {
        setIsSubmitting(false);
        if (authError.message.includes('already registered') || authError.message.includes('already exists')) {
          setError('Email déjà utilisé.');
          return;
        }
        throw authError;
      }

      if (data.user) {
        const { error: profileError } = await supabase
          .from('profiles')
          .upsert({
            id: data.user.id,
            name,
            email: email.trim(),
            role,
            country,
            phone: `${phoneIndicator} ${phone.trim()}`,
            profile_progress: 15
          });

        if (profileError) throw profileError;

        setIsSuccess(true);
        setTimeout(() => {
          navigate('/client/dashboard', { replace: true });
        }, 800);
      }
    } catch (err: any) {
      setError(err.message || "Erreur d'inscription.");
      setIsSubmitting(false);
    }
  }, [name, email, password, confirmPassword, role, country, phone, phoneIndicator, navigate, isSubmitting, isSuccess]);

  return (
    <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-6 font-sans">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-[480px] w-full"
      >
        <div className="bg-white rounded-[24px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 overflow-hidden">
          <div className="p-8 md:p-10">
            {/* Header Logo */}
            <div className="flex justify-center mb-6">
              <Logo size={48} />
            </div>

            <div className="text-center mb-8">
              <h2 className="text-[24px] font-bold text-slate-900 mb-2">Créez votre compte Transify</h2>
              <p className="text-slate-500 text-[15px]">Lancez votre logistique en quelques minutes</p>
            </div>

            {/* Role Selector */}
            <RoleSelector role={role} setRole={setRole} />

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

            <form onSubmit={handleSignup} className="space-y-5">
              <div>
                <label className="block text-[15px] font-medium text-slate-900 mb-2">Nom complet *</label>
                <input 
                  ref={nameInputRef}
                  type="text" 
                  required
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  className={`w-full px-5 py-3.5 bg-[#f1f5f9] hover:bg-[#e2e8f0] border ${nameError ? 'border-red-300 bg-red-50/50' : 'border-transparent focus:border-[#3b82f6]/30'} rounded-[12px] focus:ring-4 ${nameError ? 'focus:ring-red-500/10' : 'focus:ring-[#3b82f6]/10'} focus:bg-white transition-all duration-300 text-[15px] font-medium placeholder:text-slate-400 outline-none`}
                  placeholder="Ex: Mamadou Diallo"
                  autoComplete="name"
                />
                {nameError && (
                  <motion.p initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="text-[11px] text-red-500 font-medium mt-1 ml-1">{nameError}</motion.p>
                )}
              </div>

              <div>
                <label className="block text-[15px] font-medium text-slate-900 mb-2">Pays de résidence *</label>
                <div className="relative group">
                  <Globe className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#3b82f6] transition-colors" size={18} />
                  <select 
                    value={country}
                    onChange={(e) => {
                      const countryName = e.target.value;
                      const c = WEST_AFRICAN_COUNTRIES.find(item => item.name === countryName);
                      setCountry(countryName);
                      if (c) setPhoneIndicator(c.indicator);
                    }}
                    className="w-full pl-12 pr-10 py-3.5 bg-[#f1f5f9] border-none rounded-[12px] focus:ring-2 focus:ring-[#3b82f6]/20 focus:bg-white transition-all text-[15px] font-medium appearance-none"
                  >
                    {WEST_AFRICAN_COUNTRIES.map(c => (
                      <option key={c.code} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                  <ArrowRight size={16} className="absolute right-4 top-1/2 -translate-y-1/2 rotate-90 text-slate-400 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-[15px] font-medium text-slate-900 mb-2">Téléphone *</label>
                <div className="flex gap-2">
                  <div className="relative group w-[100px] shrink-0">
                    <select
                      value={phoneIndicator}
                      onChange={(e) => setPhoneIndicator(e.target.value)}
                      className="w-full px-3 py-3.5 bg-[#f1f5f9] border-none rounded-[12px] focus:ring-2 focus:ring-[#3b82f6]/20 focus:bg-white transition-all text-[14px] font-bold appearance-none text-center"
                    >
                      {WEST_AFRICAN_COUNTRIES.map(c => (
                        <option key={c.code} value={c.indicator}>{c.indicator}</option>
                      ))}
                    </select>
                  </div>
                  <div className="relative group flex-1">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#3b82f6] transition-colors" size={18} />
                    <input 
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => handlePhoneChange(e.target.value)}
                      className={`w-full pl-12 pr-5 py-3.5 bg-[#f1f5f9] hover:bg-[#e2e8f0] border ${phoneError ? 'border-red-300 bg-red-50/50' : 'border-transparent focus:border-[#3b82f6]/30'} rounded-[12px] focus:ring-4 ${phoneError ? 'focus:ring-red-500/10' : 'focus:ring-[#3b82f6]/10'} focus:bg-white transition-all duration-300 text-[15px] font-medium placeholder:text-slate-400 outline-none`}
                      placeholder="77 000 00 00"
                    />
                    {phoneError && (
                      <motion.p initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="text-[11px] text-red-500 font-medium mt-1 ml-1">{phoneError}</motion.p>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[15px] font-medium text-slate-900 mb-2">Adresse email</label>
                <input 
                  type="email" 
                  required
                  value={email}
                  onChange={(e) => handleEmailChange(e.target.value)}
                  className={`w-full px-5 py-3.5 bg-[#f1f5f9] hover:bg-[#e2e8f0] border ${emailError ? 'border-red-300 bg-red-50/50' : 'border-transparent focus:border-[#3b82f6]/30'} rounded-[12px] focus:ring-4 ${emailError ? 'focus:ring-red-500/10' : 'focus:ring-[#3b82f6]/10'} focus:bg-white transition-all duration-300 text-[15px] font-medium placeholder:text-slate-400 outline-none`}
                  placeholder="vous@exemple.com"
                />
                {emailError && (
                  <motion.p initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="text-[11px] text-red-500 font-medium mt-1 ml-1">{emailError}</motion.p>
                )}
              </div>

              <div>
                <label className="block text-[15px] font-medium text-slate-900 mb-2">Mot de passe</label>
                <div className="relative group">
                  <input 
                    type={showPassword ? "text" : "password"} 
                    required
                    value={password}
                    onChange={(e) => handlePasswordChange(e.target.value)}
                    className={`w-full px-5 py-3.5 bg-[#f1f5f9] hover:bg-[#e2e8f0] border ${passwordError ? 'border-red-300 bg-red-50/50' : 'border-transparent focus:border-[#3b82f6]/30'} rounded-[12px] focus:ring-4 ${passwordError ? 'focus:ring-red-500/10' : 'focus:ring-[#3b82f6]/10'} focus:bg-white transition-all duration-300 text-[15px] font-medium placeholder:text-slate-400 outline-none`}
                    placeholder="••••••••••••"
                  />
                  <button 
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                {passwordError && (
                  <motion.p initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="text-[11px] text-red-500 font-medium mt-1 ml-1">{passwordError}</motion.p>
                )}
                <div className="mt-2 flex items-center gap-2 text-[10px] text-slate-400 font-medium uppercase tracking-wider px-1">
                  <AlertTriangle size={12} className="text-apple-blue" />
                  <span>Minimum 6 caractères</span>
                </div>
              </div>

              <div>
                <label className="block text-[15px] font-medium text-slate-900 mb-2">Confirmer le mot de passe</label>
                <div className="relative group">
                  <input 
                    type={showPassword ? "text" : "password"} 
                    required
                    value={confirmPassword}
                    onChange={(e) => handleConfirmPasswordChange(e.target.value)}
                    className={`w-full px-5 py-3.5 bg-[#f1f5f9] hover:bg-[#e2e8f0] border ${confirmPasswordError ? 'border-red-300 bg-red-50/50' : 'border-transparent focus:border-[#3b82f6]/30'} rounded-[12px] focus:ring-4 ${confirmPasswordError ? 'focus:ring-red-500/10' : 'focus:ring-[#3b82f6]/10'} focus:bg-white transition-all duration-300 text-[15px] font-medium placeholder:text-slate-400 outline-none`}
                    placeholder="••••••••••••"
                  />
                </div>
                {confirmPasswordError && (
                  <motion.p initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="text-[11px] text-red-500 font-medium mt-1 ml-1">{confirmPasswordError}</motion.p>
                )}
              </div>

              <div className="flex items-center gap-3 py-2">
                <input 
                  type="checkbox" 
                  id="terms"
                  checked={acceptTerms}
                  onChange={(e) => setAcceptTerms(e.target.checked)}
                  className="w-5 h-5 rounded-[6px] border-slate-200 text-[#3b82f6] focus:ring-[#3b82f6]/20"
                />
                <label htmlFor="terms" className="text-[14px] text-slate-500">
                  J'accepte les <Link to="#" className="text-[#3b82f6] hover:underline">Conditions d'utilisation</Link>
                </label>
              </div>

              <button 
                type="submit"
                disabled={!acceptTerms || isSubmitting || isSuccess}
                className="w-full py-4 bg-[#3b82f6] text-white rounded-[12px] font-bold text-[16px] hover:bg-blue-600 transition-all shadow-lg shadow-blue-500/20 active:scale-[0.98] mt-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                      <path d="M21 12a9 9 0 11-6.219-8.56" />
                    </svg>
                  </motion.div>
                ) : isSuccess ? (
                  "Compte créé !"
                ) : (
                  "Créer mon compte gratuit"
                )}
              </button>
            </form>
          </div>

          <div className="bg-[#fcfdfe] border-t border-slate-50 p-6 text-center">
            <p className="text-slate-500 text-[14px]">
              Déjà un compte ? <Link to="/login" className="text-[#3b82f6] font-medium hover:underline ml-1">Se connecter</Link>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
