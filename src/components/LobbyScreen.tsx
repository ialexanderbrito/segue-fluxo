import React, { useState } from 'react';
import { motion } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowLeft01Icon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  Copy01Icon,
  CrownIcon,
  Delete02Icon,
  Layers01Icon,
  Link01Icon,
  LockPasswordIcon,
  PlayIcon,
  PlusSignIcon,
  RoboticIcon,
  Share08Icon,
  TrophyIcon,
  UserGroupIcon,
} from '@hugeicons/core-free-icons';
import { DECK_METADATA } from '../data/decks';
import type { DeckId, RoomConfig, RoomState } from '../types/game';
import { KoiSvg } from './FishToken';

interface LobbyScreenProps {
  room: RoomState;
  isHost: boolean;
  isDemoMode: boolean;
  onUpdateConfig: (partial: Partial<RoomConfig>) => void;
  onAddBot: () => void;
  onRemoveBot: (id: string) => void;
  onStartGame: () => void;
  onLeave: () => void;
  onDeleteRoom: () => void;
}

const TIMER_PRESETS = [
  { label: 'Sem timer', value: 0 },
  { label: '15s', value: 15 },
  { label: '30s', value: 30 },
  { label: '45s', value: 45 },
  { label: '60s', value: 60 },
];

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  room,
  isHost,
  isDemoMode,
  onUpdateConfig,
  onAddBot,
  onRemoveBot,
  onStartGame,
  onLeave,
  onDeleteRoom,
}) => {
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [sharedFeedback, setSharedFeedback] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const isPresetTimer = TIMER_PRESETS.some(
    (p) => p.value === room.config.timerSeconds
  );
  const [showCustomTimer, setShowCustomTimer] = useState(!isPresetTimer);
  const [customSeconds, setCustomSeconds] = useState(
    !isPresetTimer ? String(room.config.timerSeconds) : '25'
  );

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const getInviteUrl = () => `${window.location.origin}/r/${room.code}`;

  const getShareText = () =>
    `🐟 Vem jogar Segue o Fluxo comigo!\nEntre na sala ${room.code} pelo link: ${getInviteUrl()}`;

  const copyInviteLink = async () => {
    try {
      await navigator.clipboard.writeText(getInviteUrl());
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleNativeShare = async () => {
    const url = getInviteUrl();
    const text = `🐟 Vem jogar Segue o Fluxo comigo! Código da sala: ${room.code}`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `Segue o Fluxo — Sala ${room.code}`,
          text,
          url,
        });
        setSharedFeedback(true);
        setTimeout(() => setSharedFeedback(false), 2000);
        return;
      } catch {
        // user cancelled or unsupported — fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(getShareText());
      setSharedFeedback(true);
      setTimeout(() => setSharedFeedback(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const openWhatsAppShare = () => {
    const waUrl = `https://wa.me/?text=${encodeURIComponent(getShareText())}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const toggleDeck = (deckId: DeckId) => {
    if (!isHost) return;
    const exists = room.config.decks.includes(deckId);
    if (exists && room.config.decks.length === 1) return;
    const next = exists
      ? room.config.decks.filter((d) => d !== deckId)
      : [...room.config.decks, deckId];
    onUpdateConfig({ decks: next });
  };

  const handleCustomTimerChange = (val: string) => {
    setCustomSeconds(val);
    const parsed = parseInt(val, 10);
    if (!Number.isNaN(parsed) && parsed >= 5 && parsed <= 180) {
      onUpdateConfig({ timerSeconds: parsed });
    }
  };

  const canStart = room.players.length >= 2;

  return (
    <div className="safe-screen sm:px-6 py-4 sm:py-8 flex flex-col items-center">
      <div className="w-full max-w-5xl">
        {/* Top bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 mb-5 sm:mb-6">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onLeave}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-2xl bg-white/85 hover:bg-white text-[#002B80] font-bold text-xs sm:text-sm shadow-sm transition cursor-pointer"
            >
              <HugeiconsIcon icon={ArrowLeft01Icon} size={16} strokeWidth={2.2} />
              Sair
            </button>

            {isHost && (
              <button
                type="button"
                onClick={() => {
                  if (confirmDelete) {
                    onDeleteRoom();
                  } else {
                    setConfirmDelete(true);
                    setTimeout(() => setConfirmDelete(false), 3500);
                  }
                }}
                className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-2xl font-bold text-xs sm:text-sm shadow-sm transition cursor-pointer ${
                  confirmDelete
                    ? 'bg-[#FF3B1D] text-white'
                    : 'bg-white/85 hover:bg-[#FFF4F2] text-[#B81D00]'
                }`}
              >
                <HugeiconsIcon icon={Delete02Icon} size={16} strokeWidth={2.2} />
                {confirmDelete ? 'Confirmar exclusão?' : 'Excluir Sala'}
              </button>
            )}

            {isDemoMode && (
              <span className="px-3 py-1.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-xs font-extrabold">
                Modo Demo
              </span>
            )}

            {room.password && (
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#ECFBFF] border border-[#7CE3F8] text-[#002B80] text-xs font-extrabold"
                title="Sala protegida por senha"
              >
                <HugeiconsIcon
                  icon={LockPasswordIcon}
                  size={14}
                  strokeWidth={2.3}
                  className="text-[#0066CC]"
                />
                Sala com senha
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={copyCode}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-2xl bg-[#002B80] hover:bg-[#003CA8] text-white font-display font-bold shadow-md transition cursor-pointer"
              title="Copiar código da sala"
            >
              <span className="text-[11px] uppercase tracking-wider text-[#7CE3F8]">
                Sala
              </span>
              <span className="text-base sm:text-lg tracking-widest">
                {room.code}
              </span>
              <HugeiconsIcon
                icon={copied ? CheckmarkCircle02Icon : Copy01Icon}
                size={16}
                strokeWidth={2.2}
                className={copied ? 'text-emerald-400' : 'text-[#7CE3F8]'}
              />
            </button>
          </div>
        </div>

        {/* Share Room Bar */}
        <div className="mb-5 sm:mb-6 bg-white/90 backdrop-blur-md rounded-3xl p-3.5 sm:p-4 shadow-lg border-2 border-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#0066CC]">
              Convide seu cardume
            </p>
            <p className="text-xs sm:text-sm font-bold text-[#06214D]/75 truncate">
              Compartilhe o link direto{' '}
              <span className="font-mono text-[#002B80]">/r/{room.code}</span>
            </p>
          </div>

          <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleNativeShare}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 sm:px-3.5 py-2 rounded-2xl bg-[#FF3B1D] hover:brightness-105 active:scale-[0.98] text-white font-bold text-xs sm:text-sm shadow-sm transition cursor-pointer"
              title="Compartilhar convite da sala"
            >
              <HugeiconsIcon
                icon={sharedFeedback ? CheckmarkCircle02Icon : Share08Icon}
                size={16}
                strokeWidth={2.2}
              />
              <span>{sharedFeedback ? 'Pronto!' : 'Compartilhar'}</span>
            </button>

            <button
              type="button"
              onClick={openWhatsAppShare}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 sm:px-3.5 py-2 rounded-2xl bg-[#25D366] hover:brightness-105 active:scale-[0.98] text-white font-bold text-xs sm:text-sm shadow-sm transition cursor-pointer"
              title="Enviar convite no WhatsApp"
            >
              <span>WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={copyInviteLink}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 sm:px-3.5 py-2 rounded-2xl bg-[#ECFBFF] hover:bg-[#DDF7FC] border border-[#7CE3F8] text-[#002B80] font-bold text-xs sm:text-sm transition cursor-pointer"
              title="Copiar link de convite"
            >
              <HugeiconsIcon
                icon={copiedLink ? CheckmarkCircle02Icon : Link01Icon}
                size={16}
                strokeWidth={2.2}
                className={copiedLink ? 'text-emerald-600' : 'text-[#0066CC]'}
              />
              <span>{copiedLink ? 'Copiado!' : 'Link'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
          {/* Left Column: Players (4-8) */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="lg:col-span-5 bg-white/92 backdrop-blur-md rounded-3xl p-5 sm:p-6 shadow-xl border-2 border-white flex flex-col"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#002B80] flex items-center gap-2">
                <HugeiconsIcon
                  icon={UserGroupIcon}
                  size={20}
                  strokeWidth={2.2}
                  className="text-[#FF3B1D]"
                />
                Cardume ({room.players.length}/8)
              </h2>
              {isDemoMode && room.players.length < 8 && (
                <button
                  type="button"
                  onClick={onAddBot}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#ECFBFF] hover:bg-[#DDF7FC] text-[#0066CC] text-xs font-extrabold border border-[#7CE3F8] transition cursor-pointer"
                >
                  <HugeiconsIcon icon={PlusSignIcon} size={14} strokeWidth={2.5} />
                  Bot
                </button>
              )}
            </div>

            <div className="space-y-2 flex-1">
              {room.players.map((player) => (
                <motion.div
                  key={player.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex items-center justify-between p-2.5 sm:p-3 rounded-2xl bg-[#ECFBFF] border border-[#B8F2FF]"
                >
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <div
                      className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-white shadow-sm shrink-0"
                      style={{ backgroundColor: player.avatarColor }}
                    >
                      <KoiSvg className="w-5 sm:w-6 h-auto brightness-200" />
                    </div>
                    <p className="font-bold text-sm sm:text-base text-[#06214D] truncate flex items-center gap-1.5">
                      <span className="truncate">{player.name}</span>
                      {player.isHost && (
                        <HugeiconsIcon
                          icon={CrownIcon}
                          size={16}
                          strokeWidth={2.2}
                          className="text-amber-500 shrink-0"
                        />
                      )}
                      {player.isBot && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-white text-[10px] font-extrabold text-[#0066CC] shrink-0">
                          <HugeiconsIcon icon={RoboticIcon} size={11} strokeWidth={2.2} />
                          BOT
                        </span>
                      )}
                    </p>
                  </div>

                  {isDemoMode && player.isBot && room.players.length > 2 && (
                    <button
                      type="button"
                      onClick={() => onRemoveBot(player.id)}
                      className="p-1.5 rounded-lg text-[#06214D]/40 hover:text-[#FF3B1D] hover:bg-white transition cursor-pointer shrink-0"
                      title="Remover bot"
                    >
                      <HugeiconsIcon icon={Delete02Icon} size={16} strokeWidth={2.2} />
                    </button>
                  )}
                </motion.div>
              ))}
            </div>

            <p className="mt-4 text-xs font-semibold text-[#06214D]/65 text-center">
              Ideal para 4 a 8 jogadores. Compartilhe o código{' '}
              <strong className="text-[#002B80]">{room.code}</strong> com a mesa!
            </p>
          </motion.div>

          {/* Right Column: Settings & Decks */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="lg:col-span-7 bg-white/92 backdrop-blur-md rounded-3xl p-5 sm:p-6 shadow-xl border-2 border-white flex flex-col justify-between gap-5 sm:gap-6"
          >
            <div className="space-y-5 sm:space-y-6">
              {/* Decks */}
              <div>
                <h3 className="font-display text-base sm:text-lg font-bold text-[#002B80] flex items-center gap-2 mb-3">
                  <HugeiconsIcon
                    icon={Layers01Icon}
                    size={20}
                    strokeWidth={2.2}
                    className="text-[#19B5E8]"
                  />
                  Baralhos da Partida
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                  {(Object.keys(DECK_METADATA) as DeckId[]).map((deckId) => {
                    const meta = DECK_METADATA[deckId];
                    const selected = room.config.decks.includes(deckId);
                    return (
                      <button
                        key={deckId}
                        type="button"
                        disabled={!isHost}
                        onClick={() => toggleDeck(deckId)}
                        className={`text-left p-3.5 rounded-2xl border-2 transition cursor-pointer relative overflow-hidden ${
                          selected
                            ? 'border-[#FF3B1D] shadow-md scale-[1.01]'
                            : 'border-transparent opacity-60 hover:opacity-85'
                        }`}
                        style={{
                          background: `linear-gradient(135deg, ${meta.accentFrom}, ${meta.accentTo})`,
                        }}
                      >
                        <span className="inline-block px-2 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-extrabold uppercase tracking-wider mb-1.5">
                          {meta.badge}
                        </span>
                        <p className="font-display font-bold text-white text-sm leading-tight pr-5">
                          {meta.name}
                        </p>
                        <p className="text-[11px] text-white/85 mt-1 leading-snug">
                          {meta.subtitle}
                        </p>
                        {selected && (
                          <span className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-[#FF3B1D] text-white flex items-center justify-center shadow">
                            <HugeiconsIcon
                              icon={CheckmarkCircle02Icon}
                              size={16}
                              strokeWidth={2.2}
                            />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Win Condition & Timer */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-[#ECFBFF] border border-[#B8F2FF]">
                  <label className="text-xs font-extrabold uppercase tracking-wider text-[#0066CC] flex items-center gap-1.5 mb-2.5">
                    <HugeiconsIcon
                      icon={TrophyIcon}
                      size={16}
                      strokeWidth={2.2}
                      className="text-[#FF3B1D]"
                    />
                    Duração da Partida
                  </label>
                  <div className="flex gap-1.5 mb-2.5">
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() => onUpdateConfig({ winCondition: 'rounds' })}
                      className={`flex-1 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                        room.config.winCondition === 'rounds'
                          ? 'bg-[#002B80] text-white'
                          : 'bg-white text-[#06214D]'
                      }`}
                    >
                      Por Rodadas
                    </button>
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() =>
                        onUpdateConfig({ winCondition: 'fish_limit' })
                      }
                      className={`flex-1 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                        room.config.winCondition === 'fish_limit'
                          ? 'bg-[#002B80] text-white'
                          : 'bg-white text-[#06214D]'
                      }`}
                    >
                      Limite Peixes
                    </button>
                  </div>

                  {room.config.winCondition === 'rounds' ? (
                    <div className="flex gap-1.5">
                      {[8, 10, 15].map((n) => (
                        <button
                          key={n}
                          type="button"
                          disabled={!isHost}
                          onClick={() => onUpdateConfig({ maxRounds: n })}
                          className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                            room.config.maxRounds === n
                              ? 'bg-[#19B5E8] text-white'
                              : 'bg-white/80 text-[#06214D]'
                          }`}
                        >
                          {n} rod.
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="flex gap-1.5">
                      {[3, 5, 7].map((n) => (
                        <button
                          key={n}
                          type="button"
                          disabled={!isHost}
                          onClick={() => onUpdateConfig({ fishLimit: n })}
                          className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                            room.config.fishLimit === n
                              ? 'bg-[#19B5E8] text-white'
                              : 'bg-white/80 text-[#06214D]'
                          }`}
                        >
                          {n} peixes
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Timer with 15s + Custom */}
                <div className="p-4 rounded-2xl bg-[#ECFBFF] border border-[#B8F2FF]">
                  <label className="text-xs font-extrabold uppercase tracking-wider text-[#0066CC] flex items-center gap-1.5 mb-2.5">
                    <HugeiconsIcon
                      icon={Clock01Icon}
                      size={16}
                      strokeWidth={2.2}
                      className="text-[#19B5E8]"
                    />
                    Timer por Rodada
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {TIMER_PRESETS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={!isHost}
                        onClick={() => {
                          setShowCustomTimer(false);
                          onUpdateConfig({ timerSeconds: opt.value });
                        }}
                        className={`py-1.5 px-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                          !showCustomTimer && room.config.timerSeconds === opt.value
                            ? 'bg-[#002B80] text-white'
                            : 'bg-white text-[#06214D]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() => {
                        setShowCustomTimer(true);
                        const parsed = parseInt(customSeconds, 10) || 25;
                        onUpdateConfig({ timerSeconds: parsed });
                      }}
                      className={`py-1.5 px-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                        showCustomTimer
                          ? 'bg-[#19B5E8] text-white'
                          : 'bg-white text-[#06214D]'
                      }`}
                    >
                      Outro
                    </button>
                  </div>

                  {showCustomTimer && (
                    <div className="mt-2.5 flex items-center gap-2">
                      <input
                        type="number"
                        min={5}
                        max={180}
                        disabled={!isHost}
                        value={customSeconds}
                        onChange={(e) => handleCustomTimerChange(e.target.value)}
                        className="w-20 px-3 py-1.5 rounded-xl bg-white border-2 border-[#7CE3F8] focus:border-[#0066CC] focus:outline-none text-center font-display font-bold text-sm text-[#002B80]"
                      />
                      <span className="text-xs font-bold text-[#06214D]/75">
                        segundos (5 a 180s)
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Start Button */}
            <div>
              {isHost ? (
                <button
                  type="button"
                  disabled={!canStart}
                  onClick={onStartGame}
                  className="w-full flex items-center justify-center gap-2 py-3.5 sm:py-4 px-6 rounded-2xl bg-gradient-to-b from-[#FF5630] to-[#FF3B1D] hover:brightness-105 active:scale-[0.98] text-white font-display font-bold text-lg sm:text-xl shadow-[0_5px_0_#B81D00] transition cursor-pointer disabled:opacity-50"
                >
                  <HugeiconsIcon icon={PlayIcon} size={20} strokeWidth={2.4} />
                  Começar Partida!
                </button>
              ) : (
                <div className="text-center py-3.5 px-4 rounded-2xl bg-[#ECFBFF] text-[#0066CC] font-bold text-sm">
                  Aguardando o Host iniciar a partida...
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};
