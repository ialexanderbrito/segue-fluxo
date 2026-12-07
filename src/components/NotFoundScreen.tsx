import React from 'react';
import { motion } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowLeft01Icon } from '@hugeicons/core-free-icons';
import { KoiSvg } from './FishToken';

interface NotFoundScreenProps {
  pathname: string;
  onGoHome: () => void;
}

export const NotFoundScreen: React.FC<NotFoundScreenProps> = ({
  pathname,
  onGoHome,
}) => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-3 sm:px-6 py-8 sm:py-12">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 280, damping: 24 }}
        className="w-full max-w-md"
      >
        <div className="bg-white/92 backdrop-blur-md rounded-3xl p-6 sm:p-8 shadow-2xl border-2 border-white text-center">
          {/* 404 + Koi */}
          <div className="flex items-center justify-center gap-3 mb-3 select-none">
            <span className="title-fluxo text-6xl sm:text-7xl font-bold leading-none">
              4
            </span>
            <motion.div
              animate={{ y: [-4, 4, -4], rotate: [-8, 8, -8] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
            >
              <KoiSvg className="w-16 h-10 sm:w-20 sm:h-12 drop-shadow-md" />
            </motion.div>
            <span className="title-fluxo text-6xl sm:text-7xl font-bold leading-none">
              4
            </span>
          </div>

          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#06214D] mb-2">
            Peixe fora d&apos;água!
          </h1>

          <p className="text-sm sm:text-base font-bold text-[#06214D]/75 mb-4">
            Essa página não existe ou nadou para outro cardume.
          </p>

          <div className="mb-6 px-3 py-2 rounded-xl bg-[#ECFBFF] border border-[#7CE3F8] text-xs font-mono font-bold text-[#0066CC] truncate">
            {pathname}
          </div>

          <button
            type="button"
            onClick={onGoHome}
            className="w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-gradient-to-b from-[#FF5630] to-[#FF3B1D] hover:brightness-105 active:scale-[0.98] text-white font-display font-bold text-base sm:text-lg shadow-[0_4px_0_#B81D00] transition cursor-pointer"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={20} strokeWidth={2.4} />
            Voltar para o Início
          </button>
        </div>
      </motion.div>
    </div>
  );
};
