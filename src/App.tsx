import { useEffect, useState } from 'react';
import { OceanBackground } from './components/OceanBackground';
import { PwaInstallBanner } from './components/PwaInstallBanner';
import { HomeScreen } from './components/HomeScreen';
import { LobbyScreen } from './components/LobbyScreen';
import { GameTable } from './components/GameTable';
import { useGameRoom } from './hooks/useGameRoom';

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

  const [initialRoomCode] = useState<string>(() => {
    const match = window.location.pathname.match(/^\/r\/([A-Za-z0-9]{4,6})\/?$/);
    return match ? match[1].toUpperCase() : '';
  });

  // Mantém a URL sincronizada com /r/CODIGO quando está em uma sala
  useEffect(() => {
    if (room?.code) {
      const targetPath = `/r/${room.code}`;
      if (window.location.pathname !== targetPath) {
        window.history.replaceState(null, '', targetPath);
      }
    } else if (window.location.pathname.startsWith('/r/') && !initialRoomCode) {
      window.history.replaceState(null, '', '/');
    }
  }, [room?.code, initialRoomCode]);

  return (
    <>
      <OceanBackground />
      <PwaInstallBanner />
      {!room ? (
        <HomeScreen
          initialCode={initialRoomCode}
          isFirebaseConfigured={isFirebaseConfigured}
          loading={loading}
          error={error}
          onCreateRoom={createRoom}
          onJoinRoom={joinRoom}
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
          onLeave={leaveRoom}
          onDeleteRoom={deleteRoom}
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
          onLeave={leaveRoom}
          onDeleteRoom={deleteRoom}
        />
      )}
    </>
  );
}

export default App;
