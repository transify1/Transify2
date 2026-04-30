import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';

const NavigationProgressBar = () => {
  const location = useLocation();
  const [isNavigating, setIsNavigating] = useState(false);
  const [key, setKey] = useState(0);

  useEffect(() => {
    setIsNavigating(true);
    const timer = setTimeout(() => setIsNavigating(false), 500);
    setKey(prev => prev + 1);
    return () => clearTimeout(timer);
  }, [location.pathname]);

  return (
    <div className="fixed top-0 left-0 right-0 z-[9999] pointer-events-none h-1">
      <AnimatePresence>
        {isNavigating && (
          <motion.div
            key={key}
            initial={{ width: '0%', opacity: 1 }}
            animate={{ width: '100%', transition: { duration: 0.5, ease: "easeInOut" } }}
            exit={{ opacity: 0, transition: { duration: 0.3 } }}
            className="h-full bg-apple-blue shadow-[0_0_10px_rgba(0,113,227,0.5)]"
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default NavigationProgressBar;
