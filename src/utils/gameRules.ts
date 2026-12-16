import {
  GameOutcome,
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
  let mostCommonMove: StandardMove | null = null;
  let highestCount = 0;
  let hasMoveFrequencyTie = false;

  for (const [move, count] of Object.entries(moveCounts)) {
    if (count > highestCount) {
      highestCount = count;
      mostCommonMove = move as StandardMove;
      hasMoveFrequencyTie = false;
    } else if (count === highestCount && count !== 0) {
      hasMoveFrequencyTie = true;
    }
  }

  return hasMoveFrequencyTie ? null : mostCommonMove;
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
