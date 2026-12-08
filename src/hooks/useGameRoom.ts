import { useCallback, useEffect, useRef, useState } from 'react';
import {
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, ensureAnonymousAuth, isFirebaseConfigured } from '../lib/firebase';
import {
  AVATAR_COLORS,
  buildInitialGroups,
  calculateRoundPenalties,
  drawNextCard,
  generateRoomCode,
  mergeGroups,
  splitPlayerFromGroup,
} from '../lib/gameEngine';
import type {
  Player,
  RoomConfig,
  RoomState,
  RoundState,
} from '../types/game';

const DEFAULT_CONFIG: RoomConfig = {
  decks: ['classico'],
  winCondition: 'rounds',
  maxRounds: 10,
  fishLimit: 5,
  timerSeconds: 45,
};

const BOT_NAMES = [
  'Mariana',
  'Lucas',
  'Bia',
  'Thiago',
  'Júlia',
  'Pedro',
  'Camila',
];

function pickBotAnswer(card: RoundState['card']): string {
  if (card.botAnswers && card.botAnswers.length > 0) {
    // Tendência realista: 65% chance de escolher uma das 2 respostas mais comuns
    const r = Math.random();
    if (r < 0.45) return card.botAnswers[0];
    if (r < 0.75 && card.botAnswers.length > 1) return card.botAnswers[1];
    const idx = Math.floor(Math.random() * card.botAnswers.length);
    return card.botAnswers[idx];
  }
  if (card.options) {
    return Math.random() < 0.6 ? card.options[0] : card.options[1];
  }
  return 'Com certeza!';
}

