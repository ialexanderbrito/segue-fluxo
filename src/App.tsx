import { useEffect, useState } from 'react';
import { OceanBackground } from './components/OceanBackground';
import { PwaInstallBanner } from './components/PwaInstallBanner';
import { HomeScreen } from './components/HomeScreen';
import { InviteScreen } from './components/InviteScreen';
import { NotFoundScreen } from './components/NotFoundScreen';
import { LoadingScreen } from './components/LoadingScreen';
import { LobbyScreen } from './components/LobbyScreen';
import { GameTable } from './components/GameTable';
import { useGameRoom } from './hooks/useGameRoom';

type AppRoute =
  | { type: 'home' }
  | { type: 'invite'; code: string }
  | { type: 'not-found'; pathname: string };

function parseRoute(pathname: string): AppRoute {
  if (pathname === '/' || pathname === '') {
    return { type: 'home' };
  }

  const inviteMatch = pathname.match(/^\/r\/([A-Za-z0-9]{4,6})\/?$/);
  if (inviteMatch) {
    return { type: 'invite', code: inviteMatch[1].toUpperCase() };
  }

  return { type: 'not-found', pathname };
}

export function App() {
  const {
    room,
    playerId,
    isHost,
    isReader,
    isDemoMode,
    isFirebaseConfigured,
    loading,
    error,
    createRoom,
    joinRoom,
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
    await leaveRoom();
    navigateToHome();
  };

  const handleDeleteRoom = async () => {
    await deleteRoom();
    navigateToHome();
  };

  // Mantém a URL sincronizada com /r/CODIGO quando está em uma sala
  useEffect(() => {
    if (room?.code) {
      const targetPath = `/r/${room.code}`;
      if (window.location.pathname !== targetPath) {
        window.history.replaceState(null, '', targetPath);
      }
    }
  }, [room?.code]);

  const route = parseRoute(pathname);

  return (
    <>
      <OceanBackground />
      <PwaInstallBanner />
      {loading && (
        <LoadingScreen
          overlay
          message={
            route.type === 'invite'
              ? `Entrando na sala ${route.code}...`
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
            onJoinRoom={joinRoom}
            onBackHome={navigateToHome}
          />
        ) : route.type === 'not-found' ? (
          <NotFoundScreen pathname={route.pathname} onGoHome={navigateToHome} />
        ) : (
          <HomeScreen
            isFirebaseConfigured={isFirebaseConfigured}
            loading={loading}
            error={error}
            onCreateRoom={createRoom}
            onJoinRoom={joinRoom}
          />
        )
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
