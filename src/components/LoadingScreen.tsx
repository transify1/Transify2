import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '../lib/supabase';

export default function LoadingScreen() {
  const [showFailsafe, setShowFailsafe] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowFailsafe(true);
    }, 7000); // Show after 7 seconds of loading
    return () => clearTimeout(timer);
  }, []);

  const handleReset = async () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
      await supabase.auth.signOut();
      window.location.href = '/login';
    } catch (e) {
      window.location.reload();
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center font-sans">
      <motion.div 
        animate={{ 
          scale: [1, 1.1, 1],
          opacity: [0.5, 1, 0.5]
        }}
        transition={{ 
          duration: 2, 
          repeat: Infinity,
          ease: "easeInOut" 
        }}
        className="w-20 h-20 bg-blue-50 rounded-3xl flex items-center justify-center mb-8"
      >
        <div className="w-10 h-10 border-4 border-blue-500/10 border-t-blue-600 rounded-full animate-spin" />
      </motion.div>
      
      <h2 className="text-3xl font-black text-slate-900 tracking-tight mb-2">Transify.</h2>
      <p className="text-slate-400 font-medium max-w-xs mx-auto">
        Préparation de votre univers logistique...
      </p>

      {showFailsafe && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-12 p-6 bg-slate-50 rounded-[24px] border border-slate-100 max-w-sm w-full"
        >
          <p className="text-[13px] text-slate-500 mb-4 font-medium italic">
            Cela prend plus de temps que prévu ?
          </p>
          <button
            onClick={handleReset}
            className="w-full py-3.5 bg-white border border-slate-200 text-slate-900 rounded-xl text-sm font-bold shadow-sm hover:bg-slate-50 transition-all active:scale-95"
          >
            Réinitialiser la session
          </button>
          <p className="mt-3 text-[11px] text-slate-400">
            Ceci vous déconnectera pour résoudre d'éventuels conflits de session.
          </p>
        </motion.div>
      )}
    </div>
  );
}
