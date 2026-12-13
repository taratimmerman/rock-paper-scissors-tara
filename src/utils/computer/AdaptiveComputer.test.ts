import { AdaptiveComputer, getComputerMoveWeights } from "./AdaptiveComputer";
import { MOVES } from "../dataUtils";
import { ComputerContext } from "./IComputerBrain";
import type { Move } from "../dataObjectUtils";
import { getAvailableMoves } from "../gameRules";

describe("AdaptiveComputer", () => {
  let computer: AdaptiveComputer;

  beforeEach(() => {
    computer = new AdaptiveComputer();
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

  test.each([
    [MOVES.ROCK, { rock: 2, paper: 5, scissors: 2, tara: 0 }],
    [MOVES.PAPER, { rock: 2, paper: 2, scissors: 5, tara: 0 }],
    [MOVES.SCISSORS, { rock: 5, paper: 2, scissors: 2, tara: 0 }],
  ] as const)(
    "weights a counter to the player's common %s move",
    (move, expected) => {
      expect(
        getComputerMoveWeights(
          createContext({ mostCommonMove: { player: move, computer: null } }),
          getAvailableMoves(false),
        ),
      ).toEqual(expected);
    },
  );

  test("assigns equal standard weights and zero Tara weight with no history", () => {
    expect(
      getComputerMoveWeights(createContext(), getAvailableMoves(false)),
    ).toEqual({
      rock: 1,
      paper: 1,
      scissors: 1,
      tara: 0,
    });
  });

  test("increases the computer's common move weight when the player has no history", () => {
    expect(
      getComputerMoveWeights(
        createContext({
          mostCommonMove: { player: null, computer: MOVES.SCISSORS },
        }),
        getAvailableMoves(false),
      ),
    ).toEqual({ rock: 1, paper: 1, scissors: 3, tara: 0 });
  });

  test.each([
    [{ player: 5, computer: 3 }, 5],
    [{ player: 3, computer: 5 }, 1],
    [{ player: 5, computer: 5 }, 2],
    [{ player: 12, computer: 3 }, 10],
  ] as const)(
    "weights Tara as %s when it is available",
    (scores, expectedTaraWeight) => {
      expect(
        getComputerMoveWeights(
          createContext({
            scores,
            taras: { player: 0, computer: 1 },
          }),
          getAvailableMoves(true),
        ),
      ).toEqual({
        rock: 1,
        paper: 1,
        scissors: 1,
        tara: expectedTaraWeight,
      });
    },
  );

  test("uses equal random weights when there is no history", () => {
    const moves = simulateComputerChoices(createContext(), [0, 0.34, 0.67]);

    expect(moves).toEqual([MOVES.ROCK, MOVES.PAPER, MOVES.SCISSORS]);
  });

  test("counters the player's most common move", () => {
    jest.spyOn(Math, "random").mockReturnValue(0.5);

    expect(
      computer.calculateNextMove(
        createContext({
          mostCommonMove: { player: MOVES.ROCK, computer: null },
        }),
      ),
    ).toBe(MOVES.PAPER);

    expect(
      computer.calculateNextMove(
        createContext({
          mostCommonMove: { player: MOVES.PAPER, computer: null },
        }),
      ),
    ).toBe(MOVES.SCISSORS);
  });

  test("adapts when history changes", () => {
    const noPlayerHistory = createContext({
      mostCommonMove: { player: null, computer: MOVES.ROCK },
    });
    const changedHistory = createContext({
      mostCommonMove: { player: MOVES.ROCK, computer: MOVES.SCISSORS },
    });

    expect(simulateComputerChoices(noPlayerHistory, [0])).toEqual([MOVES.ROCK]);
    expect(simulateComputerChoices(changedHistory, [0.5])).toEqual([
      MOVES.PAPER,
    ]);
  });

  test("chooses only from standard moves when Tara is unavailable", () => {
    jest.spyOn(Math, "random").mockReturnValue(0.99);

    const move = computer.calculateNextMove(createContext());

    expect(Math.random).toHaveBeenCalledTimes(1);
    expect(move).toBe(MOVES.SCISSORS);
  });

  test("weights Tara and chooses it when random hits its pool", () => {
    jest.spyOn(Math, "random").mockReturnValue(0.99);

    const move = computer.calculateNextMove(
      createContext({
        scores: { player: 5, computer: 0 },
        taras: { player: 0, computer: 1 },
      }),
    );

    expect(move).toBe(MOVES.TARA);
  });
});
