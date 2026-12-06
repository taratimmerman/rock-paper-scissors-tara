import { MOVES } from "../dataUtils";
import { ComputerContext, IComputerBrain } from "./IComputerBrain";
import { E2EComputerBrain } from "./E2EComputerBrain";

const E2E_NEXT_COMPUTER_MOVE_KEY = "__E2E_NEXT_COMPUTER_MOVE__";

describe("E2EComputerBrain", () => {
  const context: ComputerContext = {
    scores: { player: 0, computer: 0 },
    taras: { player: 0, computer: 0 },
    mostCommonMove: { player: null, computer: null },
  };
  let brain: jest.Mocked<IComputerBrain>;

  beforeEach(() => {
    brain = {
      calculateNextMove: jest.fn().mockReturnValue(MOVES.ROCK),
    };
    sessionStorage.removeItem(E2E_NEXT_COMPUTER_MOVE_KEY);
  });

  test("returns and removes a forced move without calling the wrapped brain", () => {
    sessionStorage.setItem(E2E_NEXT_COMPUTER_MOVE_KEY, MOVES.PAPER);

    const wrappedBrain = new E2EComputerBrain(brain);

    expect(wrappedBrain.calculateNextMove(context)).toBe(MOVES.PAPER);
    expect(sessionStorage.getItem(E2E_NEXT_COMPUTER_MOVE_KEY)).toBeNull();
    expect(brain.calculateNextMove).not.toHaveBeenCalled();
  });

  test("delegates to the wrapped brain when there is no forced move", () => {
    const wrappedBrain = new E2EComputerBrain(brain);

    expect(wrappedBrain.calculateNextMove(context)).toBe(MOVES.ROCK);
    expect(brain.calculateNextMove).toHaveBeenCalledWith(context);
  });
});
