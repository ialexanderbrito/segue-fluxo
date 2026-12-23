import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { KoiSvg } from './FishToken';

interface LoadingScreenProps {
  message?: string;
  subtitle?: string;
  overlay?: boolean;
  isTvMode?: boolean;
  onCancel?: () => void;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  message = 'Seguindo o fluxo...',
  subtitle = 'Preparando a mesa para você',
  overlay = false,
  isTvMode = false,
  onCancel,
}) => {
  const [showCancel, setShowCancel] = useState(false);

  useEffect(() => {
    if (!onCancel) return;
    const timer = window.setTimeout(() => setShowCancel(true), 3500);
    return () => window.clearTimeout(timer);
  }, [onCancel]);

  useEffect(() => {
    if (!showCancel || !onCancel) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.keyCode === 10009) {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [showCancel, onCancel]);

  return (
    <div
      role="status"
      aria-live="polite"
      className={
        overlay
          ? 'fixed inset-0 z-50 flex flex-col items-center justify-center px-4 bg-[#06214D]/45 backdrop-blur-sm'
          : 'min-h-screen flex flex-col items-center justify-center px-4 py-12'
      }
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 24 }}
        className={`w-full ${
          isTvMode ? 'max-w-md p-8' : 'max-w-xs p-6 sm:p-7'
        } bg-white/96 backdrop-blur-md rounded-3xl shadow-2xl border-2 border-white text-center`}
      >
        {/* Animated Koi swimming */}
        <div className="relative mx-auto mb-4 flex items-center justify-center h-20 w-24">
          <motion.div
            animate={{
              x: [-6, 6, -6],
              y: [-3, 3, -3],
              rotate: [-6, 6, -6],
            }}
            transition={{
              duration: 1.8,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          >
            <KoiSvg className="w-20 h-12 drop-shadow-md" />
          </motion.div>

          {/* Animated water bubbles */}
          <motion.span
            aria-hidden="true"
            animate={{ y: [0, -14], opacity: [0, 0.85, 0], scale: [0.6, 1] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
            className="absolute right-2 top-3 w-2.5 h-2.5 rounded-full bg-[#7CE3F8] border border-[#0066CC]/30"
          />
          <motion.span
            aria-hidden="true"
            animate={{ y: [0, -18], opacity: [0, 0.75, 0], scale: [0.5, 0.9] }}
            transition={{
              duration: 1.4,
              delay: 0.45,
              repeat: Infinity,
              ease: 'easeOut',
            }}
            className="absolute right-5 top-1 w-2 h-2 rounded-full bg-[#7CE3F8] border border-[#0066CC]/30"
          />
        </div>

        <p
          className={`font-display font-bold text-[#06214D] ${
            isTvMode ? 'text-2xl' : 'text-lg'
          }`}
        >
          {message}
        </p>
        {subtitle && (
          <p
            className={`mt-1 font-semibold text-[#06214D]/65 ${
              isTvMode ? 'text-base' : 'text-xs sm:text-sm'
            }`}
          >
            {subtitle}
          </p>
        )}

        {/* Pulsing dots */}
        <div
          className="mt-4 flex items-center justify-center gap-1.5"
          aria-hidden="true"
        >
          {[0, 1, 2].map((dot) => (
            <motion.span
              key={dot}
              animate={{ scale: [0.7, 1.2, 0.7], opacity: [0.4, 1, 0.4] }}
              transition={{
                duration: 1,
                repeat: Infinity,
                delay: dot * 0.18,
                ease: 'easeInOut',
              }}
              className="w-2 h-2 rounded-full bg-[#0066CC]"
            />
          ))}
        </div>

        {showCancel && onCancel && (
          <button
            type="button"
            autoFocus={isTvMode}
            onClick={onCancel}
            className={`tv-focusable mt-5 w-full rounded-2xl bg-[#ECFBFF] hover:bg-[#DDF7FC] border-2 border-[#7CE3F8] text-[#002B80] font-display font-bold transition cursor-pointer ${
              isTvMode ? 'py-3 text-lg' : 'py-2.5 text-sm'
            }`}
          >
            Cancelar
          </button>
        )}
      </motion.div>
    </div>
  );
};
