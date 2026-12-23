import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  AddCircleIcon,
  Cancel01Icon,
  HelpCircleIcon,
  LockPasswordIcon,
  Login01Icon,
  PlayIcon,
  SmartPhone01Icon,
  SparklesIcon,
  Tv01Icon,
  UserGroupIcon,
} from '@hugeicons/core-free-icons';
import { FishToken } from './FishToken';

interface HomeScreenProps {
  initialCode?: string;
  isFirebaseConfigured: boolean;
  isTvMode?: boolean;
  isAutoDetectedTv?: boolean;
  loading: boolean;
  error: string | null;
  passwordRequired?: boolean;
  onCreateRoom: (name: string, forceDemo?: boolean, password?: string) => void;
  onCreateTvRoom: () => void;
  onConnectTvRoom?: (code: string) => void;
  onJoinRoom: (code: string, name: string, password?: string) => void;
  onToggleTvMode?: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  initialCode = '',
  isFirebaseConfigured,
  isTvMode = false,
  isAutoDetectedTv = false,
  loading,
  error,
  passwordRequired = false,
  onCreateRoom,
  onCreateTvRoom,
  onConnectTvRoom,
  onJoinRoom,
  onToggleTvMode,
}) => {
  const [name, setName] = useState('');
  const [joinCode, setJoinCode] = useState(initialCode);
  const [useCreatePassword, setUseCreatePassword] = useState(false);
  const [createPassword, setCreatePassword] = useState('');
  const [joinPassword, setJoinPassword] = useState('');
  const [showRules, setShowRules] = useState(false);
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [tvConnectCode, setTvConnectCode] = useState('');

  const tvContainerRef = useRef<HTMLDivElement>(null);
  const tvPrimaryBtnRef = useRef<HTMLButtonElement>(null);
  const rulesCloseBtnRef = useRef<HTMLButtonElement>(null);

  // Em Modo TV, foca automaticamente o botão principal para abrir a sala com 1 clique no controle (OK/Enter)
  useEffect(() => {
    if (!isTvMode || loading || showRules || showConnectModal) return;
    const id = window.setTimeout(() => {
      tvPrimaryBtnRef.current?.focus();
    }, 80);
    return () => window.clearTimeout(id);
  }, [isTvMode, loading, showRules, showConnectModal]);

  useEffect(() => {
    if (!isTvMode || !showRules) return;
    const id = window.setTimeout(() => {
      rulesCloseBtnRef.current?.focus();
    }, 80);
    return () => window.clearTimeout(id);
  }, [isTvMode, showRules]);

  // Navegação por controle remoto (D-pad / setas / voltar do Tizen) no Modo TV
  useEffect(() => {
    if (!isTvMode) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';

      // Botão Voltar (Escape ou Tizen Return keyCode 10009)
      if (e.key === 'Escape' || e.keyCode === 10009) {
        if (showRules) {
          e.preventDefault();
          setShowRules(false);
          return;
        }
        if (showConnectModal) {
          e.preventDefault();
          setShowConnectModal(false);
          return;
        }
      }

      if (isTyping || showRules || showConnectModal) return;

      if (
        e.key === 'ArrowDown' ||
        e.key === 'ArrowRight' ||
        e.key === 'ArrowUp' ||
        e.key === 'ArrowLeft'
      ) {
        const root = tvContainerRef.current;
        if (!root) return;
        const focusables = Array.from(
          root.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [tabindex="0"]'
          )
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
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isTvMode, showRules, showConnectModal]);

  const handleCreateOnline = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateRoom(
      name || 'Jogador 1',
      false,
      useCreatePassword ? createPassword : ''
    );
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    onJoinRoom(joinCode, name || 'Jogador', joinPassword);
  };

  const handleTvConnect = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = tvConnectCode.trim().toUpperCase();
    if (!cleaned || !onConnectTvRoom) return;
    setShowConnectModal(false);
    onConnectTvRoom(cleaned);
  };

  // ==================== EXPERIÊNCIA OTIMIZADA PARA TELEVISÃO ====================
  if (isTvMode) {
    return (
      <div
        ref={tvContainerRef}
        className="safe-tv-screen min-h-screen w-full flex flex-col items-center justify-center"
      >
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 24 }}
          className="w-full max-w-4xl flex flex-col items-center"
        >
          {/* Header compacto: badge + logo + subtítulo para caber 100% na tela da TV sem rolagem */}
          <div className="text-center mb-4 select-none">
            <div className="mb-2 inline-flex items-center gap-2 px-4 py-1 rounded-full bg-white/95 border-2 border-white shadow-md text-[#002B80] font-extrabold text-xs">
              <HugeiconsIcon
                icon={Tv01Icon}
                size={18}
                strokeWidth={2.3}
                className="text-[#0066CC]"
              />
              <span>
                {isAutoDetectedTv
                  ? 'TV reconhecida automaticamente'
                  : 'Modo TV ativado'}
              </span>
            </div>
            <h1 className="title-fluxo text-5xl lg:text-6xl font-bold leading-[0.95] -rotate-1">
              SEGUE O FLUXO
            </h1>
            <p className="mt-2 text-lg lg:text-xl font-extrabold text-[#06214D] max-w-2xl mx-auto">
              Responda igual à maioria ou leve um peixe! Cada jogador usa o
              próprio celular.
            </p>
          </div>

          {/* Card Principal TV (simples: 1 clique para criar sala) */}
          <div className="w-full bg-white/96 rounded-[2rem] p-6 lg:p-7 shadow-2xl border-4 border-white">
            {/* 3 passos visuais rápidos */}
            <div className="grid grid-cols-3 gap-3 mb-5">
              <div className="rounded-2xl bg-[#ECFBFF] border-2 border-[#7CE3F8] p-3 text-center">
                <div className="w-8 h-8 mx-auto mb-1.5 rounded-full bg-[#002B80] text-white font-display font-bold text-base flex items-center justify-center">
                  1
                </div>
                <p className="font-display font-bold text-sm lg:text-base text-[#002B80]">
                  Crie a sala aqui
                </p>
              </div>
              <div className="rounded-2xl bg-[#ECFBFF] border-2 border-[#7CE3F8] p-3 text-center">
                <div className="w-8 h-8 mx-auto mb-1.5 rounded-full bg-[#0066CC] text-white font-display font-bold text-base flex items-center justify-center">
                  2
                </div>
                <p className="font-display font-bold text-sm lg:text-base text-[#002B80]">
                  Escaneie o QR Code
                </p>
              </div>
              <div className="rounded-2xl bg-[#ECFBFF] border-2 border-[#7CE3F8] p-3 text-center">
                <div className="w-8 h-8 mx-auto mb-1.5 rounded-full bg-[#FF3B1D] text-white font-display font-bold text-base flex items-center justify-center">
                  3
                </div>
                <p className="font-display font-bold text-sm lg:text-base text-[#002B80]">
                  Jogue do sofá
                </p>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 p-4 rounded-2xl bg-[#FFF2EF] border-2 border-[#FF3B1D] text-[#B81D00] text-base font-extrabold text-center"
              >
                {error}
              </div>
            )}

            {/* Botão Gigante Principal */}
            <button
              ref={tvPrimaryBtnRef}
              type="button"
              disabled={loading || !isFirebaseConfigured}
              onClick={onCreateTvRoom}
              className="tv-focusable w-full flex items-center justify-center gap-3.5 py-5 px-7 rounded-3xl bg-gradient-to-b from-[#FF5630] to-[#FF3B1D] hover:brightness-105 active:scale-[0.98] text-white font-display font-bold text-2xl lg:text-3xl shadow-[0_6px_0_#B81D00] transition cursor-pointer disabled:opacity-60"
            >
              <HugeiconsIcon icon={PlayIcon} size={30} strokeWidth={2.5} />
              <span>
                {loading
                  ? 'Abrindo sala na TV...'
                  : 'Criar Sala na TV'}
              </span>
            </button>

            <p className="mt-2.5 text-center text-sm font-bold text-[#06214D]/70">
              Pressione <strong className="text-[#002B80]">OK / Enter</strong>{' '}
              no controle para abrir o Telão com QR Code
            </p>

            {/* Ações secundárias grandes e espaçadas */}
            <div className="mt-5 pt-5 border-t-2 border-[#DDF7FC] grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {onConnectTvRoom && (
                <button
                  type="button"
                  disabled={loading || !isFirebaseConfigured}
                  onClick={() => setShowConnectModal(true)}
                  className="tv-focusable flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-[#ECFBFF] hover:bg-[#DDF7FC] text-[#002B80] border-2 border-[#7CE3F8] font-display font-bold text-base lg:text-lg transition cursor-pointer disabled:opacity-50"
                >
                  <HugeiconsIcon
                    icon={Login01Icon}
                    size={20}
                    strokeWidth={2.3}
                  />
                  <span>Conectar Código</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowRules(true)}
                className="tv-focusable flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-[#ECFBFF] hover:bg-[#DDF7FC] text-[#002B80] border-2 border-[#7CE3F8] font-display font-bold text-base lg:text-lg transition cursor-pointer"
              >
                <HugeiconsIcon
                  icon={HelpCircleIcon}
                  size={20}
                  strokeWidth={2.3}
                />
                <span>Como Jogar</span>
              </button>

              {onToggleTvMode && (
                <button
                  type="button"
                  onClick={onToggleTvMode}
                  className="tv-focusable flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-[#F3F8FC] hover:bg-[#E6F2FA] text-[#06214D] border-2 border-[#DDF7FC] font-display font-bold text-base lg:text-lg transition cursor-pointer"
                >
                  <HugeiconsIcon
                    icon={SmartPhone01Icon}
                    size={20}
                    strokeWidth={2.2}
                  />
                  <span>Modo Normal</span>
                </button>
              )}
            </div>
          </div>
        </motion.div>

        {/* Modal Conectar a uma sala existente (TV) */}
        {showConnectModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#002B80]/70 p-6"
            onClick={() => setShowConnectModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl bg-white rounded-[2rem] p-8 shadow-2xl border-4 border-[#7CE3F8]"
            >
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-display text-3xl font-bold text-[#002B80]">
                  Conectar Telão à Sala
                </h2>
                <button
                  type="button"
                  onClick={() => setShowConnectModal(false)}
                  className="tv-focusable p-2.5 rounded-2xl bg-[#ECFBFF] text-[#06214D] cursor-pointer"
                  aria-label="Fechar"
                >
                  <HugeiconsIcon
                    icon={Cancel01Icon}
                    size={24}
                    strokeWidth={2.4}
                  />
                </button>
              </div>

              <p className="text-base font-bold text-[#06214D]/75 mb-5">
                Digite o código de 4 a 6 letras da sala já criada no celular:
              </p>

              <form onSubmit={handleTvConnect} className="space-y-4">
                <input
                  type="text"
                  maxLength={6}
                  autoFocus
                  value={tvConnectCode}
                  onChange={(e) =>
                    setTvConnectCode(e.target.value.toUpperCase())
                  }
                  placeholder="EX: ABCD"
                  className="tv-focusable w-full px-6 py-5 rounded-2xl bg-[#ECFBFF] border-3 border-[#7CE3F8] focus:border-[#0066CC] text-center font-display font-bold text-4xl tracking-[0.25em] text-[#002B80] uppercase placeholder:text-[#06214D]/35"
                />
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setShowConnectModal(false)}
                    className="tv-focusable py-4 rounded-2xl bg-[#ECFBFF] text-[#002B80] border-2 border-[#7CE3F8] font-display font-bold text-xl cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={!tvConnectCode.trim()}
                    className="tv-focusable py-4 rounded-2xl bg-[#002B80] hover:bg-[#003CA8] text-white font-display font-bold text-xl cursor-pointer disabled:opacity-45"
                  >
                    Conectar
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* Modal Como Jogar (TV - letras grandes) */}
        {showRules && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#002B80]/70 p-6"
            onClick={() => setShowRules(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl bg-white rounded-[2.25rem] p-8 shadow-2xl border-4 border-[#7CE3F8] max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-display text-3xl font-bold text-[#002B80] flex items-center gap-3">
                  <HugeiconsIcon
                    icon={SparklesIcon}
                    size={30}
                    strokeWidth={2.2}
                    className="text-[#FF3B1D]"
                  />
                  Como Jogar na TV
                </h2>
                <button
                  type="button"
                  onClick={() => setShowRules(false)}
                  className="tv-focusable p-2.5 rounded-2xl bg-[#ECFBFF] text-[#06214D] cursor-pointer"
                  aria-label="Fechar regras"
                >
                  <HugeiconsIcon
                    icon={Cancel01Icon}
                    size={26}
                    strokeWidth={2.3}
                  />
                </button>
              </div>

              <ol className="space-y-4 text-lg text-[#06214D] font-bold">
                <li className="flex gap-4 items-start">
                  <span className="w-9 h-9 rounded-full bg-[#19B5E8] text-white font-display font-bold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span>
                    <strong>Abra a Sala na TV:</strong> Um QR Code gigante
                    aparece na tela. Todos apontam a câmera do celular para
                    entrar.
                  </span>
                </li>
                <li className="flex gap-4 items-start">
                  <span className="w-9 h-9 rounded-full bg-[#19B5E8] text-white font-display font-bold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span>
                    <strong>Responda no Celular:</strong> Uma pergunta aparece
                    na TV. Escreva no seu celular o que você acha que a{' '}
                    <strong>maioria</strong> vai responder.
                  </span>
                </li>
                <li className="flex gap-4 items-start">
                  <span className="w-9 h-9 rounded-full bg-[#19B5E8] text-white font-display font-bold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <span>
                    <strong>Compare no Telão:</strong> Todas as respostas são
                    reveladas juntas na TV para o debate da sala!
                  </span>
                </li>
                <li className="flex gap-4 items-start">
                  <FishToken size="md" />
                  <span>
                    <strong>Menos peixes vence:</strong> Quem responder fora da
                    maioria leva <strong>+1 peixe</strong>. Quem tiver menos
                    peixes no final ganha!
                  </span>
                </li>
              </ol>

              <button
                ref={rulesCloseBtnRef}
                type="button"
                onClick={() => setShowRules(false)}
                className="tv-focusable mt-7 w-full py-4 rounded-2xl bg-[#002B80] text-white font-display font-bold text-xl cursor-pointer hover:bg-[#003CA8]"
              >
                Entendi, bora jogar!
              </button>
            </motion.div>
          </div>
        )}
      </div>
    );
  }

  // ==================== EXPERIÊNCIA PADRÃO (CELULAR / DESKTOP) ====================
  return (
    <div className="safe-screen sm:px-6 py-6 sm:py-12 flex flex-col items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 280, damping: 24 }}
        className="w-full max-w-md"
      >
        {/* Logo Header matching the original box */}
        <div className="text-center mb-6 sm:mb-7 select-none">
          <h1 className="title-fluxo title-fluid-lg font-bold leading-[0.94] -rotate-2">
            SEGUE
            <br />
            O FLUXO
          </h1>
          <p className="mt-3 text-sm sm:text-base font-bold text-[#06214D]/90 max-w-xs mx-auto px-2">
            Não importa a sua opinião — responda como a maioria ou leve um
            peixe!
          </p>
        </div>

        {/* Main Card */}
        <div className="bg-white/92 backdrop-blur-md rounded-3xl p-5 sm:p-7 shadow-2xl border-2 border-white">
          {initialCode && (
            <div className="mb-4 p-3 rounded-2xl bg-[#ECFBFF] border border-[#7CE3F8] text-[#002B80] text-xs sm:text-sm font-bold text-center">
              Convite para a sala{' '}
              <span className="font-display tracking-widest text-[#FF3B1D]">
                {initialCode}
              </span>
              ! Digite seu apelido e clique em <strong>Entrar</strong>.
            </div>
          )}

          <div className="mb-4 sm:mb-5">
            <label
              htmlFor="player-name"
              className="block text-xs font-extrabold uppercase tracking-wider text-[#0066CC] mb-1.5"
            >
              Seu Apelido na Mesa
            </label>
            <input
              id="player-name"
              type="text"
              maxLength={18}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Alex, Mari, Peixinho..."
              className="w-full px-4 py-3 rounded-2xl bg-[#ECFBFF] border-2 border-[#7CE3F8] focus:border-[#0066CC] focus:outline-none text-[#06214D] font-bold text-sm sm:text-base placeholder:text-[#06214D]/40 transition"
            />
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-2xl bg-[#FF3B1D]/10 border border-[#FF3B1D]/30 text-[#B81D00] text-xs sm:text-sm font-bold">
              {error}
            </div>
          )}

          {/* Primary Action */}
          <form onSubmit={handleCreateOnline} className="space-y-2.5">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setUseCreatePassword((prev) => !prev);
                  if (useCreatePassword) setCreatePassword('');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0066CC] hover:text-[#002B80] transition cursor-pointer"
              >
                <HugeiconsIcon
                  icon={LockPasswordIcon}
                  size={14}
                  strokeWidth={2.3}
                />
                {useCreatePassword
                  ? 'Remover senha da sala'
                  : 'Proteger sala com senha (opcional)'}
              </button>
            </div>

            {useCreatePassword && (
              <input
                type="password"
                maxLength={32}
                value={createPassword}
                onChange={(e) => setCreatePassword(e.target.value)}
                placeholder="Digite uma senha para a sala..."
                className="w-full px-4 py-2.5 rounded-2xl bg-[#ECFBFF] border-2 border-[#7CE3F8] focus:border-[#0066CC] focus:outline-none text-[#06214D] font-bold text-sm placeholder:text-[#06214D]/40 transition"
              />
            )}

            <button
              type="submit"
              disabled={loading || !isFirebaseConfigured}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-gradient-to-b from-[#FF5630] to-[#FF3B1D] hover:brightness-105 active:scale-[0.98] text-white font-display font-bold text-base sm:text-lg shadow-[0_4px_0_#B81D00] transition cursor-pointer disabled:opacity-60"
            >
              <HugeiconsIcon
                icon={AddCircleIcon}
                size={20}
                strokeWidth={2.2}
              />
              {loading ? 'Criando sala...' : 'Criar Sala Online'}
            </button>
          </form>

          {/* Modo Presencial (Telão / TV) */}
          <button
            type="button"
            disabled={loading || !isFirebaseConfigured}
            onClick={onCreateTvRoom}
            className="mt-3 w-full flex items-center justify-center gap-2.5 py-3 px-4 rounded-2xl bg-[#ECFBFF] hover:bg-[#DDF7FC] active:scale-[0.98] text-[#002B80] border-2 border-[#7CE3F8] font-display font-bold text-sm sm:text-base transition cursor-pointer disabled:opacity-60"
          >
            <HugeiconsIcon
              icon={Tv01Icon}
              size={20}
              strokeWidth={2.2}
              className="text-[#0066CC]"
            />
            <span>Jogar na TV / Presencial</span>
            <span className="px-2 py-0.5 rounded-full bg-[#FFE600] text-[#002B80] text-[10px] font-extrabold uppercase tracking-wider">
              Telão
            </span>
          </button>

          {/* Join Room Divider */}
          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#7CE3F8]" />
            <span className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-[#0066CC]/70 whitespace-nowrap">
              ou entre com código
            </span>
            <div className="h-px flex-1 bg-[#7CE3F8]" />
          </div>

          <form onSubmit={handleJoin} className="space-y-2.5">
            <div className="flex flex-col xs:flex-row sm:flex-row gap-2">
              <input
                type="text"
                maxLength={6}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="CÓDIGO"
                className="w-full sm:w-36 px-4 py-3 rounded-2xl bg-[#ECFBFF] border-2 border-[#7CE3F8] focus:border-[#0066CC] focus:outline-none text-center font-display font-bold text-lg tracking-widest text-[#002B80] uppercase placeholder:text-[#06214D]/35"
              />
              <button
                type="submit"
                disabled={loading || !joinCode.trim()}
                className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-[#002B80] hover:bg-[#003CA8] active:scale-[0.98] text-white font-display font-bold text-base shadow-[0_4px_0_#001747] transition cursor-pointer disabled:opacity-45"
              >
                <HugeiconsIcon
                  icon={Login01Icon}
                  size={18}
                  strokeWidth={2.2}
                />
                Entrar
              </button>
            </div>
            {passwordRequired && (
              <input
                type="password"
                maxLength={32}
                autoFocus
                value={joinPassword}
                onChange={(e) => setJoinPassword(e.target.value)}
                placeholder="Senha da sala..."
                className="w-full px-4 py-2.5 rounded-2xl bg-[#FFF5F2] border-2 border-[#FF5630]/60 focus:border-[#FF3B1D] focus:outline-none text-[#06214D] font-bold text-sm placeholder:text-[#06214D]/45 transition"
              />
            )}
          </form>

          {/* Footer */}
          <div className="mt-5 pt-4 border-t border-[#DDF7FC] flex items-center justify-center gap-5 text-xs font-bold">
            <button
              type="button"
              onClick={() => setShowRules(true)}
              className="inline-flex items-center gap-1.5 text-[#0066CC] hover:text-[#002B80] cursor-pointer"
            >
              <HugeiconsIcon
                icon={HelpCircleIcon}
                size={16}
                strokeWidth={2.2}
              />
              Como Jogar
            </button>
            {onToggleTvMode && (
              <button
                type="button"
                onClick={onToggleTvMode}
                className="inline-flex items-center gap-1.5 text-[#0066CC] hover:text-[#002B80] cursor-pointer"
              >
                <HugeiconsIcon icon={Tv01Icon} size={16} strokeWidth={2.2} />
                Modo TV
              </button>
            )}
          </div>
        </div>
      </motion.div>

      {/* Rules Modal */}
      {showRules && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#002B80]/60 backdrop-blur-sm p-4"
          onClick={() => setShowRules(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-3xl p-5 sm:p-6 shadow-2xl border-2 border-[#7CE3F8] max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#002B80] flex items-center gap-2">
                <HugeiconsIcon
                  icon={SparklesIcon}
                  size={22}
                  strokeWidth={2.2}
                  className="text-[#FF3B1D]"
                />
                Como Jogar
              </h2>
              <button
                type="button"
                onClick={() => setShowRules(false)}
                className="p-1.5 rounded-xl hover:bg-[#ECFBFF] text-[#06214D] cursor-pointer"
                aria-label="Fechar regras"
              >
                <HugeiconsIcon
                  icon={Cancel01Icon}
                  size={20}
                  strokeWidth={2.2}
                />
              </button>
            </div>

            <div className="mb-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ECFBFF] text-[#0066CC] text-xs font-extrabold">
              <HugeiconsIcon
                icon={UserGroupIcon}
                size={14}
                strokeWidth={2.2}
              />
              Ideal para 4 a 8 jogadores online
            </div>

            <ol className="space-y-3 text-sm text-[#06214D] font-semibold">
              <li className="flex gap-3">
                <span className="w-6 h-6 rounded-full bg-[#19B5E8] text-white font-display font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <span>
                  <strong>Compre:</strong> Uma pergunta é sorteada para toda a
                  mesa (ex: "Qual o melhor sabor de pizza?").
                </span>
              </li>
              <li className="flex gap-3">
                <span className="w-6 h-6 rounded-full bg-[#19B5E8] text-white font-display font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <span>
                  <strong>Responda na Lousa:</strong> Esqueça sua opinião
                  pessoal! Escreva o que você acha que a{' '}
                  <strong>maioria</strong> vai responder.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="w-6 h-6 rounded-full bg-[#19B5E8] text-white font-display font-bold flex items-center justify-center shrink-0">
                  3
                </span>
                <span>
                  <strong>Compare:</strong> Todas as lousas são reveladas juntas
                  e respostas parecidas são agrupadas.
                </span>
              </li>
              <li className="flex gap-3 items-start">
                <FishToken size="sm" />
                <span>
                  <strong>Pontue:</strong> Quem deu uma resposta diferente da
                  maioria falhou em seguir o fluxo e ganha{' '}
                  <strong>+1 peixe</strong>. Quem tiver{' '}
                  <strong>MENOS peixes</strong> no final vence!
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowRules(false)}
              className="mt-5 w-full py-3 rounded-2xl bg-[#002B80] text-white font-display font-bold cursor-pointer hover:bg-[#003CA8]"
            >
              Entendi, bora jogar!
            </button>
          </motion.div>
        </div>
      )}
    </div>
  );
};
