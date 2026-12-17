import {
  GameEndReason,
  GameOutcome,
  GlowState,
  Match,
  Move,
  Participant,
  RoundResult,
  StandardMove,
} from "../utils/dataObjectUtils";
import type { MatchLimit } from "../utils/dataUtils";

export interface IModel {
  // Match settings
  getMatchLimit(): MatchLimit;
  setMatchLimit(matchLimit: MatchLimit): void;
  isMatchLimitLocked(): boolean;

  // Score
  getPlayerScore(): number;
  getComputerScore(): number;

  // Moves
  getPlayerMove(): Move | null;
  registerPlayerMove(move: Move): void;
  registerComputerMove(move: Move): void;
  getCalculatedComputerMove(): Move;
  evaluateRound(): RoundResult;
  resetMoves(): void;

  // Tara
  getPlayerTaraCount(): number;
  getComputerTaraCount(): number;
  taraIsEnabled(): boolean;

  // Most common moves
  getPlayerMostCommonMove(): StandardMove | null;
  getComputerMostCommonMove(): StandardMove | null;

  // Match & round
  determineGameOutcome(): GameOutcome;
  getGlowState(): GlowState;
  getGameEndReason(): GameEndReason | null;
  isDoubleKO(): boolean;
  isMatchActive(): boolean;
  isMatchOver(): boolean;
  incrementWinnerScore(winner: Participant): void;
  incrementMatchNumber(): void;
  increaseRoundNumber(): void;
  forceMatchWinner(): Participant | "draw";
  getRoundNumber(): number;
  getMatchNumber(): number;
  getMatchWinner(): Participant | "draw";
  setMatch(match: Match | null): void;
  setDefaultMatchData(): void;

  // Health
  getHealth(participant: Participant): number;

  // Reset all persisted game data
  hasDataToReset(): boolean;
  resetGame(): void;
}
