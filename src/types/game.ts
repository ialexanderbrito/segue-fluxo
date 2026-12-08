export type DeckId = 'classico' | 'isso_ou_aquilo' | 'mais18';

export type RoomMode = 'online' | 'local_tv';

export type GamePhase =
  | 'lobby'
  | 'answering'
  | 'comparing'
  | 'round_result'
  | 'finished';

export type WinCondition = 'rounds' | 'fish_limit';

export interface CardItem {
  id: string;
  deck: DeckId;
  prompt: string;
  options?: [string, string]; // Para cartas "Isso ou Aquilo?"
  botAnswers?: string[]; // Respostas comuns para o Modo Demo com bots
}

export interface Player {
  id: string;
  name: string;
  fish: number; // Quantidade de peixes acumulados (MENOS peixes vence!)
  isHost: boolean;
  isBot?: boolean;
  avatarColor: string;
  joinedAt: number;
}

export interface RoomConfig {
  decks: DeckId[];
  winCondition: WinCondition;
  maxRounds: number; // 8 | 10 | 15
  fishLimit: number; // ex: 5 peixes
  timerSeconds: number; // 0 = sem timer, 30, 45, 60
}

export interface PlayerAnswer {
  playerId: string;
  rawText: string;
  submittedAt: number;
}

export interface AnswerGroup {
  id: string;
  label: string;
  playerIds: string[];
}

export interface RoundHistoryEntry {
  roundNumber: number;
  cardPrompt: string;
  deck: DeckId;
  majorityLabels: string[];
  penalizedPlayerIds: string[];
}

export interface RoundState {
  number: number;
  readerId: string;
  card: CardItem;
  startedAt: number;
  answers: Record<string, PlayerAnswer>;
  groups: AnswerGroup[];
  penalizedPlayerIds: string[];
  majorityGroupIds: string[];
}

export interface RoomState {
  code: string;
  mode?: RoomMode;
  password?: string;
  phase: GamePhase;
  hostId: string;
  vipId?: string;
  config: RoomConfig;
  players: Player[];
  usedCardIds: string[];
  currentRound: RoundState | null;
  history: RoundHistoryEntry[];
  createdAt: number;
  updatedAt: number;
}
