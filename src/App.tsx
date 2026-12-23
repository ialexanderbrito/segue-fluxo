import { useEffect, useRef, useState } from 'react';
import { OceanBackground } from './components/OceanBackground';
import { PwaInstallBanner } from './components/PwaInstallBanner';
import { HomeScreen } from './components/HomeScreen';
import { InviteScreen } from './components/InviteScreen';
import { NotFoundScreen } from './components/NotFoundScreen';
import { LoadingScreen } from './components/LoadingScreen';
import { LobbyScreen } from './components/LobbyScreen';
import { GameTable } from './components/GameTable';
import { TvScreen } from './components/TvScreen';
import { PhoneController } from './components/PhoneController';
import { useGameRoom } from './hooks/useGameRoom';
import { useTvMode } from './hooks/useTvMode';

type AppRoute =
  | { type: 'home' }
  | { type: 'invite'; code: string }
  | { type: 'tv'; code: string }
  | { type: 'not-found'; pathname: string };

function parseRoute(pathname: string): AppRoute {
  if (pathname === '/' || pathname === '') {
    return { type: 'home' };
  }

  const inviteMatch = pathname.match(/^\/r\/([A-Za-z0-9]{4,6})\/?$/);
  if (inviteMatch) {
    return { type: 'invite', code: inviteMatch[1].toUpperCase() };
  }

  const tvMatch = pathname.match(/^\/tv\/([A-Za-z0-9]{4,6})\/?$/);
  if (tvMatch) {
    return { type: 'tv', code: tvMatch[1].toUpperCase() };
  }

  return { type: 'not-found', pathname };
}

export function App() {
  const {
    room,
    playerId,
    isHost,
    isReader,
    isTvDisplay,
    isTvHost,
    isDemoMode,
    isFirebaseConfigured,
    loading,
    error,
    passwordRequired,
    submittingAnswer,
    answerError,
    createRoom,
    createTvRoom,
    connectTvRoom,
    joinRoom,
    cancelPendingOperation,
    leaveRoom,
    deleteRoom,
    addBot,
    removeBot,
    updateConfig,
    startNextRound,
    submitAnswer,
    revealAnswers,
    handleMergeGroups,
    handleSplitPlayer,
    confirmRoundScoring,
    restartGame,
  } = useGameRoom();

  const { isTvMode, isAutoDetectedTv, toggleTvMode } = useTvMode();

  const [pathname, setPathname] = useState<string>(
    () => window.location.pathname
  );

  useEffect(() => {
    const handlePopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateToHome = () => {
    if (window.location.pathname !== '/') {
      window.history.pushState(null, '', '/');
    }
    setPathname('/');
  };

  const handleLeaveRoom = async () => {
    navigateToHome();
    await leaveRoom();
  };

  const handleDeleteRoom = async () => {
    navigateToHome();
    await deleteRoom();
  };

  // Mantém a URL sincronizada com /r/CODIGO ou /tv/CODIGO quando está em uma sala
  useEffect(() => {
    if (room?.code) {
      const targetPath = isTvDisplay ? `/tv/${room.code}` : `/r/${room.code}`;
      if (window.location.pathname !== targetPath) {
        window.history.replaceState(null, '', targetPath);
      }
    }
  }, [room?.code, isTvDisplay]);

  const route = parseRoute(pathname);
  const autoConnectTvCodeRef = useRef<string | null>(null);

  // Auto-conecta ao Telão se o usuário abrir diretamente /tv/CODIGO (apenas uma vez por código)
  useEffect(() => {
    if (route.type !== 'tv') {
      autoConnectTvCodeRef.current = null;
      return;
    }
    if (
      !room &&
      !loading &&
      !error &&
      autoConnectTvCodeRef.current !== route.code
    ) {
      autoConnectTvCodeRef.current = route.code;
      connectTvRoom(route.code);
    }
  }, [room, loading, error, route, connectTvRoom]);

  return (
    <>
      <OceanBackground reducedMotion={isTvMode} />
      {!isTvMode && <PwaInstallBanner />}
      {loading && (
        <LoadingScreen
          overlay
          isTvMode={isTvMode}
          onCancel={cancelPendingOperation}
          message={
            route.type === 'invite'
              ? `Entrando na sala ${route.code}...`
              : isTvMode
                ? 'Abrindo sala na TV...'
                : 'Seguindo o fluxo...'
          }
          subtitle="Conectando à mesa em tempo real"
        />
      )}
      {!room ? (
        route.type === 'invite' ? (
          <InviteScreen
            roomCode={route.code}
            isFirebaseConfigured={isFirebaseConfigured}
            loading={loading}
            error={error}
            passwordRequired={passwordRequired}
            onJoinRoom={joinRoom}
            onBackHome={navigateToHome}
          />
        ) : route.type === 'not-found' ? (
          <NotFoundScreen pathname={route.pathname} onGoHome={navigateToHome} />
        ) : (
          <HomeScreen
            isFirebaseConfigured={isFirebaseConfigured}
            isTvMode={isTvMode}
            isAutoDetectedTv={isAutoDetectedTv}
            loading={loading}
            error={error}
            passwordRequired={passwordRequired}
            onCreateRoom={createRoom}
            onCreateTvRoom={createTvRoom}
            onConnectTvRoom={connectTvRoom}
            onJoinRoom={joinRoom}
            onToggleTvMode={toggleTvMode}
          />
        )
      ) : isTvDisplay ? (
        <TvScreen
          room={room}
          isTvHost={isTvHost}
          isTvMode={isTvMode}
          onStartGame={startNextRound}
          onRevealAnswers={revealAnswers}
          onConfirmScoring={confirmRoundScoring}
          onNextRound={startNextRound}
          onRestart={restartGame}
          onCloseTv={isTvHost ? handleDeleteRoom : handleLeaveRoom}
        />
      ) : room.phase === 'lobby' ? (
        <LobbyScreen
          room={room}
          isHost={isHost}
          isDemoMode={isDemoMode}
          onUpdateConfig={updateConfig}
          onAddBot={addBot}
          onRemoveBot={removeBot}
          onStartGame={startNextRound}
          onLeave={handleLeaveRoom}
          onDeleteRoom={handleDeleteRoom}
        />
      ) : room.mode === 'local_tv' && !(isHost && room.phase === 'comparing') ? (
        <PhoneController
          room={room}
          playerId={playerId}
          isHost={isHost}
          isSubmittingAnswer={submittingAnswer}
          answerError={answerError}
          onSubmitAnswer={submitAnswer}
          onRevealAnswers={revealAnswers}
          onNextRound={startNextRound}
          onRestart={restartGame}
          onLeave={handleLeaveRoom}
        />
      ) : (
        <GameTable
          room={room}
          playerId={playerId}
          isHost={isHost}
          isReader={isReader}
          onSubmitAnswer={submitAnswer}
          onRevealAnswers={revealAnswers}
          onMergeGroups={handleMergeGroups}
          onSplitPlayer={handleSplitPlayer}
          onConfirmScoring={confirmRoundScoring}
          onNextRound={startNextRound}
          onRestart={restartGame}
          onLeave={handleLeaveRoom}
          onDeleteRoom={handleDeleteRoom}
        />
      )}
    </>
  );
}

export default App;
