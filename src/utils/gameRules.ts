import {
  GameOutcome,
  GlowState,
  Move,
  MoveCount,
  Participant,
  StandardMove,
} from "./dataObjectUtils";
import {
  ALL_MOVE_NAMES,
  DAMAGE_PER_LOSS,
  DAMAGE_PER_TARA_LOSS,
  DAMAGE_PER_TARA_TIE,
  DAMAGE_PER_TIE,
  GAME_OUTCOME,
  MOVE_DATA_MAP,
  PARTICIPANTS,
  STANDARD_MOVE_NAMES,
} from "./dataUtils";

export const MOVE_COUNT_DECAY_FACTOR = 0.92;
export const MINIMUM_COMMON_MOVE_COUNT = 2.7;
export const COMMON_MOVE_MARGIN = 0.5;

export function getAvailableMoves(hasTara: boolean): Move[] {
  if (hasTara) {
    return ALL_MOVE_NAMES;
  } else {
    return STANDARD_MOVE_NAMES;
  }
}

export function doesMoveBeat(a: Move, b: Move): boolean {
  return MOVE_DATA_MAP.get(a)?.beats.includes(b) ?? false;
}

export function determineWinner(
  playerMove: Move,
  computerMove: Move,
): Participant | "tie" {
  if (playerMove === computerMove) return "tie";

  return doesMoveBeat(playerMove, computerMove)
    ? PARTICIPANTS.PLAYER
    : PARTICIPANTS.COMPUTER;
}

export function getDamageAmount(isTie: boolean, taraInPlay: boolean): number {
  if (isTie) {
    return taraInPlay ? DAMAGE_PER_TARA_TIE : DAMAGE_PER_TIE;
  }
  return taraInPlay ? DAMAGE_PER_TARA_LOSS : DAMAGE_PER_LOSS;
}

export function isStandardMove(value: unknown): value is StandardMove {
  return (
    typeof value === "string" &&
    STANDARD_MOVE_NAMES.includes(value as StandardMove)
  );
}

export function determineMostCommonMove(
  moveCounts: MoveCount,
): StandardMove | null {
  const counts = Object.entries(moveCounts)
    .map(([move, count]) => ({ move: move as StandardMove, count }))
    .sort((a, b) => b.count - a.count);

  const highest = counts[0];
  const nextHighest = counts[1];
  if (
    !highest ||
    highest.count + Number.EPSILON < MINIMUM_COMMON_MOVE_COUNT ||
    highest.count - nextHighest.count + Number.EPSILON < COMMON_MOVE_MARGIN
  ) {
    return null;
  }

  return highest.move;
}

export function determineGameOutcome(
  playerScore: number,
  computerScore: number,
): GameOutcome {
  if (playerScore > computerScore) return GAME_OUTCOME.PLAYER_WIN;
  if (computerScore > playerScore) return GAME_OUTCOME.PLAYER_LOSE;
  return GAME_OUTCOME.DRAW;
}

export function getWinnerByHealth(
  playerHealth: number,
  computerHealth: number,
): Participant | "draw" {
  if (playerHealth > computerHealth) return PARTICIPANTS.PLAYER;
  if (computerHealth > playerHealth) return PARTICIPANTS.COMPUTER;
  return "draw";
}

export function getCheckmateWinner(
  playerScore: number,
  computerScore: number,
  matchesRemaining: number,
): Participant | null {
  if (playerScore - computerScore > matchesRemaining) {
    return PARTICIPANTS.PLAYER;
  }
  if (computerScore - playerScore > matchesRemaining) {
    return PARTICIPANTS.COMPUTER;
  }
  return null;
}

export function getGlowState(
  playerScore: number,
  computerScore: number,
  matchesRemaining: number,
): GlowState {
  const lead = Math.abs(playerScore - computerScore);
  const ratio = lead / matchesRemaining;
  const intensity = Math.min(1, Math.max(0, (ratio - 0.5) / 0.5));

  if (intensity === 0) {
    return { player: "none", computer: "none", intensity };
  }

  return {
    player: playerScore > computerScore ? "leader" : "danger",
    computer: computerScore > playerScore ? "leader" : "danger",
    intensity,
  };
}
