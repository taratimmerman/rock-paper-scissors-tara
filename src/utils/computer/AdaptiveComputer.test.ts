import { AdaptiveComputer } from "./AdaptiveComputer";
import { MOVES } from "../dataUtils";
import { ComputerContext } from "./IComputerBrain";
import { Move } from "../dataObjectUtils";

describe("AdaptiveComputer", () => {
  let computer: AdaptiveComputer;

  beforeEach(() => {
    computer = new AdaptiveComputer();
    sessionStorage.clear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  function createContext(
    overrides: Partial<ComputerContext> = {},
  ): ComputerContext {
    return {
      scores: { player: 0, computer: 0 },
      taras: { player: 0, computer: 0 },
      mostCommonMove: { player: null, computer: null },
      ...overrides,
    };
  }

  function simulateComputerChoices(
    context: ComputerContext,
    randomValues: number[],
  ): Move[] {
    const random = jest.spyOn(Math, "random");
    const moves: Move[] = [];

    randomValues.forEach((value) => {
      random.mockReturnValueOnce(value);
      moves.push(computer.calculateNextMove(context));
    });

    return moves;
  }

  test("uses equal random weights when there is no history", () => {
    const moves = simulateComputerChoices(createContext(), [0, 0.34, 0.67]);

    expect(moves).toEqual([
      MOVES.ROCK,
      MOVES.PAPER,
      MOVES.SCISSORS,
    ]);
  });

  test("counters the player's most common move", () => {
    jest.spyOn(Math, "random").mockReturnValue(0.5);

    expect(computer.calculateNextMove(createContext({
      mostCommonMove: { player: MOVES.ROCK, computer: null },
    }))).toBe(MOVES.PAPER);

    expect(computer.calculateNextMove(createContext({
      mostCommonMove: { player: MOVES.PAPER, computer: null },
    }))).toBe(MOVES.SCISSORS);
  });

  test("adapts when history changes", () => {
    const noPlayerHistory = createContext({
      mostCommonMove: { player: null, computer: MOVES.ROCK },
    });
    const changedHistory = createContext({
      mostCommonMove: { player: MOVES.ROCK, computer: MOVES.SCISSORS },
    });

    expect(simulateComputerChoices(noPlayerHistory, [0])).toEqual([MOVES.ROCK]);
    expect(simulateComputerChoices(changedHistory, [0.5])).toEqual([MOVES.PAPER]);
  });

  test("does not choose Tara when the computer has no Tara", () => {
    jest.spyOn(Math, "random").mockReturnValue(0.99);

    const move = computer.calculateNextMove(createContext());

    expect(move).not.toBe(MOVES.TARA);
  });

  test("weights Tara and chooses it when random hits its pool", () => {
    jest.spyOn(Math, "random").mockReturnValue(0.99);

    const move = computer.calculateNextMove(createContext({
      scores: { player: 5, computer: 0 },
      taras: { player: 0, computer: 1 },
    }));

    expect(move).toBe(MOVES.TARA);
  });
});
