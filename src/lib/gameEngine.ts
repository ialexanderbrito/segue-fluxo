import type { AnswerGroup, CardItem, DeckId, Player, PlayerAnswer } from '../types/game';
import { getCardsForDecks } from '../data/decks';

const STOP_PREFIXES = [
  'pizza de ',
  'sabor ',
  'de ',
  'um ',
  'uma ',
  'o ',
  'a ',
  'os ',
  'as ',
];

/**
 * Normaliza uma resposta para agrupamento automático inteligente:
 * remove acentos, pontuação, espaços extras e artigos comuns no início.
 */
export function normalizeAnswer(raw: string): string {
  let clean = raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ');

  for (const prefix of STOP_PREFIXES) {
    if (clean.startsWith(prefix) && clean.length > prefix.length + 2) {
      clean = clean.slice(prefix.length).trim();
    }
  }

  return clean || '(em branco)';
}

/**
 * Cria grupos iniciais de respostas automaticamente por chave normalizada.
 */
export function buildInitialGroups(
  answers: Record<string, PlayerAnswer>,
  players: Player[]
): AnswerGroup[] {
  const map = new Map<string, { label: string; playerIds: string[] }>();

  for (const player of players) {
    const ans = answers[player.id];
    const raw = ans?.rawText?.trim() || '(sem resposta)';
    const key = normalizeAnswer(raw);

    const existing = map.get(key);
    if (existing) {
      existing.playerIds.push(player.id);
    } else {
      map.set(key, {
        label: raw,
        playerIds: [player.id],
      });
    }
  }

  return Array.from(map.entries())
    .map(([key, value], idx) => ({
      id: `grp-${idx}-${key.slice(0, 12).replace(/\s/g, '_')}`,
      label: value.label,
      playerIds: value.playerIds,
    }))
    .sort((a, b) => b.playerIds.length - a.playerIds.length);
}

/**
 * Mescla dois grupos (ex: "Calabresa" + "Pizza de calabresa") mantendo o rótulo do destino.
 */
export function mergeGroups(
  groups: AnswerGroup[],
  sourceGroupId: string,
  targetGroupId: string
): AnswerGroup[] {
  if (sourceGroupId === targetGroupId) return groups;
  const source = groups.find((g) => g.id === sourceGroupId);
  const target = groups.find((g) => g.id === targetGroupId);
  if (!source || !target) return groups;

  const mergedIds = Array.from(new Set([...target.playerIds, ...source.playerIds]));

  return groups
    .filter((g) => g.id !== sourceGroupId)
    .map((g) =>
      g.id === targetGroupId
        ? { ...g, playerIds: mergedIds }
        : g
    )
    .sort((a, b) => b.playerIds.length - a.playerIds.length);
}

/**
 * Separa um jogador de volta para um grupo próprio usando sua resposta original.
 */
export function splitPlayerFromGroup(
  groups: AnswerGroup[],
  groupId: string,
  playerId: string,
  answers: Record<string, PlayerAnswer>
): AnswerGroup[] {
  const target = groups.find((g) => g.id === groupId);
  if (!target || target.playerIds.length <= 1) return groups;

  const updated = groups.map((g) =>
    g.id === groupId
      ? { ...g, playerIds: g.playerIds.filter((id) => id !== playerId) }
      : g
  );

  const rawLabel = answers[playerId]?.rawText?.trim() || '(sem resposta)';
  updated.push({
    id: `grp-split-${playerId}-${Date.now()}`,
    label: rawLabel,
    playerIds: [playerId],
  });

  return updated.sort((a, b) => b.playerIds.length - a.playerIds.length);
}

/**
 * Regra oficial de pontuação do Segue o Fluxo:
 * - Quem respondeu igual à maioria (maior grupo com >= 2 pessoas) segue o fluxo e NÃO leva peixe.
 * - Em caso de empate na maioria (>= 2 pessoas), todos dos grupos empatados na liderança se salvam.
 * - Quem ficou fora da maioria (ou se todas as respostas forem únicas) falha em seguir o fluxo e leva +1 peixe!
 */
export function calculateRoundPenalties(groups: AnswerGroup[]): {
  majorityGroupIds: string[];
  penalizedPlayerIds: string[];
} {
  if (groups.length === 0) {
    return { majorityGroupIds: [], penalizedPlayerIds: [] };
  }

  const maxSize = Math.max(...groups.map((g) => g.playerIds.length));

  // Se ninguém combinou com ninguém (todos únicos), ninguém seguiu o fluxo
  if (maxSize < 2) {
    return {
      majorityGroupIds: [],
      penalizedPlayerIds: groups.flatMap((g) => g.playerIds),
    };
  }

  const majorityGroupIds = groups
    .filter((g) => g.playerIds.length === maxSize)
    .map((g) => g.id);

  const penalizedPlayerIds = groups
    .filter((g) => g.playerIds.length < maxSize)
    .flatMap((g) => g.playerIds);

  return { majorityGroupIds, penalizedPlayerIds };
}

/**
 * Sorteia uma carta ainda não usada dos baralhos selecionados.
 */
export function drawNextCard(decks: DeckId[], usedCardIds: string[]): CardItem {
  const pool = getCardsForDecks(decks);
  const remaining = pool.filter((c) => !usedCardIds.includes(c.id));
  const source = remaining.length > 0 ? remaining : pool;
  const idx = Math.floor(Math.random() * source.length);
  return source[idx];
}

/**
 * Gera um código curto de sala (ex: "4829" ou "FLX7").
 */
export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export const AVATAR_COLORS = [
  '#FF3B1D', // Koi Red
  '#FF8A00', // Coral Orange
  '#0066CC', // Ocean Mid
  '#16A085', // Reef Teal
  '#8E44AD', // Deep Purple
  '#E84393', // Starfish Pink
  '#2ECC71', // Seaweed Green
  '#F1C40F', // Sunfish Gold
];
