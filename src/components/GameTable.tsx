import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import confetti from 'canvas-confetti';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowRight01Icon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  CrownIcon,
  Delete02Icon,
  Edit02Icon,
  GitForkIcon,
  GitMergeIcon,
  Logout01Icon,
  RefreshIcon,
  SentIcon,
  TrophyIcon,
  ViewIcon,
  ViewOffSlashIcon,
} from '@hugeicons/core-free-icons';
import { DECK_METADATA } from '../data/decks';
import type { RoomState } from '../types/game';
import { FishToken, KoiSvg } from './FishToken';

interface GameTableProps {
  room: RoomState;
  playerId: string;
  isHost: boolean;
  isReader: boolean;
  onSubmitAnswer: (text: string) => void;
  onRevealAnswers: () => void;
  onMergeGroups: (sourceId: string, targetId: string) => void;
  onSplitPlayer: (groupId: string, targetPlayerId: string) => void;
  onConfirmScoring: () => void;
  onNextRound: () => void;
  onRestart: () => void;
  onLeave: () => void;
  onDeleteRoom: () => void;
}

export const GameTable: React.FC<GameTableProps> = ({
  room,
  playerId,
  isHost,
  isReader,
  onSubmitAnswer,
  onRevealAnswers,
  onMergeGroups,
  onSplitPlayer,
  onConfirmScoring,
  onNextRound,
  onRestart,
  onLeave,
  onDeleteRoom,
}) => {
  const [draft, setDraft] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(room.config.timerSeconds);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [streamerMode, setStreamerMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem('segue-fluxo:streamer-mode') === 'true';
  });

  const toggleStreamerMode = () => {
    setStreamerMode((prev) => {
      const next = !prev;
      window.localStorage.setItem('segue-fluxo:streamer-mode', String(next));
      return next;
    });
  };

  const round = room.currentRound;
  const canModerate = isHost || isReader;
  const myAnswer = round ? round.answers[playerId] : undefined;

  useEffect(() => {
    setDraft('');
    setSelectedGroupId(null);
    setSecondsLeft(room.config.timerSeconds);
  }, [round?.number, room.config.timerSeconds]);

  useEffect(() => {
    if (room.phase !== 'answering' || room.config.timerSeconds <= 0 || !round) {
      return;
    }
    const interval = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - round.startedAt) / 1000);
      const remaining = Math.max(0, room.config.timerSeconds - elapsed);
      setSecondsLeft(remaining);
    }, 500);
    return () => window.clearInterval(interval);
  }, [room.phase, room.config.timerSeconds, round]);

  useEffect(() => {
    if (room.phase === 'finished') {
      confetti({
        particleCount: 90,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#FF3B1D', '#19B5E8', '#7CE3F8', '#FFD700'],
      });
    }
  }, [room.phase]);

  const sortedByLeastFish = useMemo(
    () => [...room.players].sort((a, b) => a.fish - b.fish),
    [room.players]
  );

  const answeredCount = round ? Object.keys(round.answers).length : 0;
  const allAnswered = answeredCount >= room.players.length;
  const deckMeta = round ? DECK_METADATA[round.card.deck] : DECK_METADATA.classico;
  const readerName =
    room.players.find((p) => p.id === round?.readerId)?.name ?? 'Leitor';

  const handleBoardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onSubmitAnswer(draft);
  };

  const handleGroupClick = (groupId: string) => {
    if (!canModerate || room.phase !== 'comparing') return;
    if (!selectedGroupId) {
      setSelectedGroupId(groupId);
    } else if (selectedGroupId === groupId) {
      setSelectedGroupId(null);
    } else {
      onMergeGroups(selectedGroupId, groupId);
      setSelectedGroupId(null);
    }
  };

  return (
    <div className="safe-screen sm:px-6 py-3 sm:py-6 flex flex-col items-center">
      <div className="w-full max-w-5xl space-y-4 sm:space-y-5">
        {/* Top HUD */}
        <header className="bg-white/90 backdrop-blur-md rounded-3xl p-3.5 sm:p-4 shadow-lg border-2 border-white">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display font-bold text-[#FF3B1D] text-base sm:text-lg">
                SEGUE O FLUXO
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#ECFBFF] text-[#002B80] text-[11px] sm:text-xs font-extrabold">
                Sala {room.code}
              </span>
              {round && room.phase !== 'finished' && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#002B80] text-white text-[11px] sm:text-xs font-extrabold">
                  Rodada {round.number}
                  {room.config.winCondition === 'rounds'
                    ? `/${room.config.maxRounds}`
                    : ''}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleStreamerMode}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  streamerMode
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'bg-[#ECFBFF] hover:bg-[#DDF7FC] text-[#002B80]'
                }`}
                title={
                  streamerMode
                    ? 'Modo Streamer ativo (sua resposta fica oculta ao digitar)'
                    : 'Ativar Modo Streamer (oculta o que você digita ao compartilhar tela)'
                }
              >
                <HugeiconsIcon
                  icon={streamerMode ? ViewOffSlashIcon : ViewIcon}
                  size={15}
                  strokeWidth={2.2}
                />
                <span className="hidden sm:inline">
                  {streamerMode ? 'Streamer ON' : 'Streamer'}
                </span>
              </button>
              {room.phase === 'answering' && room.config.timerSeconds > 0 && (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-full text-xs font-extrabold ${
                    secondsLeft <= 10
                      ? 'bg-[#FF3B1D] text-white animate-pulse'
                      : 'bg-[#ECFBFF] text-[#002B80]'
                  }`}
                >
                  <HugeiconsIcon icon={Clock01Icon} size={14} strokeWidth={2.4} />
                  {secondsLeft}s
                </span>
              )}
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
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                    confirmDelete
                      ? 'bg-[#FF3B1D] text-white'
                      : 'bg-[#FFF4F2] hover:bg-[#FF3B1D]/15 text-[#B81D00]'
                  }`}
                  title="Excluir sala"
                >
                  <HugeiconsIcon icon={Delete02Icon} size={15} strokeWidth={2.2} />
                  <span className="hidden sm:inline">
                    {confirmDelete ? 'Confirmar?' : 'Excluir'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={onLeave}
                className="p-2 rounded-xl bg-[#ECFBFF] hover:bg-[#DDF7FC] text-[#002B80] transition cursor-pointer"
                title="Sair da sala"
                aria-label="Sair da sala"
              >
                <HugeiconsIcon icon={Logout01Icon} size={16} strokeWidth={2.2} />
              </button>
            </div>
          </div>

          {/* Scoreboard strip (fewer fish = winning!) */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {sortedByLeastFish.map((p, idx) => {
              const hasAnswered = Boolean(round?.answers[p.id]);
              return (
                <div
                  key={p.id}
                  className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-2xl border shrink-0 transition ${
                    p.id === playerId
                      ? 'bg-[#ECFBFF] border-[#19B5E8]'
                      : 'bg-white border-[#DDF7FC]'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: p.avatarColor }}
                  />
                  {idx === 0 && room.history.length > 0 && (
                    <HugeiconsIcon
                      icon={CrownIcon}
                      size={13}
                      strokeWidth={2.4}
                      className="text-amber-500 shrink-0"
                    />
                  )}
                  <span className="text-xs font-extrabold text-[#06214D] max-w-[80px] sm:max-w-[100px] truncate">
                    {p.name}
                  </span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#002B80]/8 text-xs font-display font-bold text-[#002B80]">
                    <FishToken size="sm" className="w-4 h-4 border" />
                    {p.fish}
                  </span>
                  {room.phase === 'answering' && hasAnswered && (
                    <HugeiconsIcon
                      icon={CheckmarkCircle02Icon}
                      size={15}
                      strokeWidth={2.4}
                      className="text-emerald-500 shrink-0"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </header>

        {/* MAIN STAGE */}
        <AnimatePresence mode="wait">
          {/* PHASE 1: ANSWERING */}
          {room.phase === 'answering' && round && (
            <motion.div
              key={`answering-${round.number}`}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start"
            >
              {/* Original-styled Question Card */}
              <div className="lg:col-span-5 flex flex-col items-center">
                <motion.div
                  initial={{ rotate: -3, scale: 0.94 }}
                  animate={{ rotate: -1, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                  className="w-full max-w-sm rounded-[26px] sm:rounded-[28px] overflow-hidden card-fluxo bg-white border-4 border-white"
                >
                  <div
                    className="px-4 sm:px-5 py-3.5 sm:py-4 flex items-center justify-between text-white"
                    style={{
                      background: `linear-gradient(135deg, ${deckMeta.accentFrom}, ${deckMeta.accentTo})`,
                    }}
                  >
                    <span className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider bg-white/20 px-2.5 py-0.5 rounded-full">
                      {deckMeta.name}
                    </span>
                    <KoiSvg className="w-8 sm:w-9 h-auto" />
                  </div>

                  <div className="px-5 sm:px-6 py-8 sm:py-10 text-center min-h-[160px] sm:min-h-[200px] flex flex-col items-center justify-center">
                    <p className="font-display text-xl sm:text-[26px] font-bold text-[#06214D] leading-snug">
                      {round.card.prompt}
                    </p>
                    <p className="mt-3 sm:mt-4 text-xs font-bold text-[#0066CC]/70">
                      Leitor da rodada: {readerName}
                    </p>
                  </div>

                  <div
                    className="h-5 sm:h-6 w-full"
                    style={{
                      background: `linear-gradient(135deg, ${deckMeta.accentTo}, ${deckMeta.accentFrom})`,
                    }}
                  />
                </motion.div>
              </div>

              {/* Dry-Erase Board (Lousa) */}
              <div className="lg:col-span-7 space-y-3.5 sm:space-y-4">
                <div className="lousa-surface rounded-[26px] sm:rounded-[28px] p-5 sm:p-7 border-4 border-white relative overflow-hidden">
                  <div className="flex items-center justify-between mb-4">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#0066CC]">
                      <HugeiconsIcon
                        icon={Edit02Icon}
                        size={16}
                        strokeWidth={2.2}
                        className="text-[#FF3B1D]"
                      />
                      Sua Lousa Secreta
                    </span>
                    <span className="text-xs font-bold text-[#06214D]/60">
                      {answeredCount}/{room.players.length} prontos
                    </span>
                  </div>

                  {!myAnswer ? (
                    <form onSubmit={handleBoardSubmit} className="space-y-3.5 sm:space-y-4">
                      {round.card.options ? (
                        <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 gap-3">
                          {round.card.options.map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => onSubmitAnswer(opt)}
                              className="py-4 sm:py-5 px-4 rounded-2xl bg-white/90 hover:bg-white border-2 border-[#7CE3F8] hover:border-[#FF3B1D] font-marker text-2xl text-[#002B80] shadow-sm active:scale-[0.98] transition cursor-pointer"
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <>
                          {streamerMode && (
                            <p className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-100 text-purple-800 text-[11px] font-extrabold">
                              <HugeiconsIcon
                                icon={ViewOffSlashIcon}
                                size={13}
                                strokeWidth={2.4}
                              />
                              Modo Streamer ativo — resposta oculta na tela
                            </p>
                          )}
                          <input
                            type={streamerMode ? 'password' : 'text'}
                            autoComplete="off"
                            maxLength={48}
                            autoFocus
                            value={draft}
                            onChange={(e) => setDraft(e.target.value)}
                            placeholder="Escreva o que a maioria vai responder..."
                            className="w-full px-4 sm:px-5 py-3.5 sm:py-4 rounded-2xl bg-white/85 border-2 border-[#7CE3F8] focus:border-[#0066CC] focus:outline-none font-marker text-xl sm:text-3xl text-[#002B80] placeholder:text-[#06214D]/30"
                          />
                          <button
                            type="submit"
                            disabled={!draft.trim()}
                            className="w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-gradient-to-b from-[#FF5630] to-[#FF3B1D] hover:brightness-105 active:scale-[0.98] text-white font-display font-bold text-base sm:text-lg shadow-[0_4px_0_#B81D00] transition cursor-pointer disabled:opacity-45"
                          >
                            <HugeiconsIcon icon={SentIcon} size={18} strokeWidth={2.2} />
                            Virar Lousa (Confirmar)
                          </button>
                        </>
                      )}
                    </form>
                  ) : (
                    <div className="py-5 sm:py-6 text-center space-y-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold">
                        <HugeiconsIcon
                          icon={CheckmarkCircle02Icon}
                          size={15}
                          strokeWidth={2.4}
                        />
                        Lousa virada!
                      </span>
                      <p className="font-marker text-2xl sm:text-3xl text-[#002B80]">
                        {streamerMode ? '••••••••' : `“${myAnswer.rawText}”`}
                      </p>
                      <p className="text-xs font-bold text-[#06214D]/60">
                        {streamerMode
                          ? 'Oculta pelo Modo Streamer até todas as lousas serem reveladas...'
                          : 'Aguardando o restante do cardume responder...'}
                      </p>
                    </div>
                  )}

                  <div className="mt-4 flex justify-end opacity-60 select-none">
                    <span className="font-display font-bold text-[11px] text-[#FF3B1D]">
                      SEGUE O FLUXO
                    </span>
                  </div>
                </div>

                {canModerate && (
                  <button
                    type="button"
                    disabled={answeredCount === 0}
                    onClick={onRevealAnswers}
                    className={`w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl font-display font-bold text-base sm:text-lg transition cursor-pointer active:scale-[0.98] ${
                      allAnswered
                        ? 'bg-[#002B80] hover:bg-[#003CA8] text-white shadow-[0_4px_0_#001747]'
                        : 'bg-white/85 hover:bg-white text-[#002B80] border-2 border-[#7CE3F8]'
                    }`}
                  >
                    <HugeiconsIcon icon={ViewIcon} size={20} strokeWidth={2.2} />
                    {allAnswered
                      ? '1, 2, 3... Revelar Lousas!'
                      : `Revelar Agora (${answeredCount}/${room.players.length})`}
                  </button>
                )}
              </div>
            </motion.div>
          )}

          {/* PHASE 2: COMPARING & MERGING */}
          {room.phase === 'comparing' && round && (
            <motion.div
              key={`comparing-${round.number}`}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="bg-white/92 backdrop-blur-md rounded-3xl p-5 sm:p-6 shadow-xl border-2 border-white space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#0066CC]">
                    Compare as Lousas
                  </span>
                  <h2 className="font-display text-lg sm:text-2xl font-bold text-[#06214D]">
                    {round.card.prompt}
                  </h2>
                </div>
                {canModerate && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-[#ECFBFF] text-[#002B80] text-xs font-bold border border-[#7CE3F8]">
                    <HugeiconsIcon
                      icon={GitMergeIcon}
                      size={16}
                      strokeWidth={2.2}
                      className="text-[#FF3B1D] shrink-0"
                    />
                    <span>
                      {selectedGroupId
                        ? 'Clique em outro grupo para mesclar!'
                        : 'Clique em 2 grupos para mesclar respostas parecidas'}
                    </span>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                {round.groups.map((group) => {
                  const isMajority = round.majorityGroupIds.includes(group.id);
                  const isSelected = selectedGroupId === group.id;

                  return (
                    <motion.div
                      key={group.id}
                      layout
                      onClick={() => handleGroupClick(group.id)}
                      className={`p-4 rounded-2xl border-2 transition ${
                        canModerate ? 'cursor-pointer' : ''
                      } ${
                        isSelected
                          ? 'border-[#FF3B1D] bg-[#FFF4F2] ring-4 ring-[#FF3B1D]/20'
                          : isMajority
                            ? 'border-emerald-400 bg-emerald-50/80'
                            : 'border-[#B8F2FF] bg-[#ECFBFF]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <p className="font-marker text-xl sm:text-2xl text-[#002B80] leading-tight break-words">
                          {group.label}
                        </p>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold shrink-0 ${
                            isMajority
                              ? 'bg-emerald-500 text-white'
                              : 'bg-[#FF3B1D] text-white'
                          }`}
                        >
                          {isMajority ? 'Seguiu!' : '+1 Peixe'}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {group.playerIds.map((pid) => {
                          const p = room.players.find((pl) => pl.id === pid);
                          if (!p) return null;
                          return (
                            <span
                              key={pid}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white text-xs font-bold text-[#06214D] shadow-xs"
                            >
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: p.avatarColor }}
                              />
                              {p.name}
                              {canModerate && group.playerIds.length > 1 && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onSplitPlayer(group.id, pid);
                                  }}
                                  className="ml-0.5 text-[#06214D]/40 hover:text-[#FF3B1D] cursor-pointer"
                                  title="Separar resposta"
                                >
                                  <HugeiconsIcon
                                    icon={GitForkIcon}
                                    size={13}
                                    strokeWidth={2.2}
                                  />
                                </button>
                              )}
                            </span>
                          );
                        })}
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {canModerate ? (
                <button
                  type="button"
                  onClick={onConfirmScoring}
                  className="w-full flex items-center justify-center gap-2 py-3.5 sm:py-4 px-6 rounded-2xl bg-gradient-to-b from-[#FF5630] to-[#FF3B1D] hover:brightness-105 active:scale-[0.98] text-white font-display font-bold text-base sm:text-lg shadow-[0_4px_0_#B81D00] transition cursor-pointer"
                >
                  Confirmar e Distribuir Peixes
                  <HugeiconsIcon icon={ArrowRight01Icon} size={20} strokeWidth={2.4} />
                </button>
              ) : (
                <p className="text-center text-sm font-bold text-[#0066CC]">
                  Aguardando {readerName} confirmar os grupos...
                </p>
              )}
            </motion.div>
          )}

          {/* PHASE 3: ROUND RESULT */}
          {room.phase === 'round_result' && round && (
            <motion.div
              key={`result-${round.number}`}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="bg-white/92 backdrop-blur-md rounded-3xl p-5 sm:p-8 shadow-xl border-2 border-white text-center space-y-6"
            >
              <div>
                <span className="inline-block px-3 py-1 rounded-full bg-[#ECFBFF] text-[#0066CC] text-xs font-extrabold uppercase tracking-wider mb-2">
                  Fim da Rodada {round.number}
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#002B80]">
                  {round.penalizedPlayerIds.length === 0
                    ? 'Todo mundo seguiu o fluxo!'
                    : `${round.penalizedPlayerIds.length} nadaram contra a corrente!`}
                </h2>
              </div>

              <div className="flex flex-wrap justify-center gap-2.5 sm:gap-3">
                {room.players.map((p) => {
                  const gotFish = round.penalizedPlayerIds.includes(p.id);
                  return (
                    <motion.div
                      key={p.id}
                      initial={{ scale: 0.9 }}
                      animate={{ scale: 1 }}
                      className={`px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-2xl border-2 flex items-center gap-2.5 ${
                        gotFish
                          ? 'bg-[#FFF4F2] border-[#FF3B1D]/40'
                          : 'bg-emerald-50 border-emerald-300'
                      }`}
                    >
                      <span className="font-bold text-sm text-[#06214D]">
                        {p.name}
                      </span>
                      {gotFish ? (
                        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#FF3B1D]">
                          <FishToken size="sm" /> +1
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700">
                          <HugeiconsIcon
                            icon={CheckmarkCircle02Icon}
                            size={16}
                            strokeWidth={2.2}
                            className="text-emerald-600 shrink-0"
                          />
                          Salvo
                        </span>
                      )}
                    </motion.div>
                  );
                })}
              </div>

              {canModerate ? (
                <button
                  type="button"
                  onClick={onNextRound}
                  className="inline-flex items-center justify-center gap-2 py-3.5 sm:py-4 px-7 sm:px-8 rounded-2xl bg-[#002B80] hover:bg-[#003CA8] active:scale-[0.98] text-white font-display font-bold text-base sm:text-lg shadow-[0_4px_0_#001747] transition cursor-pointer"
                >
                  Próxima Carta
                  <HugeiconsIcon icon={ArrowRight01Icon} size={20} strokeWidth={2.4} />
                </button>
              ) : (
                <p className="text-sm font-bold text-[#0066CC]">
                  Aguardando o próximo sorteio...
                </p>
              )}
            </motion.div>
          )}

          {/* PHASE 4: FINISHED / PODIUM */}
          {room.phase === 'finished' && (
            <motion.div
              key="finished"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white/95 backdrop-blur-md rounded-3xl p-5 sm:p-8 shadow-2xl border-2 border-white text-center space-y-6"
            >
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-amber-100 text-amber-500 shadow-inner">
                <HugeiconsIcon icon={TrophyIcon} size={36} strokeWidth={2.2} />
              </div>

              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#0066CC]">
                  Fim de Jogo — Quem tem MENOS peixes vence!
                </p>
                <h2 className="title-fluxo text-3xl sm:text-5xl font-bold mt-1">
                  {sortedByLeastFish[0]?.name} Venceu!
                </h2>
              </div>

              <div className="max-w-md mx-auto space-y-2.5 text-left">
                {sortedByLeastFish.map((p, idx) => (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between p-3.5 rounded-2xl border-2 ${
                      idx === 0
                        ? 'bg-amber-50 border-amber-300'
                        : 'bg-[#ECFBFF] border-[#B8F2FF]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-display font-bold text-lg text-[#002B80] w-6 flex items-center justify-center shrink-0">
                        {idx === 0 ? (
                          <HugeiconsIcon
                            icon={CrownIcon}
                            size={20}
                            strokeWidth={2.4}
                            className="text-amber-500"
                          />
                        ) : (
                          `#${idx + 1}`
                        )}
                      </span>
                      <span className="font-bold text-[#06214D] truncate">
                        {p.name}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 font-display font-bold text-[#002B80] shrink-0">
                      <FishToken size="sm" />
                      {p.fish} {p.fish === 1 ? 'peixe' : 'peixes'}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap justify-center gap-3 pt-2">
                {isHost && (
                  <button
                    type="button"
                    onClick={onRestart}
                    className="inline-flex items-center gap-2 py-3.5 px-6 sm:px-7 rounded-2xl bg-gradient-to-b from-[#FF5630] to-[#FF3B1D] text-white font-display font-bold text-base sm:text-lg shadow-[0_4px_0_#B81D00] cursor-pointer hover:brightness-105"
                  >
                    <HugeiconsIcon icon={RefreshIcon} size={18} strokeWidth={2.4} />
                    Jogar Novamente
                  </button>
                )}
                <button
                  type="button"
                  onClick={onLeave}
                  className="inline-flex items-center gap-2 py-3.5 px-6 rounded-2xl bg-[#ECFBFF] hover:bg-[#DDF7FC] text-[#002B80] font-display font-bold text-base sm:text-lg cursor-pointer"
                >
                  Voltar ao Início
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
