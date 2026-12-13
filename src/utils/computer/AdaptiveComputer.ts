import { MOVES, STANDARD_MOVE_NAMES } from "../dataUtils";
import type { Move, StandardMove } from "../dataObjectUtils";
import { ComputerContext, IComputerBrain } from "./IComputerBrain";
import { doesMoveBeat, getAvailableMoves } from "../gameRules";

function getTaraWeight(context: ComputerContext, moves: Move[]): number {
  if (!moves.includes(MOVES.TARA)) return 0;

  const { player, computer } = context.scores;
  const scoreDiff = player - computer;

  if (scoreDiff > 0) return Math.min(3 + scoreDiff, 10);
  if (scoreDiff < 0) return 1;
  return 2;
}

function getStandardMoveWeights(
  context: ComputerContext,
): Record<StandardMove, number> {
  const weights: Record<StandardMove, number> = {
    [MOVES.ROCK]: 1,
    [MOVES.PAPER]: 1,
    [MOVES.SCISSORS]: 1,
  };

  const playerMostCommon = context.mostCommonMove.player;
  const computerMostCommon = context.mostCommonMove.computer;

  if (playerMostCommon) {
    const counter = STANDARD_MOVE_NAMES.find((move) =>
      doesMoveBeat(move, playerMostCommon),
    );

    if (counter) {
      return {
        [MOVES.ROCK]: counter === MOVES.ROCK ? 5 : 2,
        [MOVES.PAPER]: counter === MOVES.PAPER ? 5 : 2,
        [MOVES.SCISSORS]: counter === MOVES.SCISSORS ? 5 : 2,
      };
    }
  }

  if (computerMostCommon) {
    weights[computerMostCommon] += 2;
  }

  return weights;
}

export function getComputerMoveWeights(
  context: ComputerContext,
  moves: Move[],
): Record<Move, number> {
  return {
    ...getStandardMoveWeights(context),
    [MOVES.TARA]: getTaraWeight(context, moves),
  };
}

export class AdaptiveComputer implements IComputerBrain {
  calculateNextMove(context: ComputerContext): Move {
    const hasTara = context.taras.computer > 0;
    const availableMoves = getAvailableMoves(hasTara);
    const weights = getComputerMoveWeights(context, availableMoves);

    return this.chooseWeightedRandomMove(availableMoves, weights);
  }

  private chooseWeightedRandomMove(
    moves: Move[],
    weights: Record<Move, number>,
  ): Move {
    const weightedPool = moves.flatMap((move) =>
      Array.from({ length: weights[move] }, () => move),
    );
    const randomIndex = Math.floor(Math.random() * weightedPool.length);
    return weightedPool[randomIndex];
  }
}
