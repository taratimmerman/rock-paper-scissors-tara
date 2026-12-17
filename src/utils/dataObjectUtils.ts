import { GAME_OUTCOME, PARTICIPANTS } from "./dataUtils";
import type { Move, StandardMove } from "./dataUtils";

export type { Move, StandardMove } from "./dataUtils";

export type ThemePreference = "system" | "light" | "dark";

export type Participant = (typeof PARTICIPANTS)[keyof typeof PARTICIPANTS];

export type GameEndReason =
  { reason: "matchLimit" } | { reason: "checkmate"; winner: Participant };

export type Health = number;

export interface GlowState {
  player: "leader" | "danger" | "none";
  computer: "leader" | "danger" | "none";
  intensity: number;
}

export type MoveData = {
  name: Move;
  beats: readonly Move[];
};

export type MoveCount = Record<StandardMove, number>;

/**
 * Represents the pure data outcome of a single game round.
 * * @remarks
 * Returning this object from the Model keeps formatting and presentation
 * logic strictly out of the business layer.
 */
export interface RoundResult {
  /**
   * The participant who won the round, or `"tie"` if it was a draw.
   */
  winner: Participant | "tie";

  /**
   * The amount of health deducted from the losing participant(s).
   * In the event of a tie, this damage is applied to both participants.
   */
  damageCalculated: number;

  /** True if both players dropped to 0 health simultaneously this round */
  isDoubleKO: boolean;
}

export type VoidHandler = () => void;

export interface Match {
  matchRoundNumber: number;
  playerHealth: number;
  computerHealth: number;
}

export interface MoveCard {
  id: Move;
  text: string;
  icon: string;
}

export type GameOutcome = (typeof GAME_OUTCOME)[keyof typeof GAME_OUTCOME];
