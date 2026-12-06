import { AdaptiveComputer } from "./AdaptiveComputer";
import { MOVES } from "../dataUtils";
import { ComputerContext } from "./IComputerBrain";

describe("AdaptiveComputer", () => {
  let computer: AdaptiveComputer;
  let context: ComputerContext;

  beforeEach(() => {
    computer = new AdaptiveComputer();

    // Initialize a fresh state for every test
    context = {
      scores: { player: 0, computer: 0 },
      taras: { player: 0, computer: 0 },
      mostCommonMove: { player: null, computer: null },
    };
  });

  describe("Standard Moves (Scenario A: Countering Player)", () => {
    test("should favor Paper if player most common move is Rock", () => {
      context = {
        ...context,
        mostCommonMove: { ...context.mostCommonMove, player: MOVES.ROCK },
      };

      // Weights will be Rock: 2, Paper: 5, Scissors: 2 (Total: 9)
      // We mock random to pick the "middle" range where Paper lives
      jest.spyOn(Math, "random").mockReturnValue(0.5);

      const move = computer.calculateNextMove(context);
      expect(move).toBe(MOVES.PAPER);
      jest.restoreAllMocks();
    });

    test("should favor Scissors if player most common move is Paper", () => {
      context = {
        ...context,
        mostCommonMove: { ...context.mostCommonMove, player: MOVES.PAPER },
      };
      jest.spyOn(Math, "random").mockReturnValue(0.9); // High end of pool

      const move = computer.calculateNextMove(context);
      expect(move).toBe(MOVES.SCISSORS);
      jest.restoreAllMocks();
    });
  });

  describe("Standard Moves (Scenario B: Computer Habits)", () => {
    test("should favor its own favorite move if player has no pattern", () => {
      context = {
        ...context,
        mostCommonMove: { player: null, computer: MOVES.SCISSORS },
      };

      // Weights: Rock: 1, Paper: 1, Scissors: 3 (Total: 5)
      // 0.8 * 5 = index 4, which is the last Scissors
      jest.spyOn(Math, "random").mockReturnValue(0.8);

      const move = computer.calculateNextMove(context);
      expect(move).toBe(MOVES.SCISSORS);
      jest.restoreAllMocks();
    });
  });

  describe("Tara Logic", () => {
    test("should never play Tara if tara count is 0", () => {
      context = {
        ...context,
        taras: { player: 0, computer: 0 },
      };
      // Force random to try and pick the "last" index
      jest.spyOn(Math, "random").mockReturnValue(0.99);

      const move = computer.calculateNextMove(context);
      expect(move).not.toBe(MOVES.TARA);
      jest.restoreAllMocks();
    });

    test("should play Tara if tara count > 0 and random hits the weight", () => {
      context = {
        ...context,
        scores: { player: 5, computer: 0 },
        taras: { player: 0, computer: 1 },
      };

      // With score diff 5, Tara weight is 8. Standard weights total ~9.
      // Total pool ~17. We force random to hit the Tara section.
      jest.spyOn(Math, "random").mockReturnValue(0.99);

      const move = computer.calculateNextMove(context);
      expect(move).toBe(MOVES.TARA);
      jest.restoreAllMocks();
    });
  });

  describe("Pure Random Fallback", () => {
    test("should provide equal weights when no patterns exist", () => {
      context = {
        ...context,
        mostCommonMove: { player: null, computer: null },
      };

      const moves: string[] = [];
      // Run it 100 times to ensure no crashes and basic variety
      for (let i = 0; i < 100; i++) {
        moves.push(computer.calculateNextMove(context));
      }

      expect(moves).toContain(MOVES.ROCK);
      expect(moves).toContain(MOVES.PAPER);
      expect(moves).toContain(MOVES.SCISSORS);
    });
  });
});
