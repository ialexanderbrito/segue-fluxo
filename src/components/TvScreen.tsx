import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import confetti from 'canvas-confetti';
import { QRCodeSVG } from 'qrcode.react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowRight01Icon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  CrownIcon,
  FullScreenIcon,
  Logout01Icon,
  PlayIcon,
  RefreshIcon,
  SparklesIcon,
  TrophyIcon,
  Tv01Icon,
  UserGroupIcon,
  ViewIcon,
  VolumeHighIcon,
  VolumeMute01Icon,
} from '@hugeicons/core-free-icons';
import { FishToken } from './FishToken';
import { DECK_METADATA } from '../data/decks';
import { tvSounds } from '../lib/soundEffects';
import type { RoomState } from '../types/game';

interface TvScreenProps {
  room: RoomState;
  isTvHost: boolean;
  isTvMode?: boolean;
  onStartGame: () => void;
  onRevealAnswers: () => void;
  onConfirmScoring: () => void;
  onNextRound: () => void;
  onRestart: () => void;
  onCloseTv: () => void;
}

export const TvScreen: React.FC<TvScreenProps> = ({
  room,
  isTvHost,
  isTvMode = false,
  onStartGame,
  onRevealAnswers,
  onConfirmScoring,
  onNextRound,
  onRestart,
  onCloseTv,
}) => {
  const [muted, setMuted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [revealStage, setRevealStage] = useState<0 | 1 | 2>(0);
  const [confirmClose, setConfirmClose] = useState(false);

  const screenRef = useRef<HTMLDivElement>(null);
  const prevPlayerCountRef = useRef(room.players.length);
  const prevAllAnsweredRef = useRef(false);

  // Navegação por setas (controle remoto da TV) entre os botões do Telão
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key !== 'ArrowDown' &&
        e.key !== 'ArrowRight' &&
        e.key !== 'ArrowUp' &&
        e.key !== 'ArrowLeft'
      ) {
        return;
      }
      const root = screenRef.current;
      if (!root) return;
      const focusables = Array.from(
        root.querySelectorAll<HTMLElement>('button:not([disabled])')
      );
      if (focusables.length === 0) return;
      e.preventDefault();
      const currentIndex = focusables.indexOf(
        document.activeElement as HTMLElement
      );
      const delta =
        e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1;
      const nextIndex =
        currentIndex === -1
          ? 0
          : (currentIndex + delta + focusables.length) % focusables.length;
      focusables[nextIndex]?.focus();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const inviteUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return `${window.location.origin}/r/${room.code}`;
  }, [room.code]);

  const round = room.currentRound;
  const answeredCount = round ? Object.keys(round.answers).length : 0;
  const allAnswered =
    Boolean(round) &&
    room.players.length > 0 &&
    answeredCount >= room.players.length;

  const sortedPlayers = useMemo(
    () => [...room.players].sort((a, b) => a.fish - b.fish),
    [room.players]
  );

  // Som quando um novo jogador entra no lobby
  useEffect(() => {
    if (room.players.length > prevPlayerCountRef.current) {
      tvSounds.playPlayerJoin(muted);
    }
    prevPlayerCountRef.current = room.players.length;
  }, [room.players.length, muted]);

  // Som quando todos respondem
  useEffect(() => {
    if (room.phase === 'answering' && allAnswered && !prevAllAnsweredRef.current) {
      tvSounds.playAllAnswered(muted);
    }
    if (room.phase !== 'answering') {
      prevAllAnsweredRef.current = false;
    } else {
      prevAllAnsweredRef.current = allAnswered;
    }
  }, [room.phase, allAnswered, muted]);

  // Timer da rodada + tique-taque nos últimos 10s
  useEffect(() => {
    if (
      room.phase !== 'answering' ||
      !round ||
      room.config.timerSeconds <= 0
    ) {
      setSecondsLeft(null);
      return;
    }

    let lastTick = -1;
    const update = () => {
      const elapsed = Math.floor((Date.now() - round.startedAt) / 1000);
      const remaining = Math.max(0, room.config.timerSeconds - elapsed);
      setSecondsLeft(remaining);
      if (remaining > 0 && remaining <= 10 && remaining !== lastTick && !allAnswered) {
        lastTick = remaining;
        tvSounds.playTick(muted, remaining <= 3);
      }
    };

    update();
    const interval = window.setInterval(update, 350);
    return () => window.clearInterval(interval);
  }, [room.phase, round, room.config.timerSeconds, muted, allAnswered]);

  // Revelação dramática em etapas na fase round_result
  useEffect(() => {
    if (room.phase !== 'round_result' || !round) {
      setRevealStage(0);
      return;
    }

    setRevealStage(0);
    tvSounds.playSuspensePulse(muted);

    const t1 = window.setTimeout(() => {
      setRevealStage(1);
      if (round.penalizedPlayerIds.length > 0) {
        tvSounds.playFishPenalty(muted);
      } else {
        tvSounds.playMajorityWin(muted);
      }
    }, 1250);

    const t2 = window.setTimeout(() => {
      setRevealStage(2);
      tvSounds.playMajorityWin(muted);
    }, 3300);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [room.phase, round?.number, muted]);

  // Confete + fanfarra ao finalizar o jogo
  useEffect(() => {
    if (room.phase !== 'finished') return;
    tvSounds.playVictoryFanfare(muted);
    const end = Date.now() + 2600;
    const frame = () => {
      confetti({
        particleCount: 4,
        angle: 60,
        spread: 60,
        origin: { x: 0 },
        colors: ['#FF3B1D', '#FFE600', '#19B5E8', '#FFFFFF'],
      });
      confetti({
        particleCount: 4,
        angle: 120,
        spread: 60,
        origin: { x: 1 },
        colors: ['#FF3B1D', '#FFE600', '#19B5E8', '#FFFFFF'],
      });
      if (Date.now() < end) requestAnimationFrame(frame);
    };
    frame();
  }, [room.phase, muted]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const vipPlayer =
    room.players.find((p) => p.id === (room.vipId || room.hostId)) ?? null;
  const deckInfo = round ? DECK_METADATA[round.card.deck] : null;
  const minFish = sortedPlayers[0]?.fish ?? 0;
  const winners = sortedPlayers.filter((p) => p.fish === minFish);

  return (
    <div
      ref={screenRef}
      className={`min-h-screen w-full flex flex-col justify-between gap-5 ${
        isTvMode ? 'safe-tv-screen' : 'px-5 py-4 sm:px-8 sm:py-6'
      }`}
    >
      {/* Top Bar do Telão */}
      <header className="flex items-center justify-between gap-4 bg-white/90 backdrop-blur-md rounded-3xl px-5 py-3 shadow-lg border-2 border-white">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#002B80] to-[#0066CC] text-white flex items-center justify-center shadow-sm">
            <HugeiconsIcon icon={Tv01Icon} size={22} strokeWidth={2.2} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-xl text-[#002B80] tracking-tight">
                SEGUE O FLUXO
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#FFE600] text-[#002B80] text-xs font-extrabold uppercase tracking-wider">
                Telão Presencial
              </span>
            </div>
            <p className="text-xs font-bold text-[#06214D]/65">
              {vipPlayer
                ? `VIP no controle: ${vipPlayer.name}`
                : 'Aguardando o 1º jogador (VIP) entrar pelo celular'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {room.phase !== 'lobby' && (
            <div className="hidden md:flex items-center gap-2.5 bg-[#ECFBFF] border border-[#7CE3F8] rounded-2xl px-3 py-1.5">
              <QRCodeSVG value={inviteUrl} size={36} bgColor="transparent" fgColor="#002B80" />
              <div className="leading-tight">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#0066CC]">
                  Sala
                </div>
                <div className="font-display font-bold text-base tracking-widest text-[#FF3B1D]">
                  {room.code}
                </div>
              </div>
            </div>
          )}

          {round && room.phase !== 'lobby' && (
            <div className="px-3.5 py-2 rounded-2xl bg-[#002B80] text-white font-display font-bold text-sm">
              Rodada {round.number}
              {room.config.winCondition === 'rounds'
                ? `/${room.config.maxRounds}`
                : ''}
            </div>
          )}

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="p-2.5 rounded-2xl bg-[#ECFBFF] hover:bg-[#DDF7FC] text-[#002B80] border border-[#7CE3F8] transition cursor-pointer"
            title={muted ? 'Ativar sons' : 'Silenciar sons'}
            aria-label={muted ? 'Ativar sons' : 'Silenciar sons'}
          >
            <HugeiconsIcon
              icon={muted ? VolumeMute01Icon : VolumeHighIcon}
              size={20}
              strokeWidth={2.2}
            />
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-2.5 rounded-2xl bg-[#ECFBFF] hover:bg-[#DDF7FC] text-[#002B80] border border-[#7CE3F8] transition cursor-pointer"
            title="Tela cheia"
            aria-label="Alternar tela cheia"
          >
            <HugeiconsIcon icon={FullScreenIcon} size={20} strokeWidth={2.2} />
          </button>

          <button
            type="button"
            onClick={() => {
              if (!isTvHost || confirmClose) {
                onCloseTv();
              } else {
                setConfirmClose(true);
                window.setTimeout(() => setConfirmClose(false), 3500);
              }
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl font-bold text-xs transition cursor-pointer ${
              confirmClose
                ? 'bg-[#FF3B1D] text-white'
                : 'bg-[#FF3B1D]/10 hover:bg-[#FF3B1D]/20 text-[#B81D00]'
            }`}
          >
            <HugeiconsIcon icon={Logout01Icon} size={16} strokeWidth={2.2} />
            {isTvHost
              ? confirmClose
                ? 'Confirmar encerramento?'
                : 'Encerrar Sala'
              : 'Sair do Telão'}
          </button>
        </div>
      </header>

      {/* Conteúdo Principal do Telão */}
      <main className="flex-1 flex flex-col justify-center">
        <AnimatePresence mode="wait">
          {/* ==================== FASE 1: LOBBY ==================== */}
          {room.phase === 'lobby' && (
            <motion.div
              key="tv-lobby"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch max-w-6xl w-full mx-auto"
            >
              {/* Coluna do QR Code Gigante */}
              <div className="lg:col-span-5 bg-white/95 backdrop-blur-md rounded-[2rem] p-7 shadow-2xl border-2 border-white flex flex-col items-center justify-center text-center">
                <span className="px-4 py-1.5 rounded-full bg-[#ECFBFF] border border-[#7CE3F8] text-[#0066CC] text-sm font-extrabold uppercase tracking-wider mb-4">
                  Aponte a câmera do celular
                </span>
                <div className="p-5 rounded-3xl bg-white shadow-inner border-4 border-[#7CE3F8] mb-5">
                  <QRCodeSVG
                    value={inviteUrl}
                    size={isTvMode ? 280 : 220}
                    bgColor="#FFFFFF"
                    fgColor="#002B80"
                    level="M"
                  />
                </div>
                <div className="text-sm font-extrabold uppercase tracking-widest text-[#0066CC] mb-1">
                  Ou digite o código da sala
                </div>
                <div className="font-display font-bold text-6xl sm:text-7xl tracking-[0.2em] text-[#FF3B1D] pl-3">
                  {room.code}
                </div>
                <p className="mt-3 text-sm font-bold text-[#06214D]/70 break-all">
                  {inviteUrl}
                </p>
              </div>

              {/* Coluna dos Jogadores na Sala */}
              <div className="lg:col-span-7 bg-white/95 backdrop-blur-md rounded-[2rem] p-7 shadow-2xl border-2 border-white flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#002B80] flex items-center gap-2.5">
                      <HugeiconsIcon icon={UserGroupIcon} size={28} strokeWidth={2.2} />
                      Galera na Sala ({room.players.length}/8)
                    </h2>
                    <span className="text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-[#ECFBFF] text-[#0066CC]">
                      Ideal: 4 a 8 pessoas
                    </span>
                  </div>

                  {room.players.length === 0 ? (
                    <div className="py-14 px-6 rounded-3xl bg-[#ECFBFF]/70 border-2 border-dashed border-[#7CE3F8] text-center">
                      <p className="font-display text-2xl font-bold text-[#002B80] mb-2">
                        Escaneie o QR Code para começar!
                      </p>
                      <p className="text-sm font-bold text-[#06214D]/70 max-w-md mx-auto">
                        A primeira pessoa que entrar vira o <strong>VIP</strong> e controla o jogo direto do celular sem precisar levantar até a TV.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {room.players.map((p) => (
                        <motion.div
                          key={p.id}
                          initial={{ scale: 0.8, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                          className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#ECFBFF] border-2 border-[#7CE3F8]"
                        >
                          <div
                            className="w-11 h-11 rounded-2xl flex items-center justify-center text-white font-display font-bold text-xl shrink-0 shadow-sm"
                            style={{ backgroundColor: p.avatarColor }}
                          >
                            {p.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-[#06214D] text-base truncate">
                              {p.name}
                            </div>
                            {(p.id === room.vipId || p.id === room.hostId) && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#B86E00] bg-[#FFE600]/60 px-2 py-0.5 rounded-full">
                                <HugeiconsIcon icon={CrownIcon} size={12} strokeWidth={2.4} />
                                VIP
                              </span>
                            )}
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Ação de backup na TV */}
                <div className="mt-6 pt-5 border-t border-[#DDF7FC] flex flex-col sm:flex-row items-center justify-between gap-3">
                  <p className="text-sm font-bold text-[#06214D]/70">
                    {vipPlayer
                      ? `${vipPlayer.name} pode iniciar pelo celular ou clique aqui:`
                      : 'Aguardando jogadores entrarem...'}
                  </p>
                  <button
                    type="button"
                    disabled={room.players.length < 2}
                    onClick={onStartGame}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-b from-[#FF5630] to-[#FF3B1D] hover:brightness-105 text-white font-display font-bold text-lg shadow-[0_4px_0_#B81D00] transition cursor-pointer disabled:opacity-45"
                  >
                    <HugeiconsIcon icon={PlayIcon} size={20} strokeWidth={2.4} />
                    Iniciar Partida
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* ==================== FASE 2: ANSWERING ==================== */}
          {room.phase === 'answering' && round && (
            <motion.div
              key={`tv-answering-${round.number}`}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="max-w-5xl w-full mx-auto flex flex-col items-center gap-6"
            >
              {/* Carta Gigante */}
              <div className="w-full bg-white/95 backdrop-blur-md rounded-[2.5rem] p-8 sm:p-12 shadow-2xl border-4 border-white text-center relative overflow-hidden">
                <div className="flex items-center justify-center gap-3 mb-5">
                  {deckInfo && (
                    <span className="px-4 py-1.5 rounded-full bg-[#ECFBFF] border border-[#7CE3F8] text-[#0066CC] text-sm font-extrabold uppercase tracking-wider">
                      {deckInfo.name}
                    </span>
                  )}
                  {secondsLeft !== null && (
                    <span
                      className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full font-display font-bold text-lg ${
                        secondsLeft <= 10
                          ? 'bg-[#FF3B1D] text-white animate-pulse'
                          : 'bg-[#002B80] text-white'
                      }`}
                    >
                      <HugeiconsIcon icon={Clock01Icon} size={18} strokeWidth={2.4} />
                      {secondsLeft}s
                    </span>
                  )}
                </div>

                <h1 className="font-display font-bold text-3xl sm:text-5xl lg:text-6xl text-[#002B80] leading-tight">
                  {round.card.prompt}
                </h1>

                {round.card.options && (
                  <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-3xl mx-auto">
                    {round.card.options.map((opt, idx) => (
                      <div
                        key={opt}
                        className={`p-5 rounded-3xl border-2 font-display font-bold text-2xl sm:text-3xl ${
                          idx === 0
                            ? 'bg-[#ECFBFF] border-[#19B5E8] text-[#002B80]'
                            : 'bg-[#FFF5F2] border-[#FF5630] text-[#B81D00]'
                        }`}
                      >
                        {opt}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Status de quem já respondeu */}
              <div className="w-full bg-white/90 backdrop-blur-md rounded-3xl p-5 shadow-xl border-2 border-white">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <span className="font-display font-bold text-lg text-[#002B80]">
                    Respostas enviadas: {answeredCount}/{room.players.length}
                  </span>
                  <button
                    type="button"
                    disabled={answeredCount === 0}
                    onClick={onRevealAnswers}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#002B80] hover:bg-[#003CA8] text-white font-display font-bold text-base transition cursor-pointer disabled:opacity-45"
                  >
                    <HugeiconsIcon icon={ViewIcon} size={18} strokeWidth={2.2} />
                    {allAnswered ? 'Revelar Lousas!' : 'Revelar Agora'}
                  </button>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  {room.players.map((p) => {
                    const done = Boolean(round.answers[p.id]);
                    return (
                      <div
                        key={p.id}
                        className={`flex items-center gap-2 px-4 py-2 rounded-2xl font-bold text-sm border-2 transition ${
                          done
                            ? 'bg-[#E6FAF0] border-[#10B981] text-[#065F46]'
                            : 'bg-[#F3F8FC] border-[#DDF7FC] text-[#06214D]/55'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: p.avatarColor }}
                        />
                        {p.name}
                        {done && (
                          <HugeiconsIcon
                            icon={CheckmarkCircle02Icon}
                            size={16}
                            strokeWidth={2.4}
                            className="text-[#10B981]"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}

          {/* ==================== FASE 3: COMPARING (DEBATE AO VIVO) ==================== */}
          {room.phase === 'comparing' && round && (
            <motion.div
              key={`tv-comparing-${round.number}`}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              className="max-w-6xl w-full mx-auto flex flex-col gap-5"
            >
              <div className="text-center bg-white/92 backdrop-blur-md rounded-3xl px-6 py-4 shadow-lg border-2 border-white">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#0066CC] mb-1">
                  Hora do debate na sala! Vale ou não vale?
                </p>
                <h2 className="font-display font-bold text-2xl sm:text-4xl text-[#002B80]">
                  {round.card.prompt}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {round.groups.map((group) => {
                  const isMajority = round.majorityGroupIds.includes(group.id);
                  const groupPlayers = group.playerIds
                    .map((id) => room.players.find((p) => p.id === id))
                    .filter(Boolean);

                  return (
                    <motion.div
                      key={group.id}
                      layout
                      className={`rounded-3xl p-5 shadow-xl border-3 transition ${
                        isMajority
                          ? 'bg-[#E6FAF0] border-[#10B981]'
                          : 'bg-white/95 border-[#FF5630]/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <h3 className="font-display font-bold text-2xl sm:text-3xl text-[#002B80] break-words">
                          “{group.label}”
                        </h3>
                        <span
                          className={`px-3 py-1 rounded-full font-display font-bold text-sm shrink-0 ${
                            isMajority
                              ? 'bg-[#10B981] text-white'
                              : 'bg-[#FF3B1D]/15 text-[#B81D00]'
                          }`}
                        >
                          {group.playerIds.length}x
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {groupPlayers.map((p) => (
                          <span
                            key={p!.id}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/90 border border-[#DDF7FC] text-sm font-bold text-[#06214D]"
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: p!.avatarColor }}
                            />
                            {p!.name}
                          </span>
                        ))}
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white/92 backdrop-blur-md rounded-3xl px-6 py-4 shadow-lg border-2 border-white">
                <p className="text-sm sm:text-base font-bold text-[#06214D]">
                  {vipPlayer
                    ? `${vipPlayer.name} está agrupando respostas parecidas no celular...`
                    : 'Respostas prontas para confirmar!'}
                </p>
                <button
                  type="button"
                  onClick={onConfirmScoring}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-b from-[#FF5630] to-[#FF3B1D] text-white font-display font-bold text-lg shadow-[0_4px_0_#B81D00] cursor-pointer hover:brightness-105"
                >
                  <HugeiconsIcon icon={SparklesIcon} size={20} strokeWidth={2.2} />
                  Confirmar e Revelar Peixes
                </button>
              </div>
            </motion.div>
          )}

          {/* ==================== FASE 4: ROUND RESULT (REVELAÇÃO DRAMÁTICA) ==================== */}
          {room.phase === 'round_result' && round && (
            <motion.div
              key={`tv-result-${round.number}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="max-w-5xl w-full mx-auto flex flex-col gap-6"
            >
              {/* Etapa 0: Suspense */}
              {revealStage === 0 && (
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="bg-[#002B80] text-white rounded-[2.5rem] p-12 sm:p-16 text-center shadow-2xl border-4 border-[#7CE3F8]"
                >
                  <p className="text-sm font-extrabold uppercase tracking-[0.25em] text-[#7CE3F8] mb-3">
                    Rufem os tambores...
                  </p>
                  <h2 className="font-display font-bold text-4xl sm:text-6xl">
                    Quem saiu do fluxo?
                  </h2>
                </motion.div>
              )}

              {/* Etapa 1: Minorias / Peixes */}
              {revealStage >= 1 && (
                <motion.div
                  initial={{ scale: 0.92, opacity: 0, y: 20 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  className="bg-white/95 backdrop-blur-md rounded-[2rem] p-7 shadow-2xl border-4 border-[#FF5630]/50 text-center"
                >
                  {round.penalizedPlayerIds.length > 0 ? (
                    <>
                      <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FF3B1D]/12 text-[#B81D00] font-extrabold text-sm uppercase tracking-wider mb-3">
                        <FishToken size="sm" />
                        Levaram +1 Peixe!
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
                        {round.penalizedPlayerIds.map((pid) => {
                          const p = room.players.find((pl) => pl.id === pid);
                          if (!p) return null;
                          return (
                            <motion.div
                              key={pid}
                              initial={{ scale: 0.7, rotate: -6 }}
                              animate={{ scale: 1, rotate: 0 }}
                              className="flex items-center gap-2.5 px-5 py-3 rounded-2xl bg-[#FFF5F2] border-2 border-[#FF5630] font-display font-bold text-xl text-[#B81D00]"
                            >
                              <FishToken size="sm" />
                              {p.name}
                            </motion.div>
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    <div className="py-2">
                      <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#E6FAF0] text-[#065F46] font-extrabold text-sm uppercase tracking-wider mb-2">
                        Sincronia perfeita!
                      </span>
                      <h3 className="font-display font-bold text-3xl text-[#002B80]">
                        Ninguém levou peixe nessa rodada!
                      </h3>
                    </div>
                  )}
                </motion.div>
              )}

              {/* Etapa 2: Fluxo Vencedor + Placar */}
              {revealStage >= 2 && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-5"
                >
                  <div className="lg:col-span-5 bg-[#E6FAF0] rounded-[2rem] p-6 shadow-xl border-4 border-[#10B981] flex flex-col justify-center text-center">
                    <span className="text-xs font-extrabold uppercase tracking-widest text-[#065F46] mb-2">
                      Fluxo Vencedor
                    </span>
                    <div className="space-y-2">
                      {round.groups
                        .filter((g) => round.majorityGroupIds.includes(g.id))
                        .map((g) => (
                          <div
                            key={g.id}
                            className="font-display font-bold text-3xl sm:text-4xl text-[#002B80]"
                          >
                            “{g.label}”
                          </div>
                        ))}
                    </div>
                  </div>

                  <div className="lg:col-span-7 bg-white/95 rounded-[2rem] p-6 shadow-xl border-2 border-white">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-display font-bold text-xl text-[#002B80]">
                        Placar (menos peixes vence!)
                      </h3>
                      <button
                        type="button"
                        onClick={onNextRound}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#002B80] hover:bg-[#003CA8] text-white font-display font-bold text-base cursor-pointer"
                      >
                        Próxima Rodada
                        <HugeiconsIcon icon={ArrowRight01Icon} size={18} strokeWidth={2.4} />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {sortedPlayers.map((p, idx) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-[#ECFBFF] border border-[#7CE3F8]"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-display font-bold text-sm text-[#0066CC]">
                              #{idx + 1}
                            </span>
                            <span className="font-bold text-sm text-[#06214D] truncate">
                              {p.name}
                            </span>
                          </div>
                          <span className="inline-flex items-center gap-1 font-display font-bold text-base text-[#002B80] shrink-0">
                            {p.fish}
                            <FishToken size="sm" />
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}

          {/* ==================== FASE 5: FINISHED ==================== */}
          {room.phase === 'finished' && (
            <motion.div
              key="tv-finished"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              className="max-w-4xl w-full mx-auto bg-white/95 backdrop-blur-md rounded-[2.5rem] p-8 sm:p-12 shadow-2xl border-4 border-[#FFE600] text-center"
            >
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FFE600] text-[#002B80] font-extrabold text-sm uppercase tracking-wider mb-4">
                <HugeiconsIcon icon={TrophyIcon} size={18} strokeWidth={2.4} />
                Fim de Jogo!
              </div>
              <h1 className="font-display font-bold text-4xl sm:text-6xl text-[#002B80] mb-2">
                {winners.length === 1
                  ? `${winners[0].name} seguiu o fluxo!`
                  : `Empate no topo: ${winners.map((w) => w.name).join(' & ')}!`}
              </h1>
              <p className="text-base sm:text-lg font-bold text-[#06214D]/70 mb-8">
                Apenas {minFish} {minFish === 1 ? 'peixe' : 'peixes'} acumulados!
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl mx-auto mb-8">
                {sortedPlayers.map((p, idx) => (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between px-5 py-3.5 rounded-2xl border-2 ${
                      p.fish === minFish
                        ? 'bg-[#FFFBEB] border-[#FFE600]'
                        : 'bg-[#ECFBFF] border-[#7CE3F8]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-display font-bold text-xl text-[#0066CC]">
                        #{idx + 1}
                      </span>
                      <span className="font-bold text-lg text-[#06214D]">
                        {p.name}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 font-display font-bold text-xl text-[#002B80]">
                      {p.fish}
                      <FishToken size="sm" />
                    </span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={onRestart}
                className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-gradient-to-b from-[#FF5630] to-[#FF3B1D] text-white font-display font-bold text-xl shadow-[0_4px_0_#B81D00] cursor-pointer hover:brightness-105"
              >
                <HugeiconsIcon icon={RefreshIcon} size={22} strokeWidth={2.4} />
                Jogar Novamente
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};
