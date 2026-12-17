import {
  determineGameOutcome,
  determineMostCommonMove,
  determineWinner,
  doesMoveBeat,
  getAvailableMoves,
  getCheckmateWinner,
  getDamageAmount,
  getGlowState,
  getWinnerByHealth,
  isStandardMove,
} from "./gameRules";
import {
  ALL_MOVE_NAMES,
  DAMAGE_PER_LOSS,
  DAMAGE_PER_TARA_LOSS,
  DAMAGE_PER_TARA_TIE,
  DAMAGE_PER_TIE,
  GAME_OUTCOME,
  MOVES,
  PARTICIPANTS,
  STANDARD_MOVE_NAMES,
} from "./dataUtils";

describe("gameRules", () => {
  describe("getAvailableMoves", () => {
    test("returns standard moves without Tara", () => {
      expect(getAvailableMoves(false)).toBe(STANDARD_MOVE_NAMES);
    });

    test("returns all moves with Tara", () => {
      expect(getAvailableMoves(true)).toBe(ALL_MOVE_NAMES);
    });
  });

  describe("doesMoveBeat", () => {
    test("returns true for winning standard move combinations", () => {
      expect(doesMoveBeat(MOVES.ROCK, MOVES.SCISSORS)).toBe(true);
      expect(doesMoveBeat(MOVES.PAPER, MOVES.ROCK)).toBe(true);
      expect(doesMoveBeat(MOVES.SCISSORS, MOVES.PAPER)).toBe(true);
    });

    test("returns false for losing or equal combinations", () => {
      expect(doesMoveBeat(MOVES.ROCK, MOVES.PAPER)).toBe(false);
      expect(doesMoveBeat(MOVES.ROCK, MOVES.ROCK)).toBe(false);
    });

    test("Tara beats every standard move", () => {
      for (const move of STANDARD_MOVE_NAMES) {
        expect(doesMoveBeat(MOVES.TARA, move)).toBe(true);
      }
    });
  });

  describe("determineWinner", () => {
    test("returns a tie for equal moves", () => {
      expect(determineWinner(MOVES.ROCK, MOVES.ROCK)).toBe("tie");
    });

    test("returns the player or computer winner", () => {
      expect(determineWinner(MOVES.ROCK, MOVES.SCISSORS)).toBe(
        PARTICIPANTS.PLAYER,
      );
      expect(determineWinner(MOVES.ROCK, MOVES.PAPER)).toBe(
        PARTICIPANTS.COMPUTER,
      );
    });
  });

  describe("getDamageAmount", () => {
    test.each([
      [false, false, DAMAGE_PER_LOSS],
      [false, true, DAMAGE_PER_TARA_LOSS],
      [true, false, DAMAGE_PER_TIE],
      [true, true, DAMAGE_PER_TARA_TIE],
    ])(
      "returns the damage for isTie=%s and taraInPlay=%s",
      (isTie, taraInPlay, expectedDamage) => {
        expect(getDamageAmount(isTie, taraInPlay)).toBe(expectedDamage);
      },
    );
  });

  describe("isStandardMove", () => {
    test.each(STANDARD_MOVE_NAMES)("recognizes %s as standard", (move) => {
      expect(isStandardMove(move)).toBe(true);
    });

    test("rejects Tara and unknown values", () => {
      expect(isStandardMove(MOVES.TARA)).toBe(false);
      expect(isStandardMove("unknown")).toBe(false);
      expect(isStandardMove(null)).toBe(false);
    });
  });

  describe("determineMostCommonMove", () => {
    test("returns null below the minimum total", () => {
      expect(
        determineMostCommonMove({ rock: 2.69, paper: 0, scissors: 0 }),
      ).toBeNull();
    });

    test("returns a move above the minimum total", () => {
      expect(
        determineMostCommonMove({ rock: 2.7, paper: 0, scissors: 0 }),
      ).toBe(MOVES.ROCK);
    });

    test("returns null below the margin", () => {
      expect(
        determineMostCommonMove({ rock: 2.7, paper: 2.21, scissors: 0 }),
      ).toBeNull();
    });

    test("returns a move above the margin", () => {
      expect(
        determineMostCommonMove({ rock: 2.7, paper: 2.19, scissors: 0 }),
      ).toBe(MOVES.ROCK);
    });

    test("includes the exact margin", () => {
      expect(
        determineMostCommonMove({ rock: 2.7, paper: 2.2, scissors: 0 }),
      ).toBe(MOVES.ROCK);
    });

    test("returns null when all counts are zero", () => {
      expect(
        determineMostCommonMove({ rock: 0, paper: 0, scissors: 0 }),
      ).toBeNull();
    });
  });

  describe("determineGameOutcome", () => {
    test.each([
      [5, 3, GAME_OUTCOME.PLAYER_WIN],
      [3, 5, GAME_OUTCOME.PLAYER_LOSE],
      [4, 4, GAME_OUTCOME.DRAW],
    ])(
      "determines the outcome for scores %s-%s",
      (playerScore, computerScore, expectedOutcome) => {
        expect(determineGameOutcome(playerScore, computerScore)).toBe(
          expectedOutcome,
        );
      },
    );
  });

  describe("getWinnerByHealth", () => {
    test("returns the player with more health", () => {
      expect(getWinnerByHealth(80, 70)).toBe(PARTICIPANTS.PLAYER);
    });

    test("returns the computer with more health", () => {
      expect(getWinnerByHealth(70, 80)).toBe(PARTICIPANTS.COMPUTER);
    });

    test("returns draw for equal health", () => {
      expect(getWinnerByHealth(70, 70)).toBe("draw");
    });
  });

  describe("getCheckmateWinner", () => {
    test.each([
      [5, 0, 5],
      [0, 5, 5],
    ])(
      "returns null when the lead equals matches remaining",
      (playerScore, computerScore, matchesRemaining) => {
        expect(
          getCheckmateWinner(playerScore, computerScore, matchesRemaining),
        ).toBeNull();
      },
    );

    test.each([
      [6, 0, 5, PARTICIPANTS.PLAYER],
      [0, 6, 5, PARTICIPANTS.COMPUTER],
    ] as const)(
      "returns the leader when the lead exceeds matches remaining",
      (playerScore, computerScore, matchesRemaining, winner) => {
        expect(
          getCheckmateWinner(playerScore, computerScore, matchesRemaining),
        ).toBe(winner);
      },
    );

    test("returns null for equal scores", () => {
      expect(getCheckmateWinner(5, 5, 0)).toBeNull();
    });
  });

  describe("getGlowState", () => {
    test("does not glow when the lead is less than half the matches remaining", () => {
      expect(getGlowState(9, 0, 19)).toEqual({
        player: "none",
        computer: "none",
        intensity: 0,
      });
    });

    test("glows once the lead exceeds half the matches remaining", () => {
      const state = getGlowState(10, 0, 19);
      expect(state).toMatchObject({ player: "leader", computer: "danger" });
      expect(state.intensity).toBeCloseTo(1 / 19);
    });

    test.each([
      [19, 0, "player"],
      [20, 0, "player"],
      [0, 19, "computer"],
      [0, 20, "computer"],
    ] as const)(
      "caps intensity at one for scores %s-%s",
      (playerScore, computerScore, leader) => {
        expect(getGlowState(playerScore, computerScore, 19)).toEqual({
          player: leader === "player" ? "leader" : "danger",
          computer: leader === "computer" ? "leader" : "danger",
          intensity: 1,
        });
      },
    );

    test("does not glow for tied scores", () => {
      expect(getGlowState(7, 7, 19)).toEqual({
        player: "none",
        computer: "none",
        intensity: 0,
      });
    });
  });
});
