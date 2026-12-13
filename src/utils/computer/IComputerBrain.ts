import type { Move, Participant, StandardMove } from "../dataObjectUtils";

export interface ComputerContext {
  readonly scores: Readonly<Record<Participant, number>>;
  readonly taras: Readonly<Record<Participant, number>>;
  readonly mostCommonMove: Readonly<Record<Participant, StandardMove | null>>;
}

export interface IComputerBrain {
  calculateNextMove(context: ComputerContext): Move;
}