export function useGameRoom() {
  const [room, setRoom] = useState<RoomState | null>(null);
  const [playerId, setPlayerId] = useState<string>('');
  const [isTvDisplay, setIsTvDisplay] = useState<boolean>(false);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(!isFirebaseConfigured);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [passwordRequired, setPasswordRequired] = useState<boolean>(false);

  const unsubRef = useRef<(() => void) | null>(null);

  // Limpa listener do Firestore ao desmontar
  useEffect(() => {
    return () => {
      unsubRef.current?.();
    };
  }, []);

  const persistRoom = useCallback(
    async (next: RoomState) => {
      if (isDemoMode || !db) {
        setRoom(next);
        return;
      }
      const ref = doc(db, 'rooms', next.code);
      await setDoc(ref, next);
    },
    [isDemoMode]
  );

  const subscribeToRoom = useCallback((code: string) => {
    if (!db) return;
    unsubRef.current?.();
    const ref = doc(db, 'rooms', code);
    unsubRef.current = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          setRoom(snap.data() as RoomState);
        } else {
          unsubRef.current?.();
          unsubRef.current = null;
          setRoom(null);
          setError('A sala foi encerrada pelo Host.');
        }
      },
      (err) => {
        console.error(err);
        setError('Erro ao sincronizar com o Firebase.');
      }
    );
  }, []);

  // Criar sala (Online ou Demo)
  const createRoom = useCallback(
    async (playerName: string, forceDemo = false, password = '') => {
      setError(null);
      setPasswordRequired(false);
      setLoading(true);
      const useDemo = forceDemo || !isFirebaseConfigured;
      setIsDemoMode(useDemo);

      try {
        const uid = useDemo
          ? `local-${Math.random().toString(36).slice(2, 9)}`
          : await ensureAnonymousAuth();
        setPlayerId(uid);

        const code = generateRoomCode();
        const now = Date.now();
        const hostPlayer: Player = {
          id: uid,
          name: playerName.trim() || 'Jogador 1',
          fish: 0,
          isHost: true,
          avatarColor: AVATAR_COLORS[0],
          joinedAt: now,
        };

        const initialPlayers: Player[] = [hostPlayer];

        // No modo demo, já começa com 3 bots para completar 4 jogadores (mínimo oficial)
        if (useDemo) {
          for (let i = 0; i < 3; i++) {
            initialPlayers.push({
              id: `bot-${i + 1}`,
              name: BOT_NAMES[i],
              fish: 0,
              isHost: false,
              isBot: true,
              avatarColor: AVATAR_COLORS[(i + 1) % AVATAR_COLORS.length],
              joinedAt: now + i + 1,
            });
          }
        }

        const cleanPassword = password.trim().slice(0, 32);
        const newRoom: RoomState = {
          code,
          mode: 'online',
          ...(cleanPassword ? { password: cleanPassword } : {}),
          phase: 'lobby',
          hostId: uid,
          config: { ...DEFAULT_CONFIG },
          players: initialPlayers,
          usedCardIds: [],
          currentRound: null,
          history: [],
          createdAt: now,
          updatedAt: now,
        };

        setIsTvDisplay(false);
        if (useDemo) {
          setRoom(newRoom);
        } else {
          await setDoc(doc(db!, 'rooms', code), newRoom);
          subscribeToRoom(code);
        }
      } catch (err) {
        console.error(err);
        setError('Não foi possível criar a sala. Verifique sua conexão.');
      } finally {
        setLoading(false);
      }
    },
    [subscribeToRoom]
  );

  // Criar sala Presencial (Telão / TV): a TV é o hostId e o 1º celular que entrar vira vipId
  const createTvRoom = useCallback(async () => {
    setError(null);
    if (!isFirebaseConfigured || !db) {
      setError(
        'Configure o Firebase no .env.local para usar o Modo Presencial (Telão + Celulares).'
      );
      return;
    }

    setLoading(true);
    setIsDemoMode(false);
    try {
      const uid = await ensureAnonymousAuth();
      const code = generateRoomCode();
      const now = Date.now();

      const newRoom: RoomState = {
        code,
        mode: 'local_tv',
        phase: 'lobby',
        hostId: uid,
        vipId: '',
        config: { ...DEFAULT_CONFIG },
        players: [],
        usedCardIds: [],
        currentRound: null,
        history: [],
        createdAt: now,
        updatedAt: now,
      };

      setPlayerId(uid);
      setIsTvDisplay(true);
      await setDoc(doc(db, 'rooms', code), newRoom);
      subscribeToRoom(code);
    } catch (err) {
      console.error(err);
      setError('Não foi possível abrir o Telão. Verifique sua conexão.');
    } finally {
      setLoading(false);
    }
  }, [subscribeToRoom]);

  // Conectar um Telão / TV a uma sala existente (ex: via rota /tv/CODIGO)
  const connectTvRoom = useCallback(
    async (roomCode: string) => {
      setError(null);
      if (!isFirebaseConfigured || !db) {
        setError('Firebase não configurado no .env.local.');
        return;
      }

      setLoading(true);
      setIsDemoMode(false);
      try {
        const code = roomCode.trim().toUpperCase();
        const uid = await ensureAnonymousAuth();
        const ref = doc(db, 'rooms', code);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          setError(`Sala "${code}" não encontrada.`);
          setLoading(false);
          return;
        }
        setPlayerId(uid);
        setIsTvDisplay(true);
        subscribeToRoom(code);
      } catch (err) {
        console.error(err);
        setError('Erro ao conectar o Telão à sala.');
      } finally {
        setLoading(false);
      }
    },
    [subscribeToRoom]
  );

  // Entrar em sala existente (Firebase Online)
  const joinRoom = useCallback(
    async (roomCode: string, playerName: string, password = '') => {
      setError(null);
      if (!isFirebaseConfigured || !db) {
        setError(
          'Firebase não configurado no .env.local. Use o Modo Demo com Bots para testar localmente!'
        );
        return;
      }

      setLoading(true);
      setIsDemoMode(false);
      try {
        const code = roomCode.trim().toUpperCase();
        const uid = await ensureAnonymousAuth();
        setPlayerId(uid);

        const ref = doc(db, 'rooms', code);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          setPasswordRequired(false);
          setError(`Sala "${code}" não encontrada.`);
          setLoading(false);
          return;
        }

        const data = snap.data() as RoomState;
        const alreadyIn = data.players.some((p) => p.id === uid);

        if (!alreadyIn) {
          if (data.password && data.password.trim().length > 0) {
            setPasswordRequired(true);
            if (!password.trim()) {
              setError(
                'Esta sala é protegida por senha. Digite a senha para entrar.'
              );
              setLoading(false);
              return;
            }
            if (password.trim() !== data.password) {
              setError('Senha incorreta. Verifique com o Host da sala.');
              setLoading(false);
              return;
            }
          }

          if (data.players.length >= 8) {
            setError('Esta sala já está cheia (máximo de 8 jogadores).');
            setLoading(false);
            return;
          }
          if (data.phase !== 'lobby') {
            setError('A partida já começou nesta sala.');
            setLoading(false);
            return;
          }

          const becomesVip =
            data.mode === 'local_tv' &&
            (!data.vipId || data.players.length === 0);

          const newPlayer: Player = {
            id: uid,
            name: playerName.trim() || `Jogador ${data.players.length + 1}`,
            fish: 0,
            isHost: becomesVip,
            avatarColor: AVATAR_COLORS[data.players.length % AVATAR_COLORS.length],
            joinedAt: Date.now(),
          };

          await updateDoc(ref, {
            players: [...data.players, newPlayer],
            ...(becomesVip ? { vipId: uid } : {}),
            updatedAt: Date.now(),
          });
        }

        setPasswordRequired(false);
        setIsTvDisplay(false);
        subscribeToRoom(code);
      } catch (err) {
        console.error(err);
        setError('Erro ao entrar na sala.');
      } finally {
        setLoading(false);
      }
    },
    [subscribeToRoom]
  );

  const leaveRoom = useCallback(async () => {
    const currentRoom = room;
    const uid = playerId;
    const wasTv = isTvDisplay;
    unsubRef.current?.();
    unsubRef.current = null;
    setRoom(null);
    setIsTvDisplay(false);
    setError(null);
    setPasswordRequired(false);

    if (!wasTv && !isDemoMode && db && currentRoom && uid) {
      try {
        const ref = doc(db, 'rooms', currentRoom.code);
        const remaining = currentRoom.players.filter((p) => p.id !== uid);
        if (
          remaining.length === 0 &&
          currentRoom.hostId === uid &&
          currentRoom.mode !== 'local_tv'
        ) {
          await deleteDoc(ref);
        } else if (remaining.length !== currentRoom.players.length) {
          await updateDoc(ref, {
            players: remaining,
            updatedAt: Date.now(),
          });
        }
      } catch (err) {
        console.error(err);
      }
    }
  }, [room, playerId, isDemoMode, isTvDisplay]);

  const deleteRoom = useCallback(async () => {
    if (!room) return;
    const code = room.code;
    unsubRef.current?.();
    unsubRef.current = null;
    setRoom(null);
    setIsTvDisplay(false);
    setError(null);
    setPasswordRequired(false);
    if (!isDemoMode && db) {
      try {
        await deleteDoc(doc(db, 'rooms', code));
      } catch (err) {
        console.error(err);
      }
    }
  }, [room, isDemoMode]);

  // Adicionar/Remover bots no Modo Demo (4 a 8 jogadores)
  const addBot = useCallback(() => {
    if (!room || !isDemoMode || room.players.length >= 8) return;
    const usedNames = new Set(room.players.map((p) => p.name));
    const nextName =
      BOT_NAMES.find((n) => !usedNames.has(n)) || `Bot ${room.players.length}`;
    const bot: Player = {
      id: `bot-${Date.now()}`,
      name: nextName,
      fish: 0,
      isHost: false,
      isBot: true,
      avatarColor: AVATAR_COLORS[room.players.length % AVATAR_COLORS.length],
      joinedAt: Date.now(),
    };
    setRoom({ ...room, players: [...room.players, bot], updatedAt: Date.now() });
  }, [room, isDemoMode]);

  const removeBot = useCallback(
    (botId: string) => {
      if (!room || !isDemoMode) return;
      setRoom({
        ...room,
        players: room.players.filter((p) => p.id !== botId),
        updatedAt: Date.now(),
      });
    },
    [room, isDemoMode]
  );

  const updateConfig = useCallback(
    async (partial: Partial<RoomConfig>) => {
      if (!room) return;
      const next: RoomState = {
        ...room,
        config: { ...room.config, ...partial },
        updatedAt: Date.now(),
      };
      await persistRoom(next);
    },
    [room, persistRoom]
  );

  // Iniciar partida ou avançar para a próxima rodada
  const startNextRound = useCallback(async () => {
    if (!room) return;
    const roundNumber = (room.currentRound?.number ?? 0) + 1;
    const readerIdx = (roundNumber - 1) % room.players.length;
    const reader = room.players[readerIdx];
    const card = drawNextCard(room.config.decks, room.usedCardIds);

    const newRound: RoundState = {
      number: roundNumber,
      readerId: reader.id,
      card,
      startedAt: Date.now(),
      answers: {},
      groups: [],
      penalizedPlayerIds: [],
      majorityGroupIds: [],
    };

    const next: RoomState = {
      ...room,
      phase: 'answering',
      usedCardIds: [...room.usedCardIds, card.id],
      currentRound: newRound,
      updatedAt: Date.now(),
    };

    await persistRoom(next);
  }, [room, persistRoom]);

  // Bots respondem automaticamente no Modo Demo durante a fase 'answering'
  useEffect(() => {
    if (!isDemoMode || !room || room.phase !== 'answering' || !room.currentRound) {
      return;
    }
    const botsPending = room.players.filter(
      (p) => p.isBot && !room.currentRound!.answers[p.id]
    );
    if (botsPending.length === 0) return;

    const timer = window.setTimeout(() => {
      setRoom((prev) => {
        if (!prev || prev.phase !== 'answering' || !prev.currentRound) return prev;
        const bot = prev.players.find(
          (p) => p.isBot && !prev.currentRound!.answers[p.id]
        );
        if (!bot) return prev;

        const nextAnswers = {
          ...prev.currentRound.answers,
          [bot.id]: {
            playerId: bot.id,
            rawText: pickBotAnswer(prev.currentRound.card),
            submittedAt: Date.now(),
          },
        };

        return {
          ...prev,
          currentRound: {
            ...prev.currentRound,
            answers: nextAnswers,
          },
          updatedAt: Date.now(),
        };
      });
    }, 650 + Math.random() * 700);

    return () => window.clearTimeout(timer);
  }, [isDemoMode, room]);

  // Enviar resposta da lousa
  const submitAnswer = useCallback(
    async (rawText: string) => {
      if (!room || !room.currentRound || !playerId) return;
      const trimmed = rawText.trim();
      if (!trimmed) return;

      const nextAnswers = {
        ...room.currentRound.answers,
        [playerId]: {
          playerId,
          rawText: trimmed,
          submittedAt: Date.now(),
        },
      };

      const next: RoomState = {
        ...room,
        currentRound: {
          ...room.currentRound,
          answers: nextAnswers,
        },
        updatedAt: Date.now(),
      };

      await persistRoom(next);
    },
    [room, playerId, persistRoom]
  );

  // Revelar todas as lousas e agrupar respostas automaticamente
  const revealAnswers = useCallback(async () => {
    if (!room || !room.currentRound) return;
    const groups = buildInitialGroups(room.currentRound.answers, room.players);
    const { majorityGroupIds, penalizedPlayerIds } =
      calculateRoundPenalties(groups);

    const next: RoomState = {
      ...room,
      phase: 'comparing',
      currentRound: {
        ...room.currentRound,
        groups,
        majorityGroupIds,
        penalizedPlayerIds,
      },
      updatedAt: Date.now(),
    };

    await persistRoom(next);
  }, [room, persistRoom]);

  // Mesclar dois grupos equivalentes (ação do Host/Leitor)
  const handleMergeGroups = useCallback(
    async (sourceGroupId: string, targetGroupId: string) => {
      if (!room || !room.currentRound) return;
      const groups = mergeGroups(
        room.currentRound.groups,
        sourceGroupId,
        targetGroupId
      );
      const { majorityGroupIds, penalizedPlayerIds } =
        calculateRoundPenalties(groups);

      const next: RoomState = {
        ...room,
        currentRound: {
          ...room.currentRound,
          groups,
          majorityGroupIds,
          penalizedPlayerIds,
        },
        updatedAt: Date.now(),
      };
      await persistRoom(next);
    },
    [room, persistRoom]
  );

  // Separar um jogador de um grupo
  const handleSplitPlayer = useCallback(
    async (groupId: string, targetPlayerId: string) => {
      if (!room || !room.currentRound) return;
      const groups = splitPlayerFromGroup(
        room.currentRound.groups,
        groupId,
        targetPlayerId,
        room.currentRound.answers
      );
      const { majorityGroupIds, penalizedPlayerIds } =
        calculateRoundPenalties(groups);

      const next: RoomState = {
        ...room,
        currentRound: {
          ...room.currentRound,
          groups,
          majorityGroupIds,
          penalizedPlayerIds,
        },
        updatedAt: Date.now(),
      };
      await persistRoom(next);
    },
    [room, persistRoom]
  );

  // Confirmar pontuação da rodada e distribuir os peixes
  const confirmRoundScoring = useCallback(async () => {
    if (!room || !room.currentRound) return;
    const { penalizedPlayerIds, majorityGroupIds, groups, number, card } =
      room.currentRound;

    const updatedPlayers = room.players.map((p) =>
      penalizedPlayerIds.includes(p.id) ? { ...p, fish: p.fish + 1 } : p
    );

    const majorityLabels = groups
      .filter((g) => majorityGroupIds.includes(g.id))
      .map((g) => g.label);

    const historyEntry = {
      roundNumber: number,
      cardPrompt: card.prompt,
      deck: card.deck,
      majorityLabels,
      penalizedPlayerIds,
    };

    const reachedRoundLimit =
      room.config.winCondition === 'rounds' && number >= room.config.maxRounds;
    const reachedFishLimit =
      room.config.winCondition === 'fish_limit' &&
      updatedPlayers.some((p) => p.fish >= room.config.fishLimit);

    const next: RoomState = {
      ...room,
      phase: reachedRoundLimit || reachedFishLimit ? 'finished' : 'round_result',
      players: updatedPlayers,
      history: [...room.history, historyEntry],
      updatedAt: Date.now(),
    };

    await persistRoom(next);
  }, [room, persistRoom]);

  // Reiniciar partida mantendo os jogadores na sala
  const restartGame = useCallback(async () => {
    if (!room) return;
    const next: RoomState = {
      ...room,
      phase: 'lobby',
      players: room.players.map((p) => ({ ...p, fish: 0 })),
      usedCardIds: [],
      currentRound: null,
      history: [],
      updatedAt: Date.now(),
    };
    await persistRoom(next);
  }, [room, persistRoom]);

  const currentPlayer = room?.players.find((p) => p.id === playerId) ?? null;
  const isHost = Boolean(
    room &&
      currentPlayer &&
      (room.hostId === currentPlayer.id || room.vipId === currentPlayer.id)
  );
  const isReader = Boolean(
    room?.currentRound && currentPlayer && room.currentRound.readerId === currentPlayer.id
  );
  const isTvHost = Boolean(
    room && isTvDisplay && playerId && room.hostId === playerId
  );

  return {
    room,
    playerId,
    currentPlayer,
    isHost,
    isReader,
    isTvDisplay,
    isTvHost,
    isDemoMode,
    isFirebaseConfigured,
    loading,
    error,
    passwordRequired,
    createRoom,
    createTvRoom,
    connectTvRoom,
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
  };
}
