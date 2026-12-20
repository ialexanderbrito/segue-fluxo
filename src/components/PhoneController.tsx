import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowRight01Icon,
  CheckmarkCircle02Icon,
  CrownIcon,
  Logout01Icon,
  RefreshIcon,
  SentIcon,
  Tv01Icon,
  ViewIcon,
} from '@hugeicons/core-free-icons';
import { DECK_METADATA } from '../data/decks';
import type { RoomState } from '../types/game';
import { FishToken } from './FishToken';

interface PhoneControllerProps {
  room: RoomState;
  playerId: string;
  isHost: boolean;
  isSubmittingAnswer?: boolean;
  answerError?: string | null;
  onSubmitAnswer: (text: string) => Promise<void> | void;
  onRevealAnswers: () => void;
  onNextRound: () => void;
  onRestart: () => void;
  onLeave: () => void;
}

export const PhoneController: React.FC<PhoneControllerProps> = ({
  room,
  playerId,
  isHost,
  isSubmittingAnswer = false,
  answerError = null,
  onSubmitAnswer,
  onRevealAnswers,
  onNextRound,
  onRestart,
  onLeave,
}) => {
  const [draft, setDraft] = useState('');
  const round = room.currentRound;
  const me = room.players.find((p) => p.id === playerId);
  const myAnswer = round ? round.answers[playerId] : undefined;
  const answeredCount = round ? Object.keys(round.answers).length : 0;
  const allAnswered =
    room.players.length > 0 && answeredCount >= room.players.length;
  const deckMeta = round
    ? DECK_METADATA[round.card.deck]
    : DECK_METADATA.classico;

  useEffect(() => {
    setDraft('');
  }, [round?.number]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || isSubmittingAnswer) return;
    void onSubmitAnswer(draft);
  };

  return (
    <div className="safe-screen px-4 py-5 flex flex-col justify-between max-w-md mx-auto">
      {/* Header compacto do celular */}
      <header className="flex items-center justify-between gap-2 bg-white/90 backdrop-blur-md rounded-2xl px-4 py-2.5 shadow-md border border-white">
        <div className="flex items-center gap-2 min-w-0">
          {me && (
            <span
              className="w-8 h-8 rounded-xl flex items-center justify-center text-white font-display font-bold text-sm shrink-0"
              style={{ backgroundColor: me.avatarColor }}
            >
              {me.name.charAt(0).toUpperCase()}
            </span>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-sm text-[#06214D] truncate">
                {me?.name ?? 'Jogador'}
              </span>
              {isHost && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#FFE600] text-[#002B80] text-[10px] font-extrabold">
                  <HugeiconsIcon icon={CrownIcon} size={10} strokeWidth={2.5} />
                  VIP
                </span>
              )}
            </div>
            <div className="text-[11px] font-bold text-[#0066CC]">
              Sala {room.code} • {me?.fish ?? 0}{' '}
              {(me?.fish ?? 0) === 1 ? 'peixe' : 'peixes'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onLeave}
          className="p-2 rounded-xl bg-[#FF3B1D]/10 text-[#B81D00] hover:bg-[#FF3B1D]/20 cursor-pointer"
          aria-label="Sair da sala"
        >
          <HugeiconsIcon icon={Logout01Icon} size={16} strokeWidth={2.2} />
        </button>
      </header>

      {/* Corpo principal */}
      <main className="flex-1 flex flex-col justify-center my-6">
        {room.phase === 'answering' && round && !myAnswer ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/95 backdrop-blur-md rounded-3xl p-5 shadow-2xl border-2 border-white"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="px-3 py-1 rounded-full bg-[#ECFBFF] border border-[#7CE3F8] text-[#0066CC] text-xs font-extrabold uppercase">
                {deckMeta.name}
              </span>
              <span className="text-xs font-extrabold text-[#06214D]/60">
                Rodada {round.number}
              </span>
            </div>

            <h2 className="font-display font-bold text-xl text-[#002B80] mb-5 leading-snug">
              {round.card.prompt}
            </h2>

            {round.card.options ? (
              <div className="grid grid-cols-1 gap-3">
                {round.card.options.map((option) => (
                  <button
                    key={option}
                    type="button"
                    disabled={isSubmittingAnswer}
                    onClick={() => void onSubmitAnswer(option)}
                    className="w-full py-4 px-5 rounded-2xl bg-[#ECFBFF] hover:bg-[#DDF7FC] active:scale-[0.98] border-2 border-[#7CE3F8] font-display font-bold text-lg text-[#002B80] transition cursor-pointer disabled:opacity-45"
                  >
                    {option}
                  </button>
                ))}
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <input
                  type="text"
                  maxLength={60}
                  autoFocus
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="O que a maioria vai responder?"
                  className="w-full px-4 py-3.5 rounded-2xl bg-[#ECFBFF] border-2 border-[#7CE3F8] focus:border-[#0066CC] focus:outline-none text-[#06214D] font-bold text-base"
                />
                <button
                  type="submit"
                  disabled={!draft.trim() || isSubmittingAnswer}
                  className="w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-gradient-to-b from-[#FF5630] to-[#FF3B1D] text-white font-display font-bold text-lg shadow-[0_4px_0_#B81D00] transition cursor-pointer disabled:opacity-45"
                >
                  <HugeiconsIcon icon={SentIcon} size={18} strokeWidth={2.2} />
                  {isSubmittingAnswer ? 'Enviando...' : 'Enviar Resposta'}
                </button>
              </form>
            )}

            {answerError && (
              <p
                role="alert"
                className="mt-3 text-sm font-bold text-[#B81D00] bg-[#FFF5F2] border-2 border-[#FF5630]/40 rounded-2xl px-4 py-3"
              >
                {answerError}
              </p>
            )}
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white/95 backdrop-blur-md rounded-3xl p-7 shadow-2xl border-2 border-white text-center"
          >
            <div className="w-16 h-16 rounded-3xl bg-[#ECFBFF] border-2 border-[#7CE3F8] text-[#0066CC] flex items-center justify-center mx-auto mb-4">
              <HugeiconsIcon
                icon={
                  room.phase === 'answering'
                    ? CheckmarkCircle02Icon
                    : Tv01Icon
                }
                size={34}
                strokeWidth={2.2}
              />
            </div>

            <h2 className="font-display font-bold text-2xl text-[#002B80] mb-2">
              Olhe para o telão!
            </h2>

            {room.phase === 'answering' && myAnswer && (
              <p className="text-sm font-bold text-[#06214D]/75 mb-4">
                Sua resposta “<strong>{myAnswer.rawText}</strong>” foi enviada.
                Aguardando a galera ({answeredCount}/{room.players.length})...
              </p>
            )}

            {room.phase === 'comparing' && (
              <p className="text-sm font-bold text-[#06214D]/75 mb-4">
                Hora do debate na sala! O VIP está agrupando as respostas parecidas.
              </p>
            )}

            {room.phase === 'round_result' && (
              <div className="mb-4">
                <p className="text-sm font-bold text-[#06214D]/75 mb-3">
                  Acompanhe a revelação dos peixes na TV!
                </p>
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#ECFBFF] border border-[#7CE3F8] font-display font-bold text-base text-[#002B80]">
                  <span>Seus peixes: {me?.fish ?? 0}</span>
                  <FishToken size="sm" />
                </div>
              </div>
            )}

            {room.phase === 'finished' && (
              <p className="text-sm font-bold text-[#06214D]/75 mb-4">
                Fim de jogo! Confira o pódio final no telão.
              </p>
            )}

            {/* Controles VIP direto do celular */}
            {isHost && room.phase === 'answering' && (
              <button
                type="button"
                disabled={answeredCount === 0}
                onClick={onRevealAnswers}
                className="mt-2 w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-[#002B80] hover:bg-[#003CA8] text-white font-display font-bold text-base shadow-[0_4px_0_#001747] cursor-pointer disabled:opacity-45"
              >
                <HugeiconsIcon icon={ViewIcon} size={18} strokeWidth={2.2} />
                {allAnswered ? 'Revelar Lousas na TV' : 'Revelar Agora (VIP)'}
              </button>
            )}

            {isHost && room.phase === 'round_result' && (
              <button
                type="button"
                onClick={onNextRound}
                className="mt-2 w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-gradient-to-b from-[#FF5630] to-[#FF3B1D] text-white font-display font-bold text-base shadow-[0_4px_0_#B81D00] cursor-pointer"
              >
                Próxima Rodada (VIP)
                <HugeiconsIcon icon={ArrowRight01Icon} size={18} strokeWidth={2.4} />
              </button>
            )}

            {isHost && room.phase === 'finished' && (
              <button
                type="button"
                onClick={onRestart}
                className="mt-2 w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-gradient-to-b from-[#FF5630] to-[#FF3B1D] text-white font-display font-bold text-base shadow-[0_4px_0_#B81D00] cursor-pointer"
              >
                <HugeiconsIcon icon={RefreshIcon} size={18} strokeWidth={2.4} />
                Jogar Novamente (VIP)
              </button>
            )}
          </motion.div>
        )}
      </main>

      <footer className="text-center text-xs font-bold text-[#06214D]/55">
        Modo Controle • Segue o Fluxo Presencial
      </footer>
    </div>
  );
};
