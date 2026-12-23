import { useCallback, useEffect, useRef, useState } from 'react';
import {
  deleteDoc,
  doc,
  FieldPath,
  getDoc,
  onSnapshot,
  runTransaction,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  db,
  ensureAnonymousAuth,
  formatFirebaseError,
  isFirebaseConfigured,
  withTimeout,
} from '../lib/firebase';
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
  GamePhase,
  Player,
  PlayerAnswer,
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

// Erro de regra de negócio ao entrar na sala (senha, lotação, fase, código)
class JoinRoomError extends Error {}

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
  const [submittingAnswer, setSubmittingAnswer] = useState<boolean>(false);
  const [answerErrorState, setAnswerErrorState] = useState<{
    message: string;
    roundNumber: number | null;
    phase: GamePhase;
  } | null>(null);

  const unsubRef = useRef<(() => void) | null>(null);
  const opIdRef = useRef<number>(0);

  const cancelPendingOperation = useCallback(() => {
    opIdRef.current += 1;
    setLoading(false);
    setError('Conexão cancelada. Você pode tentar novamente quando quiser.');
  }, []);

  // Limpa listener do Firestore ao desmontar
  useEffect(() => {
    return () => {
      unsubRef.current?.();
    };
  }, []);

  // Um novo erro de envio só vale para a rodada/fase atual
  const answerError =
    answerErrorState &&
    answerErrorState.roundNumber === (room?.currentRound?.number ?? null) &&
    answerErrorState.phase === room?.phase
      ? answerErrorState.message
      : null;

  /**
   * Grava apenas os campos informados (escrita atômica por campo).
   *
   * Importante: NUNCA usar `setDoc` com o objeto `room` inteiro aqui. Cada
   * celular tem uma cópia local (snapshot) que pode estar alguns milissegundos
   * atrasada; reescrever o documento inteiro apaga respostas/entradas de outros
   * jogadores e, por causa das regras do Firestore (`isSubmittingOwnAnswer`),
   * a escrita é rejeitada — o jogador fica preso sem conseguir enviar a resposta.
   */
  const patchRoom = useCallback(
    async (patch: Partial<RoomState>) => {
      if (!room) return;
      if (isDemoMode || !db) {
        setRoom((prev) =>
          prev ? { ...prev, ...patch, updatedAt: Date.now() } : prev
        );
        return;
      }
      await updateDoc(doc(db, 'rooms', room.code), {
        ...patch,
        updatedAt: Date.now(),
      });
    },
    [room, isDemoMode]
  );

  /**
   * Lê o estado mais recente do servidor dentro de uma transação, aplica o
   * `updater` e grava só o resultado. Evita perder dados quando a TV e o
   * celular VIP agem ao mesmo tempo.
   */
  const patchRoomAtomic = useCallback(
    async (updater: (current: RoomState) => Partial<RoomState> | null) => {
      if (!room) return;

      if (isDemoMode || !db) {
        setRoom((prev) => {
          if (!prev) return prev;
          const resolved = updater(prev);
          if (!resolved) return prev;
          return { ...prev, ...resolved, updatedAt: Date.now() } as RoomState;
        });
        return;
      }

      const database = db;
      await runTransaction(database, async (tx) => {
        const ref = doc(database, 'rooms', room.code);
        const snap = await tx.get(ref);
        if (!snap.exists()) return;
        const current = snap.data() as RoomState;
        const resolved = updater(current);
        if (!resolved) return;
        tx.update(ref, { ...resolved, updatedAt: Date.now() });
      });
    },
    [room, isDemoMode]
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
      const opId = ++opIdRef.current;
      setError(null);
      setPasswordRequired(false);
      setLoading(true);
      const useDemo = forceDemo || !isFirebaseConfigured;
      setIsDemoMode(useDemo);

      try {
        if (!useDemo && typeof navigator !== 'undefined' && navigator.onLine === false) {
          throw new Error('Sem conexão com a internet. Verifique o Wi-Fi e tente novamente.');
        }

        const uid = useDemo
          ? `local-${Math.random().toString(36).slice(2, 9)}`
          : await ensureAnonymousAuth();
        if (opId !== opIdRef.current) return;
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
          await withTimeout(
            setDoc(doc(db!, 'rooms', code), newRoom),
            15000,
            'Não foi possível criar a sala a tempo. Verifique sua conexão e tente novamente.'
          );
          if (opId !== opIdRef.current) return;
          setRoom(newRoom);
          subscribeToRoom(code);
        }
      } catch (err) {
        if (opId !== opIdRef.current) return;
        console.error(err);
        setError(
          formatFirebaseError(
            err,
            'Não foi possível criar a sala. Verifique sua conexão.'
          )
        );
      } finally {
        if (opId === opIdRef.current) {
          setLoading(false);
        }
      }
    },
    [subscribeToRoom]
  );

  // Criar sala Presencial (Telão / TV): a TV é o hostId e o 1º celular que entrar vira vipId
  const createTvRoom = useCallback(async () => {
    const opId = ++opIdRef.current;
    setError(null);
    if (!isFirebaseConfigured || !db) {
      setError(
        'Configure o Firebase no .env.local para usar o Modo Presencial (Telão + Celulares).'
      );
      return;
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setError('A TV parece estar sem internet. Verifique o Wi-Fi e tente novamente.');
      return;
    }

    setLoading(true);
    setIsDemoMode(false);
    try {
      const uid = await ensureAnonymousAuth();
      if (opId !== opIdRef.current) return;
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

      await withTimeout(
        setDoc(doc(db, 'rooms', code), newRoom),
        15000,
        'O servidor demorou demais para abrir a sala na TV. Verifique a conexão e tente novamente.'
      );
      if (opId !== opIdRef.current) return;

      setPlayerId(uid);
      setIsTvDisplay(true);
      setRoom(newRoom);
      subscribeToRoom(code);
    } catch (err) {
      if (opId !== opIdRef.current) return;
      console.error(err);
      setIsTvDisplay(false);
      setError(
        formatFirebaseError(
          err,
          'Não foi possível abrir o Telão. Verifique a conexão da TV e tente novamente.'
        )
      );
    } finally {
      if (opId === opIdRef.current) {
        setLoading(false);
      }
    }
  }, [subscribeToRoom]);

  // Conectar um Telão / TV a uma sala existente (ex: via rota /tv/CODIGO)
  const connectTvRoom = useCallback(
    async (roomCode: string) => {
      const opId = ++opIdRef.current;
      setError(null);
      if (!isFirebaseConfigured || !db) {
        setError('Firebase não configurado no .env.local.');
        return;
      }

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setError('A TV parece estar sem internet. Verifique o Wi-Fi e tente novamente.');
        return;
      }

      setLoading(true);
      setIsDemoMode(false);
      try {
        const code = roomCode.trim().toUpperCase();
        const uid = await ensureAnonymousAuth();
        if (opId !== opIdRef.current) return;
        const ref = doc(db, 'rooms', code);
        const snap = await withTimeout(
          getDoc(ref),
          15000,
          'Tempo esgotado ao buscar a sala. Verifique a conexão e tente novamente.'
        );
        if (opId !== opIdRef.current) return;
        if (!snap.exists()) {
          setError(`Sala "${code}" não encontrada.`);
          return;
        }
        setPlayerId(uid);
        setIsTvDisplay(true);
        setRoom(snap.data() as RoomState);
        subscribeToRoom(code);
      } catch (err) {
        if (opId !== opIdRef.current) return;
        console.error(err);
        setIsTvDisplay(false);
        setError(
          formatFirebaseError(err, 'Erro ao conectar o Telão à sala.')
        );
      } finally {
        if (opId === opIdRef.current) {
          setLoading(false);
        }
      }
    },
    [subscribeToRoom]
  );

  // Entrar em sala existente (Firebase Online)
  const joinRoom = useCallback(
    async (roomCode: string, playerName: string, password = '') => {
      const opId = ++opIdRef.current;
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
        if (opId !== opIdRef.current) return;
        setPlayerId(uid);

        const database = db;
        // Transação: dois celulares escaneando o QR ao mesmo tempo não se
        // sobrescrevem (antes, o 2º jogador era rejeitado pelas regras).
        await withTimeout(
          runTransaction(database, async (tx) => {
            const ref = doc(database, 'rooms', code);
            const snap = await tx.get(ref);
            if (!snap.exists()) {
              throw new JoinRoomError(`Sala "${code}" não encontrada.`);
            }

            const data = snap.data() as RoomState;
            const alreadyIn = data.players.some((p) => p.id === uid);
            if (alreadyIn) return;

            if (data.password && data.password.trim().length > 0) {
              setPasswordRequired(true);
              if (!password.trim()) {
                throw new JoinRoomError(
                  'Esta sala é protegida por senha. Digite a senha para entrar.'
                );
              }
              if (password.trim() !== data.password) {
                throw new JoinRoomError(
                  'Senha incorreta. Verifique com o Host da sala.'
                );
              }
            }

            if (data.players.length >= 8) {
              throw new JoinRoomError(
                'Esta sala já está cheia (máximo de 8 jogadores).'
              );
            }
            if (data.phase !== 'lobby') {
              throw new JoinRoomError('A partida já começou nesta sala.');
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

            tx.update(ref, {
              players: [...data.players, newPlayer],
              ...(becomesVip ? { vipId: uid } : {}),
              updatedAt: Date.now(),
            });
          }),
          15000,
          'Tempo esgotado ao entrar na sala. Verifique sua conexão e tente novamente.'
        );
        if (opId !== opIdRef.current) return;

        setPasswordRequired(false);
        setIsTvDisplay(false);
        subscribeToRoom(code);
      } catch (err) {
        if (opId !== opIdRef.current) return;
        console.error(err);
        if (err instanceof JoinRoomError) {
          setError(err.message);
        } else {
          setError(formatFirebaseError(err, 'Erro ao entrar na sala.'));
        }
      } finally {
        if (opId === opIdRef.current) {
          setLoading(false);
        }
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
      const database = db;
      try {
        // Lê a lista mais recente antes de remover: se outro jogador entrou
        // depois do último snapshot, a saída não é rejeitada pelas regras.
        await runTransaction(database, async (tx) => {
          const ref = doc(database, 'rooms', currentRoom.code);
          const snap = await tx.get(ref);
          if (!snap.exists()) return;

          const data = snap.data() as RoomState;
          const remaining = data.players.filter((p) => p.id !== uid);
          if (remaining.length === data.players.length) return;

          if (
            remaining.length === 0 &&
            data.hostId === uid &&
            data.mode !== 'local_tv'
          ) {
            tx.delete(ref);
            return;
          }

          tx.update(ref, { players: remaining, updatedAt: Date.now() });
        });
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
      await patchRoom({ config: { ...room.config, ...partial } });
    },
    [room, patchRoom]
  );

  const buildNextRound = useCallback((current: RoomState) => {
    const roundNumber = (current.currentRound?.number ?? 0) + 1;
    const reader = current.players[(roundNumber - 1) % current.players.length];
    const card = drawNextCard(current.config.decks, current.usedCardIds);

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

    return {
      phase: 'answering' as const,
      usedCardIds: [...current.usedCardIds, card.id],
      currentRound: newRound,
    };
  }, []);

  // Iniciar partida ou avançar para a próxima rodada
  const startNextRound = useCallback(async () => {
    if (!room) return;
    setError(null);

    try {
      await patchRoomAtomic((current) => {
        if (current.players.length === 0) return null;
        // Ignora cliques duplicados (TV + celular VIP) na mesma rodada
        if (current.phase === 'answering' && current.currentRound) return null;
        return buildNextRound(current);
      });
    } catch (err) {
      console.error(err);
      setError('Não foi possível iniciar a rodada. Tente novamente.');
    }
  }, [room, patchRoomAtomic, buildNextRound]);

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
      const trimmed = rawText.trim().slice(0, 200);
      if (!trimmed || !room || !playerId) return;

      setAnswerErrorState(null);
      setSubmittingAnswer(true);

      const answer: PlayerAnswer = {
        playerId,
        rawText: trimmed,
        submittedAt: Date.now(),
      };

      try {
        if (isDemoMode || !db) {
          setRoom((prev) => {
            if (!prev?.currentRound) return prev;
            return {
              ...prev,
              currentRound: {
                ...prev.currentRound,
                answers: { ...prev.currentRound.answers, [playerId]: answer },
              },
              updatedAt: Date.now(),
            };
          });
          return;
        }

        // Escrita atômica de um único campo: grava só a resposta deste jogador
        // e nunca sobrescreve as respostas que chegaram de outros celulares.
        await updateDoc(
          doc(db, 'rooms', room.code),
          new FieldPath('currentRound', 'answers', playerId),
          answer,
          'updatedAt',
          Date.now()
        );
      } catch (err) {
        console.error(err);
        setAnswerErrorState({
          message:
            'Não foi possível enviar sua resposta. Confira a conexão e tente de novo.',
          roundNumber: room.currentRound?.number ?? null,
          phase: room.phase,
        });
      } finally {
        setSubmittingAnswer(false);
      }
    },
    [room, playerId, isDemoMode]
  );

  // Revelar todas as lousas e agrupar respostas automaticamente
  const revealAnswers = useCallback(async () => {
    if (!room) return;

    try {
      await patchRoomAtomic((current) => {
        if (!current.currentRound) return null;
        const groups = buildInitialGroups(
          current.currentRound.answers,
          current.players
        );
        const { majorityGroupIds, penalizedPlayerIds } =
          calculateRoundPenalties(groups);

        return {
          phase: 'comparing',
          currentRound: {
            ...current.currentRound,
            groups,
            majorityGroupIds,
            penalizedPlayerIds,
          },
        };
      });
    } catch (err) {
      console.error(err);
      setError('Não foi possível revelar as respostas. Tente novamente.');
    }
  }, [room, patchRoomAtomic]);

  // Mesclar dois grupos equivalentes (ação do Host/Leitor)
  const handleMergeGroups = useCallback(
    async (sourceGroupId: string, targetGroupId: string) => {
      if (!room) return;

      try {
        await patchRoomAtomic((current) => {
          if (!current.currentRound) return null;
          const groups = mergeGroups(
            current.currentRound.groups,
            sourceGroupId,
            targetGroupId
          );
          const { majorityGroupIds, penalizedPlayerIds } =
            calculateRoundPenalties(groups);

          return {
            currentRound: {
              ...current.currentRound,
              groups,
              majorityGroupIds,
              penalizedPlayerIds,
            },
          };
        });
      } catch (err) {
        console.error(err);
        setError('Não foi possível agrupar as respostas. Tente novamente.');
      }
    },
    [room, patchRoomAtomic]
  );

  // Separar um jogador de um grupo
  const handleSplitPlayer = useCallback(
    async (groupId: string, targetPlayerId: string) => {
      if (!room) return;

      try {
        await patchRoomAtomic((current) => {
          if (!current.currentRound) return null;
          const groups = splitPlayerFromGroup(
            current.currentRound.groups,
            groupId,
            targetPlayerId,
            current.currentRound.answers
          );
          const { majorityGroupIds, penalizedPlayerIds } =
            calculateRoundPenalties(groups);

          return {
            currentRound: {
              ...current.currentRound,
              groups,
              majorityGroupIds,
              penalizedPlayerIds,
            },
          };
        });
      } catch (err) {
        console.error(err);
        setError('Não foi possível separar o jogador. Tente novamente.');
      }
    },
    [room, patchRoomAtomic]
  );

  // Confirmar pontuação da rodada e distribuir os peixes
  const confirmRoundScoring = useCallback(async () => {
    if (!room) return;

    try {
      await patchRoomAtomic((current) => {
        const round = current.currentRound;
        if (!round) return null;

        const { penalizedPlayerIds, majorityGroupIds, groups, number, card } =
          round;

        const updatedPlayers = current.players.map((p) =>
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
          current.config.winCondition === 'rounds' &&
          number >= current.config.maxRounds;
        const reachedFishLimit =
          current.config.winCondition === 'fish_limit' &&
          updatedPlayers.some((p) => p.fish >= current.config.fishLimit);

        return {
          phase:
            reachedRoundLimit || reachedFishLimit ? 'finished' : 'round_result',
          players: updatedPlayers,
          history: [...current.history, historyEntry],
        };
      });
    } catch (err) {
      console.error(err);
      setError('Não foi possível confirmar a pontuação. Tente novamente.');
    }
  }, [room, patchRoomAtomic]);

  // Reiniciar partida mantendo os jogadores na sala
  const restartGame = useCallback(async () => {
    if (!room) return;

    try {
      await patchRoomAtomic((current) => ({
        phase: 'lobby',
        players: current.players.map((p) => ({ ...p, fish: 0 })),
        usedCardIds: [],
        currentRound: null,
        history: [],
      }));
    } catch (err) {
      console.error(err);
      setError('Não foi possível reiniciar a partida. Tente novamente.');
    }
  }, [room, patchRoomAtomic]);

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
  };
}
