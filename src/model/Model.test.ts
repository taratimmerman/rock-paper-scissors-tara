import { Model } from "./Model";
import {
  DAMAGE_PER_LOSS,
  DAMAGE_PER_TARA_LOSS,
  DAMAGE_PER_TARA_TIE,
  DAMAGE_PER_TIE,
  DEFAULT_MATCH,
  DEFAULT_MATCH_NUMBER,
  GAME_OUTCOME,
  INITIAL_HEALTH,
  INITIAL_ROUND_NUMBER,
  MOVES,
  PARTICIPANTS,
  STANDARD_MOVE_DATA_MAP,
} from "../utils/dataUtils";
import {
  Match,
  Move,
  MoveCount,
  Participant,
  StandardMove,
} from "../utils/dataObjectUtils";
import { IGameStorage } from "../storage/IGameStorage";

// Utility to count frequency over many runs
function simulateComputerChoices(
  model: Model,
  runs = 1000,
): Record<Move, number> {
  const results: Record<Move, number> = {
    rock: 0,
    paper: 0,
    scissors: 0,
    tara: 0,
  };

  for (let i = 0; i < runs; i++) {
    const move = model.getCalculatedComputerMove();
    if (move) results[move]++;
  }

  return results;
}

describe("Model", () => {
  let mockGameStorage: jest.Mocked<IGameStorage>;
  let model: Model;

  beforeEach(() => {
    localStorage.clear();

    mockGameStorage = {
      getScore: jest.fn((participant: Participant) => {
        return parseInt(localStorage.getItem(`${participant}Score`) || "0", 10);
      }),
      setScore: jest.fn(),
      removeScore: jest.fn(),
      getTaraCount: jest.fn((participant: Participant) => {
        return parseInt(
          localStorage.getItem(`${participant}TaraCount`) || "0",
          10,
        );
      }),
      setTaraCount: jest.fn(),
      removeTaraCount: jest.fn(),
      getMostCommonMove: jest.fn((participant: Participant) => {
        const move = localStorage.getItem(`${participant}MostCommonMove`);
        return move &&
          (["rock", "paper", "scissors"] as StandardMove[]).includes(
            move as StandardMove,
          )
          ? (move as StandardMove)
          : null;
      }),
      setMostCommonMove: jest.fn(
        (participant: Participant, move: StandardMove | null) => {
          if (move) {
            localStorage.setItem(`${participant}MostCommonMove`, move);
          } else {
            localStorage.removeItem(`${participant}MostCommonMove`);
          }
        },
      ),
      removeMostCommonMove: jest.fn((participant: Participant) => {
        localStorage.removeItem(`${participant}MostCommonMove`);
      }),
      getMoveCounts: jest.fn((participant: Participant) => {
        const raw = localStorage.getItem(`${participant}MoveCounts`);
        const parsed = raw ? JSON.parse(raw) : null;
        return parsed || { rock: 0, paper: 0, scissors: 0 };
      }),
      setMoveCounts: jest.fn(
        (participant: Participant, moveCounts: MoveCount) => {
          // JSON.stringify the moveCounts object and store it
          localStorage.setItem(
            `${participant}MoveCounts`,
            JSON.stringify(moveCounts),
          );
        },
      ),
      removeMoveCounts: jest.fn((participant: Participant) => {
        localStorage.removeItem(`${participant}MoveCounts`);
      }),
      removeHistory: jest.fn((participant: Participant) => {
        localStorage.removeItem(`${participant}History`);
      }),
      getMatch: jest.fn(() => null),
      getThemePreference: jest.fn(() => {
        const preference = localStorage.getItem("themePreference");
        return preference === "light" ||
          preference === "dark" ||
          preference === "system"
          ? preference
          : null;
      }),
      setMatch: jest.fn(),
      setThemePreference: jest.fn((preference: "system" | "light" | "dark") => {
        localStorage.setItem("themePreference", preference);
      }),
      getGlobalMatchNumber: jest.fn(() => 1),
      setGlobalMatchNumber: jest.fn(),
      removeGlobalMatchNumber: jest.fn(),
    } as jest.Mocked<IGameStorage>;
    model = new Model(mockGameStorage);
  });

  describe("Theme preference", () => {
    test("defaults to the system preference when none is saved", () => {
      expect(model.getThemePreference()).toBe("system");
    });

    test("saves and reloads the selected preference", () => {
      model.setThemePreference("dark");

      expect(localStorage.getItem("themePreference")).toBe("dark");
      expect(new Model(mockGameStorage).getThemePreference()).toBe("dark");
    });
  });

  test("uses independent default move counts for each participant after a fresh load", () => {
    localStorage.clear();

    const freshModel = new Model();

    freshModel.registerPlayerMove(MOVES.ROCK);

    expect(freshModel["state"].moveCounts.player.rock).toBe(1);
    expect(freshModel["state"].moveCounts.computer.rock).toBe(0);
    expect(freshModel["state"].moveCounts.player).not.toBe(
      freshModel["state"].moveCounts.computer,
    );
  });

  describe("Scores", () => {
    test("getScore returns 0 when no score is set", () => {
      expect(model.getPlayerScore()).toBe(0);
      expect(model.getComputerScore()).toBe(0);
    });

    test("setScore and getScore work together", () => {
      model.setPlayerScore(5);
      model.setComputerScore(3);

      expect(model.getPlayerScore()).toBe(5);
      expect(model.getComputerScore()).toBe(3);
    });

    test("does not increment on player round win", () => {
      model.setPlayerMove(MOVES.TARA);
      model.setComputerMove(MOVES.SCISSORS);

      model.evaluateRound();
      expect(model.getPlayerScore()).toBe(0);
      expect(model.getComputerScore()).toBe(0);
    });

    test("does not increment on computer round win", () => {
      model.setPlayerMove(MOVES.ROCK);
      model.setComputerMove(MOVES.PAPER);

      model.evaluateRound();
      expect(model.getPlayerScore()).toBe(0);
      expect(model.getComputerScore()).toBe(0);
    });
  });

  describe("Game outcome", () => {
    test.each([
      [5, 3, GAME_OUTCOME.PLAYER_WIN],
      [3, 5, GAME_OUTCOME.PLAYER_LOSE],
      [4, 4, GAME_OUTCOME.DRAW],
    ])(
      "determines the outcome for scores %s-%s",
      (playerScore, computerScore, expectedOutcome) => {
        model.setPlayerScore(playerScore);
        model.setComputerScore(computerScore);

        expect(model.determineGameOutcome()).toBe(expectedOutcome);
      },
    );
  });

  describe("Moves", () => {
    test("setPlayerMove and getPlayerMove work together", () => {
      model.setPlayerMove(MOVES.ROCK);
      expect(model.getPlayerMove()).toBe(MOVES.ROCK);

      model.setPlayerMove(MOVES.PAPER);
      expect(model.getPlayerMove()).toBe(MOVES.PAPER);
    });

    test("getPlayerMove returns null before a move is set", () => {
      expect(model.getPlayerMove()).toBe(null);
    });

    test("setComputerMove and getComputerMove store and retrieve the move", () => {
      model.setComputerMove(MOVES.SCISSORS);
      expect(model.getComputerMove()).toBe(MOVES.SCISSORS);
    });

    test("getCalculatedComputerMove returns a valid move from MOVES", () => {
      const move = model.getCalculatedComputerMove();
      const validMoveNames = Object.values(MOVES);
      expect(validMoveNames).toContain(move);
    });

    test("getCalculatedComputerMove sets a non-empty move", () => {
      const move = model.getCalculatedComputerMove();
      expect(move).not.toBe("");
    });
  });

  describe("evaluateRound", () => {
    test("throws an error if player move is missing", () => {
      model.setComputerMove(MOVES.ROCK);
      expect(() => model.evaluateRound()).toThrow(
        "Cannot evaluate round with missing moves.",
      );
    });

    test("throws an error if computer move is missing", () => {
      model.setPlayerMove(MOVES.PAPER);
      expect(() => model.evaluateRound()).toThrow(
        "Cannot evaluate round with missing moves.",
      );
    });

    test("does not update scores on tie", () => {
      model.setPlayerMove(MOVES.SCISSORS);
      model.setComputerMove(MOVES.SCISSORS);

      expect(model.evaluateRound()).toEqual({
        winner: "tie",
        damageCalculated: DAMAGE_PER_TIE,
        isDoubleKO: false,
      });
      expect(model.getPlayerScore()).toBe(0);
      expect(model.getComputerScore()).toBe(0);
    });

    test("returns correct winner and damage if player beats computer", () => {
      model.setPlayerMove(MOVES.ROCK);
      model.setComputerMove(MOVES.SCISSORS);

      expect(model.evaluateRound()).toEqual({
        winner: PARTICIPANTS.PLAYER,
        damageCalculated: DAMAGE_PER_LOSS,
        isDoubleKO: false,
      });
    });

    test("returns correct winner and damage if computer beats player", () => {
      model.setPlayerMove(MOVES.PAPER);
      model.setComputerMove(MOVES.SCISSORS);

      expect(model.evaluateRound()).toEqual({
        winner: PARTICIPANTS.COMPUTER,
        damageCalculated: DAMAGE_PER_LOSS,
        isDoubleKO: false,
      });
    });
  });

  describe("Round Number", () => {
    test("getRoundNumber returns 1 by default if not previously set", () => {
      expect(model.getRoundNumber()).toBe(1);
    });

    test("setRoundNumber updates the matchRoundNumber in state and storage", () => {
      mockGameStorage.getMatch.mockReturnValue({
        matchRoundNumber: 1,
        playerHealth: INITIAL_HEALTH,
        computerHealth: INITIAL_HEALTH,
      });

      const model = new Model(mockGameStorage);
      model.setRoundNumber(3);

      expect(model.getRoundNumber()).toBe(3);
      expect(mockGameStorage.setMatch).toHaveBeenCalledWith(
        expect.objectContaining({ matchRoundNumber: 3 }),
      );
    });

    test("increaseRoundNumber increments the matchRoundNumber by 1", () => {
      mockGameStorage.getMatch.mockReturnValue({
        matchRoundNumber: 2,
        playerHealth: INITIAL_HEALTH,
        computerHealth: INITIAL_HEALTH,
      });

      const model = new Model(mockGameStorage);
      model.increaseRoundNumber();

      expect(model.getRoundNumber()).toBe(3);
      expect(mockGameStorage.setMatch).toHaveBeenCalledWith(
        expect.objectContaining({ matchRoundNumber: 3 }),
      );
    });
  });

  describe("Tara", () => {
    test("getTaraCount returns 0 by default", () => {
      expect(model.getPlayerTaraCount()).toBe(0);
      expect(model.getComputerTaraCount()).toBe(0);
    });

    test("setTaraCount updates the Tara count and calls gameStorage", () => {
      jest.clearAllMocks(); // Clear calls from constructor

      model.setPlayerTaraCount(2);
      expect(model.getPlayerTaraCount()).toBe(2);
      expect(mockGameStorage.setTaraCount).toHaveBeenCalledWith(
        PARTICIPANTS.PLAYER,
        2,
      );
    });

    test("Tara count persists between model instances", () => {
      // Temporarily override the mock's behavior for this specific test
      // Make setTaraCount actually write to the mock localStorage
      mockGameStorage.setTaraCount.mockImplementation((participant, count) => {
        localStorage.setItem(`${participant}TaraCount`, count.toString());
      });

      // Make getTaraCount actually read from the mock localStorage
      mockGameStorage.getTaraCount.mockImplementation((participant) => {
        const stored = localStorage.getItem(`${participant}TaraCount`);
        return stored ? parseInt(stored, 10) : 0;
      });

      model.setComputerTaraCount(1);
      // Recreate model to simulate a page reload
      model = new Model(mockGameStorage);
      expect(model.getComputerTaraCount()).toBe(1);
    });

    test("Illegal tara moves default to rock", () => {
      model.setPlayerTaraCount(0);
      model.setComputerTaraCount(0);

      model.setPlayerMove(MOVES.TARA);
      model.setComputerMove(MOVES.TARA);

      // Both mutated to ROCK, making it a standard tie
      expect(model.evaluateRound()).toEqual({
        winner: "tie",
        damageCalculated: DAMAGE_PER_TIE,
        isDoubleKO: false,
      });
      expect(model.getPlayerMove()).toBe(MOVES.ROCK);
      expect(model.getComputerMove()).toBe(MOVES.ROCK);
    });

    test("Tara does not affect score when played against itself", () => {
      model.setPlayerTaraCount(1);
      model.setComputerTaraCount(1);

      model.setPlayerMove(MOVES.TARA);
      model.setComputerMove(MOVES.TARA);

      expect(model.evaluateRound()).toEqual({
        winner: "tie",
        damageCalculated: DAMAGE_PER_TARA_TIE,
        isDoubleKO: false,
      });
      expect(model.getPlayerScore()).toBe(0);
      expect(model.getComputerScore()).toBe(0);
    });

    test("Tara beats all standard moves", () => {
      for (const move of STANDARD_MOVE_DATA_MAP.keys()) {
        model.setPlayerTaraCount(1);

        model.setPlayerMove(MOVES.TARA);
        model.setComputerMove(move);
        expect(model.evaluateRound()).toEqual({
          winner: PARTICIPANTS.PLAYER,
          damageCalculated: DAMAGE_PER_TARA_LOSS,
          isDoubleKO: false,
        });
      }
    });

    test("Standard moves lose to Tara", () => {
      for (const move of STANDARD_MOVE_DATA_MAP.keys()) {
        model.setComputerTaraCount(1);

        model.setPlayerMove(move);
        model.setComputerMove(MOVES.TARA);
        expect(model.evaluateRound()).toEqual({
          winner: PARTICIPANTS.COMPUTER,
          damageCalculated: DAMAGE_PER_TARA_LOSS,
          isDoubleKO: false,
        });
      }
    });

    test("Tara is not granted after winning with Tara", () => {
      model.setPlayerMove(MOVES.TARA);
      model.setComputerMove(MOVES.ROCK);
      const initialTaraCount = model.getPlayerTaraCount();

      model.evaluateRound();

      // Should still be the same since Tara doesn't earn Tara
      expect(model.getPlayerTaraCount()).toBe(initialTaraCount);
    });

    test("Playing Tara decreases Tara count by 1 for player", () => {
      model.setPlayerTaraCount(2);
      model.setPlayerMove(MOVES.TARA);
      model.setComputerMove(MOVES.ROCK);

      model.evaluateRound();

      expect(model.getPlayerTaraCount()).toBe(1);
    });

    test("Computer's Tara count decreases by 1 when it plays Tara", () => {
      model.setComputerTaraCount(1);
      model.setPlayerMove(MOVES.ROCK);
      model.setComputerMove(MOVES.TARA);

      model.evaluateRound();

      expect(model.getComputerTaraCount()).toBe(0);
    });

    describe("Mitigating illegal Tara use", () => {
      test("should never choose tara when tara count is 0", () => {
        model.setComputerTaraCount(0);

        const results = simulateComputerChoices(model, 500);

        expect(results.tara).toBe(0);
      });

      test("should sometimes choose tara when tara count is > 0", () => {
        model.setComputerTaraCount(5);

        const results = simulateComputerChoices(model, 500);

        // Allow a small chance that tara isn't chosen due to randomness
        expect(results.tara).toBeGreaterThan(0);
      });

      test("should not let computer use tara twice when it only has 1 (with move reuse)", () => {
        model.setComputerTaraCount(1);

        let taraUsed = 0;

        // Simulate a few rounds of gameplay
        for (let i = 0; i < 3; i++) {
          model.setComputerMove(MOVES.TARA); // Computer tries to use tara
          model.setPlayerMove(MOVES.ROCK); // Player chooses rock
          model.evaluateRound(); // Evaluate round, this should handle resetting and tara usage

          // Check if tara was used
          if (model.getComputerMove() === MOVES.TARA) {
            taraUsed++;
          }
        }

        // Expect that tara was only used once
        expect(taraUsed).toBe(1);
        // Expect that the tara count is decremented to 0
        expect(model.getComputerTaraCount()).toBe(0);
      });

      test("should not let player use tara when they have 0 remaining (with move reuse)", () => {
        model.setPlayerTaraCount(0); // Start with no tara for the player

        let taraUsed = 0;

        // Simulate a few rounds of gameplay
        for (let i = 0; i < 3; i++) {
          model.setPlayerMove(MOVES.TARA); // Player tries to use tara
          model.setComputerMove(MOVES.ROCK); // Computer chooses rock
          model.evaluateRound(); // Evaluate round, this should handle illegal tara usage

          // Check if tara was used by the player
          if (model.getPlayerMove() === MOVES.TARA) {
            taraUsed++;
          }
        }

        // Expect that tara was not used at all by the player
        expect(taraUsed).toBe(0);
        // Expect that the tara count for the player remains 0
        expect(model.getPlayerTaraCount()).toBe(0);
      });
    });
  });

  describe("Reset", () => {
    test("reports no resettable data for a fresh model", () => {
      mockGameStorage.getGlobalMatchNumber.mockReturnValue(null);
      const freshModel = new Model(mockGameStorage);

      expect(freshModel.hasDataToReset()).toBe(false);
    });

    test("reports resettable data when game state has been populated", () => {
      model.setPlayerScore(1);

      expect(model.hasDataToReset()).toBe(true);
    });

    test("resetGame should completely wipe all game state, scores, and restore match defaults", () => {
      // 1. Arrange: Populate the model and localStorage with dirty session data
      model.setPlayerScore(3);
      model.setComputerScore(2);
      model.setPlayerTaraCount(2);
      model.setComputerTaraCount(4);

      localStorage.setItem("playerMostCommonMove", MOVES.ROCK);
      localStorage.setItem("computerMostCommonMove", MOVES.SCISSORS);

      // Seed move data to test the move counts wipe
      model.registerPlayerMove(MOVES.ROCK);
      model.registerPlayerMove(MOVES.PAPER);
      model.registerComputerMove(MOVES.SCISSORS);
      model.registerComputerMove(MOVES.ROCK);

      // Give them non-default match data
      const dirtyMatch = {
        matchRoundNumber: 4,
        playerHealth: 30,
        computerHealth: 50,
      } as Match;
      model.setMatch(dirtyMatch);
      model.setMatchNumber(5);

      expect(model.hasDataToReset()).toBe(true);

      // 2. Act: Call the single public entry point
      model.resetGame();

      // 3. Assert: Verify scores and other metrics are wiped to 0 / null
      expect(model.getPlayerScore()).toBe(0);
      expect(model.getComputerScore()).toBe(0);

      expect(model.getPlayerTaraCount()).toBe(0);
      expect(model.getComputerTaraCount()).toBe(0);

      expect(model.getPlayerMostCommonMove()).toBeNull();
      expect(model.getComputerMostCommonMove()).toBeNull();

      // Match number resets to default
      expect(model.getMatchNumber()).toBe(DEFAULT_MATCH_NUMBER);

      // Health values query from the current match state, reverting to 100
      expect(model.getHealth(PARTICIPANTS.PLAYER)).toBe(INITIAL_HEALTH);
      expect(model.getHealth(PARTICIPANTS.COMPUTER)).toBe(INITIAL_HEALTH);

      // LocalStorage Cleanliness
      expect(localStorage.getItem("playerMostCommonMove")).toBeNull();
      expect(localStorage.getItem("computerMostCommonMove")).toBeNull();
      expect(localStorage.getItem("playerMoveCounts")).toBeNull();
      expect(localStorage.getItem("computerMoveCounts")).toBeNull();
      expect(localStorage.getItem("globalMatchNumber")).toBeNull();
      expect(localStorage.getItem("currentMatch")).toBeNull();
      expect(model.hasDataToReset()).toBe(false);
    });
  });

  describe("Most Common Move", () => {
    test("sets and gets most common move for player", () => {
      model["state"].moveCounts.player = {
        rock: 1,
        paper: 3,
        scissors: 2,
      };

      model.setPlayerMostCommonMove();
      const result = model.getPlayerMostCommonMove();

      expect(result).toBe(MOVES.PAPER);
    });

    test("sets and gets most common move for computer", () => {
      model["state"].moveCounts.computer = {
        rock: 1,
        paper: 0,
        scissors: 2,
      };

      model.setComputerMostCommonMove();
      const result = model.getComputerMostCommonMove();

      expect(result).toBe(MOVES.SCISSORS);
    });

    test("persists most common move to localStorage", () => {
      model["state"].moveCounts.player = {
        rock: 0,
        paper: 2,
        scissors: 1,
      };

      model.setPlayerMostCommonMove();
      const stored = localStorage.getItem("playerMostCommonMove");

      expect(stored).toBe(MOVES.PAPER);
    });

    test("returns null when no move history", () => {
      model.setComputerMostCommonMove();
      const result = model.getComputerMostCommonMove();

      expect(result).toBeNull();
    });

    test("registerPlayerMove updates most common move", () => {
      model.registerPlayerMove(MOVES.ROCK);
      model.registerPlayerMove(MOVES.ROCK);
      model.registerPlayerMove(MOVES.PAPER);

      expect(model.getPlayerMostCommonMove()).toBe(MOVES.ROCK);
      expect(localStorage.getItem("playerMostCommonMove")).toBe(MOVES.ROCK);
    });

    test("registerPlayerMove with 'tara' does not affect most common move", () => {
      model.registerPlayerMove(MOVES.ROCK);
      model.registerPlayerMove(MOVES.ROCK);
      model.registerPlayerMove(MOVES.PAPER);

      // 'rock' should be the most common so far
      expect(model.getPlayerMostCommonMove()).toBe(MOVES.ROCK);

      // Add 'tara' multiple times
      model.registerPlayerMove(MOVES.TARA);
      model.registerPlayerMove(MOVES.TARA);
      model.registerPlayerMove(MOVES.TARA);

      // And the most common move didn't change to 'tara'
      expect(model.getPlayerMostCommonMove()).toBe(MOVES.ROCK);
    });

    test("most common move changes when enough additional moves are added to history", () => {
      model.registerPlayerMove(MOVES.ROCK);
      model.registerPlayerMove(MOVES.ROCK);
      model.registerPlayerMove(MOVES.PAPER);

      // 'rock' should be the most common so far
      expect(model.getPlayerMostCommonMove()).toBe(MOVES.ROCK);

      // Add 'scissor' multiple times
      model.registerPlayerMove(MOVES.SCISSORS);
      model.registerPlayerMove(MOVES.SCISSORS);
      model.registerPlayerMove(MOVES.SCISSORS);

      // Verify the most common move changed to 'scissors'
      expect(model.getPlayerMostCommonMove()).toBe(MOVES.SCISSORS);
    });

    test("registerComputerMove sets most common move after first standard move", () => {
      model.registerComputerMove(MOVES.SCISSORS);
      expect(model.getComputerMostCommonMove()).toBe(MOVES.SCISSORS);
    });

    test("most common move is null before any standard moves are registered", () => {
      expect(model.getPlayerMostCommonMove()).toBeNull();
      expect(model.getComputerMostCommonMove()).toBeNull();
    });

    describe("showMostCommonMove", () => {
      test("returns false when both player and computer most common moves are missing", () => {
        jest.spyOn(model, "getRoundNumber").mockReturnValue(3);
        jest.spyOn(model, "getPlayerMostCommonMove").mockReturnValue(null);
        jest.spyOn(model, "getComputerMostCommonMove").mockReturnValue(null);

        expect(model.showMostCommonMove()).toBe(false);
      });

      test("returns true when only player most common move is present", () => {
        jest.spyOn(model, "getRoundNumber").mockReturnValue(3);
        jest
          .spyOn(model, "getPlayerMostCommonMove")
          .mockReturnValue(MOVES.ROCK);
        jest.spyOn(model, "getComputerMostCommonMove").mockReturnValue(null);

        expect(model.showMostCommonMove()).toBe(true);
      });

      test("returns true when only computer most common move is present", () => {
        jest.spyOn(model, "getRoundNumber").mockReturnValue(3);
        jest.spyOn(model, "getPlayerMostCommonMove").mockReturnValue(null);
        jest
          .spyOn(model, "getComputerMostCommonMove")
          .mockReturnValue(MOVES.PAPER);

        expect(model.showMostCommonMove()).toBe(true);
      });

      test("returns true when both player and computer most common moves are present", () => {
        jest.spyOn(model, "getRoundNumber").mockReturnValue(3);
        jest
          .spyOn(model, "getPlayerMostCommonMove")
          .mockReturnValue(MOVES.SCISSORS);
        jest
          .spyOn(model, "getComputerMostCommonMove")
          .mockReturnValue(MOVES.PAPER);

        expect(model.showMostCommonMove()).toBe(true);
      });
    });

    describe("Tie Handling", () => {
      test("determineMostCommonMove returns null when there is a tie between two moves (player)", () => {
        model["state"].moveCounts.player = {
          rock: 2,
          paper: 2,
          scissors: 1,
        };

        model.setPlayerMostCommonMove();

        expect(model.getPlayerMostCommonMove()).toBeNull();
        expect(localStorage.getItem("playerMostCommonMove")).toBeNull();
      });

      test("determineMostCommonMove returns null when there is a tie between two moves (computer)", () => {
        model["state"].moveCounts.computer = {
          rock: 1,
          paper: 3,
          scissors: 3,
        };

        model.setComputerMostCommonMove();

        expect(model.getComputerMostCommonMove()).toBeNull();
        expect(localStorage.getItem("computerMostCommonMove")).toBeNull();
      });

      test("determineMostCommonMove returns null when there is a three-way tie", () => {
        model["state"].moveCounts.player = {
          rock: 1,
          paper: 1,
          scissors: 1,
        };

        model.setPlayerMostCommonMove();

        expect(model.getPlayerMostCommonMove()).toBeNull();
        expect(localStorage.getItem("playerMostCommonMove")).toBeNull();
      });

      test("determineMostCommonMove returns null when all counts are zero (explicit test)", () => {
        model["state"].moveCounts.player = {
          rock: 0,
          paper: 0,
          scissors: 0,
        };

        model.setPlayerMostCommonMove();

        expect(model.getPlayerMostCommonMove()).toBeNull();
        expect(localStorage.getItem("playerMostCommonMove")).toBeNull();
      });

      test("most common move becomes null if subsequent moves result in a tie after a non-tied state", () => {
        model["state"].moveCounts.player = {
          rock: 3,
          paper: 1,
          scissors: 1,
        };
        model.setPlayerMostCommonMove();
        expect(model.getPlayerMostCommonMove()).toBe(MOVES.ROCK);
        expect(localStorage.getItem("playerMostCommonMove")).toBe(MOVES.ROCK);

        model["state"].moveCounts.player = {
          rock: 3,
          paper: 3,
          scissors: 1,
        };
        model.setPlayerMostCommonMove();

        expect(model.getPlayerMostCommonMove()).toBeNull();
        expect(localStorage.getItem("playerMostCommonMove")).toBeNull();
      });

      test("most common move becomes null if all counts become zero after a non-zero state", () => {
        model["state"].moveCounts.player = {
          rock: 3,
          paper: 1,
          scissors: 1,
        };
        model.setPlayerMostCommonMove();
        expect(model.getPlayerMostCommonMove()).toBe(MOVES.ROCK);
        expect(localStorage.getItem("playerMostCommonMove")).toBe(MOVES.ROCK);

        model["state"].moveCounts.player = {
          rock: 0,
          paper: 0,
          scissors: 0,
        };
        model.setPlayerMostCommonMove();

        expect(model.getPlayerMostCommonMove()).toBeNull();
        expect(localStorage.getItem("playerMostCommonMove")).toBeNull();
      });
    });
  });

  describe("showMostCommonMove", () => {
    test("returns true when round > 1 and both most common moves exist", () => {
      jest.spyOn(model, "getRoundNumber").mockReturnValue(2);
      jest.spyOn(model, "getPlayerMostCommonMove").mockReturnValue(MOVES.ROCK);
      jest
        .spyOn(model, "getComputerMostCommonMove")
        .mockReturnValue(MOVES.SCISSORS);

      expect(model.showMostCommonMove()).toBe(true);
    });
  });

  describe("ComputerModel AI", () => {
    test("chooses randomly when no player history exists", () => {
      const results = simulateComputerChoices(model, 300);
      expect(results.rock).toBeGreaterThan(0);
      expect(results.paper).toBeGreaterThan(0);
      expect(results.scissors).toBeGreaterThan(0);
    });

    test("favors counter to most common player move", () => {
      for (let i = 0; i < 20; i++) {
        model.registerPlayerMove(MOVES.ROCK);
      }

      const results = simulateComputerChoices(model, 300);
      expect(results.paper).toBeGreaterThan(results.scissors);
      expect(results.paper).toBeGreaterThan(results.rock);
    });

    test("adjusts to updated player move history", () => {
      for (let i = 0; i < 20; i++) {
        model.registerPlayerMove(MOVES.SCISSORS);
      }

      const results = simulateComputerChoices(model, 300);
      expect(results.rock).toBeGreaterThan(results.paper);
      expect(results.rock).toBeGreaterThan(results.scissors);
    });

    test("respects tara count: does not choose tara when tara count is 0", () => {
      model.setComputerTaraCount(0);
      for (let i = 0; i < 20; i++) {
        model.registerPlayerMove(MOVES.PAPER);
      }

      const results = simulateComputerChoices(model, 300);
      expect(results.tara).toBe(0);
    });

    test("uses tara when tara count is available", () => {
      model.setComputerTaraCount(5);
      for (let i = 0; i < 20; i++) {
        model.registerPlayerMove(MOVES.ROCK);
      }

      const results = simulateComputerChoices(model, 300);
      expect(results.tara).toBeGreaterThan(0);
    });

    test("uses tara less than counter moves even when available", () => {
      model.setComputerTaraCount(100); // High count to test frequency
      for (let i = 0; i < 20; i++) {
        model.registerPlayerMove(MOVES.SCISSORS);
      }

      const results = simulateComputerChoices(model, 300);
      expect(results.rock).toBeGreaterThan(results.tara); // Rock is the counter to scissors
    });

    test("defaults to random when all move frequencies are equal", () => {
      for (let i = 0; i < 10; i++) {
        model.registerPlayerMove(MOVES.ROCK);
        model.registerPlayerMove(MOVES.PAPER);
        model.registerPlayerMove(MOVES.SCISSORS);
      }

      const results = simulateComputerChoices(model, 300);
      expect(results.rock).toBeGreaterThan(0);
      expect(results.paper).toBeGreaterThan(0);
      expect(results.scissors).toBeGreaterThan(0);
    });
  });

  describe("isMatchActive", () => {
    test("returns false if currentMatch is null", () => {
      const model = new Model(mockGameStorage);
      expect(model.isMatchActive()).toBe(false);
    });

    test("returns true if currentMatch is a valid Match object", () => {
      const validMatch: Match = {
        matchRoundNumber: 1,
        playerHealth: 100,
        computerHealth: 50,
      };

      // Override getMatch to return a real match
      mockGameStorage.getMatch.mockReturnValue(validMatch);

      const model = new Model(mockGameStorage);
      expect(model.isMatchActive()).toBe(true);
    });
  });

  describe("Match number and match persistence", () => {
    test("initializes globalMatchNumber to DEFAULT_MATCH_NUMBER when storage returns null", () => {
      expect(model.getMatchNumber()).toBe(DEFAULT_MATCH_NUMBER);
    });

    test("falls back to DEFAULT_MATCH when no currentMatch is found", () => {
      expect(model["state"].currentMatch).toBeNull();

      model.setDefaultMatchData();

      expect(model["state"].currentMatch).toEqual(DEFAULT_MATCH);
    });

    test("incrementMatchNumber increases the match number by 1", () => {
      const initialMatchNumber = 1;
      model["state"].globalMatchNumber = initialMatchNumber;

      model.incrementMatchNumber();

      expect(model["state"].globalMatchNumber).toEqual(initialMatchNumber + 1);
    });
  });

  describe("Health", () => {
    test("decrements computer's health when player wins round", () => {
      model.setMatch({ ...DEFAULT_MATCH });
      model.setPlayerMove(MOVES.ROCK);
      model.setComputerMove(MOVES.SCISSORS);

      expect(model.evaluateRound()).toEqual({
        winner: PARTICIPANTS.PLAYER,
        damageCalculated: DAMAGE_PER_LOSS,
        isDoubleKO: false,
      });

      expect(model["state"].currentMatch?.computerHealth).toBe(
        INITIAL_HEALTH - DAMAGE_PER_LOSS,
      );
    });

    test("decrements player's health when computer wins round", () => {
      model.setMatch({ ...DEFAULT_MATCH });
      model.setComputerMove(MOVES.PAPER);
      model.setPlayerMove(MOVES.ROCK);

      expect(model.evaluateRound()).toEqual({
        winner: PARTICIPANTS.COMPUTER,
        damageCalculated: DAMAGE_PER_LOSS,
        isDoubleKO: false,
      });

      expect(model["state"].currentMatch?.playerHealth).toBe(
        INITIAL_HEALTH - DAMAGE_PER_LOSS,
      );
    });

    test("returns false if both participants have health > 0", () => {
      model.setMatch({ ...DEFAULT_MATCH });

      expect(model.isMatchOver()).toBe(false);
    });
  });

  describe("isMatchOver", () => {
    test("returns true if player's health is 0", () => {
      model.setMatch({ ...DEFAULT_MATCH });
      model.setComputerTaraCount(1);

      model.setPlayerMove(MOVES.ROCK);
      model.setComputerMove(MOVES.TARA);
      model.evaluateRound();

      model.setPlayerMove(MOVES.PAPER);
      model.setComputerMove(MOVES.SCISSORS);
      model.evaluateRound();

      expect(model.isMatchOver()).toBe(true);
    });

    test("returns true if computer's health is 0", () => {
      model.setMatch({ ...DEFAULT_MATCH });
      model.setPlayerMove(MOVES.ROCK);
      model.setComputerMove(MOVES.SCISSORS);
      model.evaluateRound();
      model.setPlayerMove(MOVES.TARA);
      model.setComputerMove(MOVES.PAPER);
      model.evaluateRound();

      expect(model.isMatchOver()).toBe(true);
    });

    test("returns false if no match active", () => {
      expect(model.isMatchActive()).toBe(false);
      expect(model.isMatchOver()).toBe(false);
    });
  });

  describe("getMatchWinner", () => {
    test("returns PARTICIPANTS.COMPUTER if Player is defeated", () => {
      model.setMatch({ ...DEFAULT_MATCH });
      model.setComputerTaraCount(1);

      model.setPlayerMove(MOVES.ROCK);
      model.setComputerMove(MOVES.TARA);
      model.evaluateRound();
      model.setPlayerMove(MOVES.PAPER);
      model.setComputerMove(MOVES.SCISSORS);
      model.evaluateRound();
      expect(model.isMatchOver()).toBe(true);

      expect(model.getMatchWinner()).toBe(PARTICIPANTS.COMPUTER);
    });

    test("returns PARTICIPANTS.PLAYER if Computer is defeated", () => {
      model.setMatch({ ...DEFAULT_MATCH });
      model.setPlayerMove(MOVES.ROCK);
      model.setComputerMove(MOVES.SCISSORS);
      model.evaluateRound();
      model.setPlayerMove(MOVES.TARA);
      model.setComputerMove(MOVES.PAPER);
      model.evaluateRound();
      expect(model.isMatchOver()).toBe(true);

      expect(model.getMatchWinner()).toBe(PARTICIPANTS.PLAYER);
    });
  });

  describe("setDefaultMatchData", () => {
    test("creates new match object in memory when no match is active", () => {
      const initialMatch = {
        matchRoundNumber: 16,
        playerHealth: INITIAL_HEALTH,
        computerHealth: 50,
      };
      model.setMatch(initialMatch);

      model.setDefaultMatchData();
      const actualMatch = model["state"].currentMatch;

      expect(actualMatch).not.toBe(DEFAULT_MATCH);
      expect(JSON.stringify(actualMatch)).toEqual(
        JSON.stringify(DEFAULT_MATCH),
      );
    });

    test("does not reset when a match is active", () => {
      const activeMatchFromStorage: Match = {
        matchRoundNumber: 16,
        playerHealth: INITIAL_HEALTH,
        computerHealth: 50, // The unique value we'll check
      };
      model.setMatch(activeMatchFromStorage);
      mockGameStorage.getMatch.mockReturnValue(activeMatchFromStorage);
      expect(model.isMatchActive()).toBe(true);

      expect(model["state"].currentMatch?.computerHealth).toBe(50);
      model.setDefaultMatchData();
      expect(model["state"].currentMatch?.computerHealth).toBe(50);
    });
  });

  describe("incrementWinnerScore", () => {
    test("should increment the player's score when the player wins the match", () => {
      // Setup the model state to make the Player the match winner
      model.setMatch({ ...DEFAULT_MATCH });
      model.setPlayerMove(MOVES.ROCK);
      model.setComputerMove(MOVES.SCISSORS);
      model.evaluateRound();

      model.setPlayerMove(MOVES.TARA);
      model.setComputerMove(MOVES.PAPER);
      model.evaluateRound();

      expect(model.isMatchOver()).toBe(true);
      expect(model.getMatchWinner()).toBe(PARTICIPANTS.PLAYER);

      const initialPlayerScore = model.getPlayerScore();
      const initialComputerScore = model.getComputerScore();

      const winner = model.getMatchWinner();
      model.incrementWinnerScore(winner as Participant);

      expect(model.getPlayerScore()).toBe(initialPlayerScore + 1);
      expect(model.getComputerScore()).toBe(initialComputerScore);
      expect(winner).toBe(PARTICIPANTS.PLAYER);
    });

    test("should increment the computer's score when the computer wins the match", () => {
      // Setup the model state to make the Computer the match winner
      model.setMatch({ ...DEFAULT_MATCH });
      model.setComputerTaraCount(1);

      model.setPlayerMove(MOVES.ROCK);
      model.setComputerMove(MOVES.TARA);
      model.evaluateRound();

      model.setPlayerMove(MOVES.PAPER);
      model.setComputerMove(MOVES.SCISSORS);
      model.evaluateRound();

      expect(model.isMatchOver()).toBe(true);
      expect(model.getMatchWinner()).toBe(PARTICIPANTS.COMPUTER);

      const initialPlayerScore = model.getPlayerScore();
      const initialComputerScore = model.getComputerScore();

      const winner = model.getMatchWinner();
      model.incrementWinnerScore(winner as Participant);

      expect(model.getPlayerScore()).toBe(initialPlayerScore);
      expect(model.getComputerScore()).toBe(initialComputerScore + 1);
      expect(winner).toBe(PARTICIPANTS.COMPUTER);
    });
  });

  describe("forceMatchWinner", () => {
    test("returns the player when the player has more health", () => {
      model.setMatch({
        ...DEFAULT_MATCH,
        playerHealth: 80,
        computerHealth: 70,
      });

      expect(model.forceMatchWinner()).toBe(PARTICIPANTS.PLAYER);
    });

    test("returns the computer when the computer has more health", () => {
      model.setMatch({
        ...DEFAULT_MATCH,
        playerHealth: 70,
        computerHealth: 80,
      });

      expect(model.forceMatchWinner()).toBe(PARTICIPANTS.COMPUTER);
    });

    test("returns a draw when both participants have equal health", () => {
      model.setMatch({
        ...DEFAULT_MATCH,
        playerHealth: 70,
        computerHealth: 70,
      });

      expect(model.forceMatchWinner()).toBe("draw");
    });
  });

  describe("Model Constructor - State Initialization", () => {
    let mockGameStorage: jest.Mocked<IGameStorage>;
    let model: Model;

    beforeEach(() => {
      // We create a fully implemented mock to prevent "is not a function" errors
      // when the Model constructor runs immediately upon instantiation.
      mockGameStorage = {
        getScore: jest.fn(() => 0),
        getTaraCount: jest.fn(() => 0),
        getMostCommonMove: jest.fn(() => null),
        getMoveCounts: jest.fn(() => ({ rock: 0, paper: 0, scissors: 0 })),
        getMatch: jest.fn(() => null),
        getThemePreference: jest.fn(() => null),
        getGlobalMatchNumber: jest.fn(() => null),
      } as unknown as jest.Mocked<IGameStorage>;

      jest.clearAllMocks();
    });

    test("initializes with the correct default match state", () => {
      mockGameStorage.getMatch.mockReturnValue(null);
      model = new Model(mockGameStorage);

      expect(model.getHealth(PARTICIPANTS.PLAYER)).toBe(INITIAL_HEALTH);
      expect(model.getHealth(PARTICIPANTS.COMPUTER)).toBe(INITIAL_HEALTH);
      expect(model.getPlayerTaraCount()).toBe(0);
      expect(model.getComputerTaraCount()).toBe(0);
      expect(model.getRoundNumber()).toBe(INITIAL_ROUND_NUMBER);
    });

    test("should load global match number even if there is no active match", () => {
      mockGameStorage.getMatch.mockReturnValue(null);
      mockGameStorage.getGlobalMatchNumber.mockReturnValue(42);

      model = new Model(mockGameStorage);

      expect(model["state"].currentMatch).toBeNull();
      expect(model["state"].globalMatchNumber).toBe(42);
    });

    test("should load both active match and global match number from storage", () => {
      const existingMatch: Match = {
        matchRoundNumber: 3,
        playerHealth: 50,
        computerHealth: 100,
      };
      mockGameStorage.getMatch.mockReturnValue(existingMatch);
      mockGameStorage.getGlobalMatchNumber.mockReturnValue(5);

      model = new Model(mockGameStorage);

      expect(model["state"].currentMatch).toEqual(existingMatch);
      expect(model["state"].globalMatchNumber).toBe(5);
    });

    test("should initialize with null match and match number if storage is empty", () => {
      mockGameStorage.getMatch.mockReturnValue(null);
      mockGameStorage.getGlobalMatchNumber.mockReturnValue(null);

      model = new Model(mockGameStorage);

      expect(model["state"].currentMatch).toBeNull();
      expect(model["state"].globalMatchNumber).toBeNull();
    });
  });
});
