import type { Move } from "../dataObjectUtils";
import { ComputerContext, IComputerBrain } from "./IComputerBrain";

const E2E_NEXT_COMPUTER_MOVE_KEY = "__E2E_NEXT_COMPUTER_MOVE__";

export class E2EComputerBrain implements IComputerBrain {
  constructor(private readonly brain: IComputerBrain) {}

  calculateNextMove(context: ComputerContext): Move {
    const forcedMove = sessionStorage.getItem(E2E_NEXT_COMPUTER_MOVE_KEY);
    if (forcedMove) {
      sessionStorage.removeItem(E2E_NEXT_COMPUTER_MOVE_KEY);
      return forcedMove as Move;
    }

    return this.brain.calculateNextMove(context);
  }
}
