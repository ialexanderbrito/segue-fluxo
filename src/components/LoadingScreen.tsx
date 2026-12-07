import React from 'react';
import { motion } from 'motion/react';
import { KoiSvg } from './FishToken';

interface LoadingScreenProps {
  message?: string;
  subtitle?: string;
  overlay?: boolean;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  message = 'Seguindo o fluxo...',
  subtitle = 'Preparando a mesa para você',
  overlay = false,
}) => {
  return (
    <div
      role="status"
      aria-live="polite"
      className={
        overlay
          ? 'fixed inset-0 z-50 flex flex-col items-center justify-center px-4 bg-[#06214D]/35 backdrop-blur-sm'
          : 'min-h-screen flex flex-col items-center justify-center px-4 py-12'
      }
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 24 }}
        className="w-full max-w-xs bg-white/94 backdrop-blur-md rounded-3xl p-6 sm:p-7 shadow-2xl border-2 border-white text-center"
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

        <p className="font-display font-bold text-lg text-[#06214D]">
          {message}
        </p>
        {subtitle && (
          <p className="mt-1 text-xs sm:text-sm font-semibold text-[#06214D]/65">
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
      </motion.div>
    </div>
  );
};
