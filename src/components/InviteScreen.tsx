import React, { useState } from 'react';
import { motion } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowLeft01Icon,
  LockPasswordIcon,
  Login01Icon,
  SparklesIcon,
  UserGroupIcon,
} from '@hugeicons/core-free-icons';
import { KoiSvg } from './FishToken';

interface InviteScreenProps {
  roomCode: string;
  isFirebaseConfigured: boolean;
  loading: boolean;
  error: string | null;
  passwordRequired?: boolean;
  onJoinRoom: (code: string, name: string, password?: string) => void;
  onBackHome: () => void;
}

export const InviteScreen: React.FC<InviteScreenProps> = ({
  roomCode,
  isFirebaseConfigured,
  loading,
  error,
  passwordRequired = false,
  onJoinRoom,
  onBackHome,
}) => {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFirebaseConfigured || loading) return;
    onJoinRoom(roomCode, name.trim() || 'Jogador', password);
  };

  return (
    <div className="safe-screen sm:px-6 py-6 sm:py-12 flex flex-col items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 280, damping: 24 }}
        className="w-full max-w-md"
      >
        {/* Logo */}
        <div className="text-center mb-6 select-none">
          <h1 className="title-fluxo title-fluid-md font-bold leading-[0.94] -rotate-2">
            SEGUE
            <br />
            O FLUXO
          </h1>
        </div>

        {/* Invite Card */}
        <div className="bg-white/92 backdrop-blur-md rounded-3xl p-5 sm:p-7 shadow-2xl border-2 border-white">
          {/* Invite Badge */}
          <div className="flex flex-col items-center text-center mb-5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ECFBFF] border border-[#7CE3F8] text-[#0066CC] text-xs font-extrabold uppercase tracking-wider mb-3">
              <HugeiconsIcon icon={SparklesIcon} size={14} strokeWidth={2.4} />
              Convite de Sala
            </div>

            <div className="flex items-center justify-center gap-3 mb-2">
              <KoiSvg className="w-10 h-6" />
              <span className="font-display font-bold text-3xl sm:text-4xl tracking-[0.2em] text-[#FF3B1D] pl-[0.2em]">
                {roomCode}
              </span>
              <KoiSvg className="w-10 h-6 -scale-x-100" />
            </div>

            <p className="text-xs sm:text-sm font-bold text-[#06214D]/75 max-w-xs">
              Você foi convidado para entrar nesta mesa! Escolha seu apelido e
              siga o fluxo.
            </p>
          </div>

          {!isFirebaseConfigured && (
            <div className="mb-4 p-3 rounded-2xl bg-[#FFF6D6] border border-[#F5C542] text-[#7A5200] text-xs sm:text-sm font-bold text-center">
              O modo multiplayer online não está configurado neste ambiente.
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-2xl bg-[#FF3B1D]/10 border border-[#FF3B1D]/30 text-[#B81D00] text-xs sm:text-sm font-bold text-center">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="invite-player-name"
                className="block text-xs font-extrabold uppercase tracking-wider text-[#0066CC] mb-1.5"
              >
                Seu Apelido na Mesa
              </label>
              <input
                id="invite-player-name"
                type="text"
                autoFocus
                maxLength={18}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Alex, Mari, Peixinho..."
                className="w-full px-4 py-3 rounded-2xl bg-[#ECFBFF] border-2 border-[#7CE3F8] focus:border-[#0066CC] focus:outline-none text-[#06214D] font-bold text-sm sm:text-base placeholder:text-[#06214D]/40 transition"
              />
            </div>

            {passwordRequired && (
              <div>
                <label
                  htmlFor="invite-room-password"
                  className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#B81D00] mb-1.5"
                >
                  <HugeiconsIcon
                    icon={LockPasswordIcon}
                    size={14}
                    strokeWidth={2.3}
                  />
                  Senha da Sala
                </label>
                <input
                  id="invite-room-password"
                  type="password"
                  autoFocus
                  maxLength={32}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Digite a senha informada pelo Host..."
                  className="w-full px-4 py-3 rounded-2xl bg-[#FFF5F2] border-2 border-[#FF5630]/60 focus:border-[#FF3B1D] focus:outline-none text-[#06214D] font-bold text-sm sm:text-base placeholder:text-[#06214D]/40 transition"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !isFirebaseConfigured}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-gradient-to-b from-[#FF5630] to-[#FF3B1D] hover:brightness-105 active:scale-[0.98] text-white font-display font-bold text-base sm:text-lg shadow-[0_4px_0_#B81D00] transition cursor-pointer disabled:opacity-60"
            >
              <HugeiconsIcon icon={Login01Icon} size={20} strokeWidth={2.2} />
              {loading ? 'Entrando na sala...' : `Entrar na Sala ${roomCode}`}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-[#7CE3F8]/60 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#0066CC] hover:text-[#06214D] transition cursor-pointer"
            >
              <HugeiconsIcon
                icon={ArrowLeft01Icon}
                size={16}
                strokeWidth={2.4}
              />
              Voltar para o início
            </button>

            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#06214D]/55">
              <HugeiconsIcon icon={UserGroupIcon} size={14} strokeWidth={2.2} />
              Multiplayer
            </span>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
