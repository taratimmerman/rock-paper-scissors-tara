import { MOVES } from "../dataUtils";
import { Move, StandardMove } from "../dataObjectUtils";
import { ComputerContext, IComputerBrain } from "./IComputerBrain";
import { getAvailableMoves } from "../gameRules";

export class AdaptiveComputer implements IComputerBrain {
  calculateNextMove(context: ComputerContext): Move {
    // E2E Test Boundary
    if (process.env.NODE_ENV !== "production") {
      const forcedMove = this.checkForTestSetMove();
      if (forcedMove) return forcedMove;
    }

    const hasTara = context.taras.computer > 0;
    const availableMoves = getAvailableMoves(hasTara);
    const weights = this.getComputerMoveWeights(context, availableMoves);

    return this.chooseWeightedRandomMove(availableMoves, weights);
  }

  /**
   * Checks for a forced deterministic move set by an E2E test.
   * If found, removes it from sessionStorage and returns the move.
   */
  private checkForTestSetMove(): Move | null {
    const key = "__E2E_NEXT_COMPUTER_MOVE__";
    const e2eForcedMove = sessionStorage.getItem(key);
    if (e2eForcedMove) {
      sessionStorage.removeItem(key);
      return e2eForcedMove as Move;
    }
    return null;
  }

  private getBaseWeights(): Record<Move, number> {
    return {
      [MOVES.ROCK]: 1,
      [MOVES.PAPER]: 1,
      [MOVES.SCISSORS]: 1,
      [MOVES.TARA]: 0,
    };
  }

  private getTaraWeight(context: ComputerContext, moves: Move[]): number | null {
    if (!moves.includes(MOVES.TARA)) return null;

    const { player, computer } = context.scores;
    const scoreDiff = player - computer;

    if (scoreDiff > 0) return Math.min(3 + scoreDiff, 10);
    if (scoreDiff < 0) return 1;
    return 2;
  }

  private getStandardMoveWeights(
    context: ComputerContext,
  ): Record<StandardMove, number> {
    const weights: Record<StandardMove, number> = {
      [MOVES.ROCK]: 1,
      [MOVES.PAPER]: 1,
      [MOVES.SCISSORS]: 1,
    };

    const playerMostCommon = context.mostCommonMove.player;
    const computerMostCommon = context.mostCommonMove.computer;

    // SCENARIO A: Counter the player
    if (playerMostCommon) {
      const counterMap: Record<StandardMove, StandardMove> = {
        [MOVES.ROCK]: MOVES.PAPER,
        [MOVES.PAPER]: MOVES.SCISSORS,
        [MOVES.SCISSORS]: MOVES.ROCK,
      };

      const counter = counterMap[playerMostCommon];
      return {
        [MOVES.ROCK]: counter === MOVES.ROCK ? 5 : 2,
        [MOVES.PAPER]: counter === MOVES.PAPER ? 5 : 2,
        [MOVES.SCISSORS]: counter === MOVES.SCISSORS ? 5 : 2,
      };
    }

    // SCENARIO B: Fall back to computer habit
    if (computerMostCommon) {
      weights[computerMostCommon] += 2;
    }

    return weights;
  }

  private getComputerMoveWeights(
    context: ComputerContext,
    moves: Move[],
  ): Record<Move, number> {
    const baseWeights = this.getBaseWeights();
    const taraWeight = this.getTaraWeight(context, moves);
    const standardWeights = this.getStandardMoveWeights(context);

    return {
      ...baseWeights,
      ...standardWeights,
      ...(taraWeight !== null ? { [MOVES.TARA]: taraWeight } : {}),
    };
  }

  private chooseWeightedRandomMove(
    moves: Move[],
    weights: Record<Move, number>,
  ): Move {
    const weightedPool = moves.flatMap((move) =>
      Array(weights[move]).fill(move),
    );
    const randomIndex = Math.floor(Math.random() * weightedPool.length);
    return weightedPool[randomIndex];
  }
}
