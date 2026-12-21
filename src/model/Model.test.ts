import { Model } from "./Model";
import {
  DAMAGE_PER_LOSS,
  DAMAGE_PER_TIE,
  DEFAULT_MATCH,
  DEFAULT_MATCH_NUMBER,
  GAME_OUTCOME,
  INITIAL_HEALTH,
  DEFAULT_MATCH_LIMIT,
  MOVES,
  PARTICIPANTS,
} from "../utils/dataUtils";
import { IComputerBrain } from "../utils/computer/IComputerBrain";
import { createMockGameStorage } from "../test/mockGameStorage";

function createMockComputerBrain(): IComputerBrain {
  return {
    calculateNextMove: jest.fn().mockReturnValue(MOVES.ROCK),
  };
}

describe("Model facade", () => {
  beforeEach(() => localStorage.clear());

  afterEach(() => localStorage.clear());

  test("defaults to the maximum match limit when no setting is stored", () => {
    const model = new Model(createMockGameStorage(), createMockComputerBrain());

    expect(model.getMatchLimit()).toBe(DEFAULT_MATCH_LIMIT);
  });

  test("loads collaborator data from storage through the public API", () => {
    const storage = createMockGameStorage();
    storage.getScore.mockImplementation((participant) =>
      participant === PARTICIPANTS.PLAYER ? 4 : 2,
    );
    storage.getTaraCount.mockImplementation((participant) =>
      participant === PARTICIPANTS.PLAYER ? 3 : 1,
    );
    storage.getMatch.mockReturnValue({
      ...DEFAULT_MATCH,
      matchRoundNumber: 5,
      playerHealth: 70,
    });
    storage.getGlobalMatchNumber.mockReturnValue(8);
    const model = new Model(storage, createMockComputerBrain());

    expect(model.getPlayerScore()).toBe(4);
    expect(model.getComputerScore()).toBe(2);
    expect(model.getPlayerTaraCount()).toBe(3);
    expect(model.getComputerTaraCount()).toBe(1);
    expect(model.getPlayerMove()).toBeNull();
    expect(model.getRoundNumber()).toBe(5);
    expect(model.getMatchNumber()).toBe(8);
    expect(model.getHealth(PARTICIPANTS.PLAYER)).toBe(70);
  });

  test("getCalculatedComputerMove delegates to the injected computer brain", () => {
    const storage = createMockGameStorage();
    storage.getScore.mockImplementation((participant) =>
      participant === PARTICIPANTS.PLAYER ? 4 : 2,
    );
    storage.getTaraCount.mockImplementation((participant) =>
      participant === PARTICIPANTS.PLAYER ? 3 : 1,
    );
    const computer: IComputerBrain = {
      calculateNextMove: jest.fn().mockReturnValue(MOVES.PAPER),
    };
    const model = new Model(storage, computer);

    expect(model.getCalculatedComputerMove()).toBe(MOVES.PAPER);
    expect(computer.calculateNextMove).toHaveBeenCalledTimes(1);
    expect(computer.calculateNextMove).toHaveBeenCalledWith({
      scores: { player: 4, computer: 2 },
      taras: { player: 3, computer: 1 },
      mostCommonMove: { player: null, computer: null },
    });
  });

  test("delegates score, move, and match operations to collaborators", () => {
    const storage = createMockGameStorage();
    storage.getScore.mockImplementation((participant) =>
      participant === PARTICIPANTS.PLAYER ? 2 : 1,
    );
    const model = new Model(storage, createMockComputerBrain());

    model.incrementWinnerScore(PARTICIPANTS.PLAYER);
    model.registerComputerMove(MOVES.SCISSORS);
    model.registerPlayerMove(MOVES.ROCK);
    model.setMatch({ ...DEFAULT_MATCH, matchRoundNumber: 3 });

    expect(model.getPlayerScore()).toBe(3);
    expect(model.determineGameOutcome()).toBe(GAME_OUTCOME.PLAYER_WIN);
    expect(model.getComputerMove()).toBe(MOVES.SCISSORS);
    expect(model.getRoundNumber()).toBe(3);
    expect(storage.setScore).toHaveBeenLastCalledWith(PARTICIPANTS.PLAYER, 3);
    expect(storage.setMoveCounts).toHaveBeenCalledWith(PARTICIPANTS.PLAYER, {
      rock: 1,
      paper: 0,
      scissors: 0,
    });
    expect(storage.setMatch).toHaveBeenCalledWith(
      expect.objectContaining({ matchRoundNumber: 3 }),
    );
  });

  describe("getGameEndReason", () => {
    function createModelAtMatch(
      matchNumber: number,
      playerScore: number,
      computerScore: number,
      matchLimit = DEFAULT_MATCH_LIMIT,
    ): Model {
      const storage = createMockGameStorage();
      storage.getGlobalMatchNumber.mockReturnValue(matchNumber);
      storage.getScore.mockImplementation((participant) =>
        participant === PARTICIPANTS.PLAYER ? playerScore : computerScore,
      );
      storage.getMatchLimit.mockReturnValue(matchLimit);
      return new Model(storage, createMockComputerBrain());
    }

    test("prioritizes the match limit over checkmate", () => {
      const model = createModelAtMatch(9, 9, 0, 9);

      expect(model.getGameEndReason()).toEqual({ reason: "matchLimit" });
    });

    test("uses the configured limit to detect checkmate", () => {
      const model = createModelAtMatch(5, 5, 0, 9);

      expect(model.getGameEndReason()).toEqual({
        reason: "checkmate",
        winner: PARTICIPANTS.PLAYER,
      });
    });

    test("returns checkmate for the player when the lead is insurmountable", () => {
      const model = createModelAtMatch(50, 50, 0);

      expect(model.getGameEndReason()).toEqual({
        reason: "checkmate",
        winner: PARTICIPANTS.PLAYER,
      });
    });

    test("returns null when the lead equals matches remaining", () => {
      const model = createModelAtMatch(50, 49, 0);

      expect(model.getGameEndReason()).toBeNull();
    });

    test("returns checkmate after a drawn match uses the final catch-up chance", () => {
      const model = createModelAtMatch(50, 49, 0);
      expect(model.getGameEndReason()).toBeNull();

      model.incrementMatchNumber();

      expect(model.getGameEndReason()).toEqual({
        reason: "checkmate",
        winner: PARTICIPANTS.PLAYER,
      });
    });
  });

  describe("getGlowState", () => {
    test("uses the configured match limit to calculate remaining matches", () => {
      const storage = createMockGameStorage();
      storage.getGlobalMatchNumber.mockReturnValue(5);
      storage.getScore.mockImplementation((participant) =>
        participant === PARTICIPANTS.PLAYER ? 5 : 0,
      );
      storage.getMatchLimit.mockReturnValue(9);

      expect(
        new Model(storage, createMockComputerBrain()).getGlowState(),
      ).toEqual({
        player: "leader",
        computer: "danger",
        intensity: 1,
      });
    });

    test("uses the current match as one of the remaining matches", () => {
      const createModelWithPlayerScore = (playerScore: number): Model => {
        const storage = createMockGameStorage();
        storage.getGlobalMatchNumber.mockReturnValue(81);
        storage.getScore.mockImplementation((participant) =>
          participant === PARTICIPANTS.PLAYER ? playerScore : 0,
        );
        return new Model(storage, createMockComputerBrain());
      };

      const glowState = createModelWithPlayerScore(10).getGlowState();
      expect(glowState).toMatchObject({
        player: "leader",
        computer: "danger",
      });
      expect(glowState.intensity).toBeCloseTo(1 / 19);

      expect(createModelWithPlayerScore(9).getGlowState()).toEqual({
        player: "none",
        computer: "none",
        intensity: 0,
      });
    });
  });

  describe("evaluateRound", () => {
    test("rejects a round when either move is missing", () => {
      const model = new Model(
        createMockGameStorage(),
        createMockComputerBrain(),
      );
      model.registerPlayerMove(MOVES.ROCK);
      expect(() => model.evaluateRound()).toThrow(
        "Cannot evaluate round with missing moves.",
      );
    });

    test("calculates and applies a winner's damage without changing scores", () => {
      const model = new Model(
        createMockGameStorage(),
        createMockComputerBrain(),
      );
      model.setMatch({ ...DEFAULT_MATCH });
      model.registerPlayerMove(MOVES.ROCK);
      model.registerComputerMove(MOVES.SCISSORS);

      expect(model.evaluateRound()).toEqual({
        winner: PARTICIPANTS.PLAYER,
        damageCalculated: DAMAGE_PER_LOSS,
        isDoubleKO: false,
      });
      expect(model.getHealth(PARTICIPANTS.COMPUTER)).toBe(
        INITIAL_HEALTH - DAMAGE_PER_LOSS,
      );
      expect(model.getPlayerScore()).toBe(0);
      expect(model.getComputerScore()).toBe(0);
    });

    test("applies tie damage to both participants and reports a double KO", () => {
      const model = new Model(
        createMockGameStorage(),
        createMockComputerBrain(),
      );
      model.setMatch({
        ...DEFAULT_MATCH,
        playerHealth: DAMAGE_PER_TIE,
        computerHealth: DAMAGE_PER_TIE,
      });
      model.registerPlayerMove(MOVES.PAPER);
      model.registerComputerMove(MOVES.PAPER);

      expect(model.evaluateRound()).toEqual({
        winner: "tie",
        damageCalculated: DAMAGE_PER_TIE,
        isDoubleKO: true,
      });
      expect(model.getHealth(PARTICIPANTS.PLAYER)).toBe(0);
      expect(model.getHealth(PARTICIPANTS.COMPUTER)).toBe(0);
    });

    test("falls back to rock when Tara is unavailable", () => {
      const model = new Model(
        createMockGameStorage(),
        createMockComputerBrain(),
      );
      model.registerPlayerMove(MOVES.TARA);
      model.registerComputerMove(MOVES.TARA);

      expect(model.evaluateRound().winner).toBe("tie");
      expect(model.getPlayerMove()).toBe(MOVES.ROCK);
      expect(model.getComputerMove()).toBe(MOVES.ROCK);
    });

    test("consumes Tara on use and grants it for a standard-move win", () => {
      const storage = createMockGameStorage();
      storage.getTaraCount.mockImplementation((participant) =>
        participant === PARTICIPANTS.PLAYER ? 1 : 0,
      );
      const model = new Model(storage, createMockComputerBrain());
      model.registerPlayerMove(MOVES.TARA);
      model.registerComputerMove(MOVES.ROCK);

      model.evaluateRound();

      expect(model.getPlayerTaraCount()).toBe(0);

      model.registerPlayerMove(MOVES.ROCK);
      model.registerComputerMove(MOVES.SCISSORS);
      model.evaluateRound();

      expect(model.getPlayerTaraCount()).toBe(1);
    });
  });

  test("reset contract clears resettable data and never touches theme storage", () => {
    const storage = createMockGameStorage();
    storage.getGlobalMatchNumber.mockReturnValue(null);
    storage.getTaraCount.mockImplementation((participant) =>
      participant === PARTICIPANTS.COMPUTER ? 2 : 0,
    );
    storage.getScore.mockImplementation((participant) =>
      participant === PARTICIPANTS.PLAYER ? 2 : 0,
    );
    const model = new Model(storage, createMockComputerBrain());
    expect(model.hasDataToReset()).toBe(true);

    model.registerPlayerMove(MOVES.ROCK);
    model.setMatch({ ...DEFAULT_MATCH, matchRoundNumber: 4 });
    model.incrementMatchNumber();
    expect(model.hasDataToReset()).toBe(true);

    model.resetGame();

    expect(model.getPlayerScore()).toBe(0);
    expect(model.getComputerTaraCount()).toBe(0);
    expect(model.getPlayerMostCommonMove()).toBeNull();
    expect(model.getPlayerMove()).toBeNull();
    expect(model.getMatchNumber()).toBe(DEFAULT_MATCH_NUMBER);
    expect(model.getHealth(PARTICIPANTS.PLAYER)).toBe(INITIAL_HEALTH);
    expect(model.hasDataToReset()).toBe(false);
    expect(storage.removeScore).toHaveBeenCalledWith(PARTICIPANTS.PLAYER);
    expect(storage.removeTaraCount).toHaveBeenCalledWith(PARTICIPANTS.COMPUTER);
    expect(storage.removeMoveCounts).toHaveBeenCalledWith(PARTICIPANTS.PLAYER);
    expect(storage.setMatch).toHaveBeenLastCalledWith(null);
    expect(storage.setThemePreference).not.toHaveBeenCalled();
  });

  test("locks match limit changes while there is game data and unlocks after reset", () => {
    const storage = createMockGameStorage();
    storage.getGlobalMatchNumber.mockReturnValue(1);
    const model = new Model(storage, createMockComputerBrain());

    expect(model.isMatchLimitLocked()).toBe(true);
    model.setMatchLimit(9);
    expect(model.getMatchLimit()).toBe(DEFAULT_MATCH_LIMIT);
    expect(storage.setMatchLimit).not.toHaveBeenCalled();

    model.resetGame();

    expect(model.isMatchLimitLocked()).toBe(false);
    model.setMatchLimit(9);
    expect(model.getMatchLimit()).toBe(9);
    expect(storage.setMatchLimit).toHaveBeenCalledWith(9);
  });

  test.each([
    [80, 70, PARTICIPANTS.PLAYER],
    [70, 80, PARTICIPANTS.COMPUTER],
    [70, 70, "draw"],
  ] as const)(
    "forceMatchWinner resolves health %s vs %s to %s",
    (playerHealth, computerHealth, expectedWinner) => {
      const model = new Model(
        createMockGameStorage(),
        createMockComputerBrain(),
      );
      model.setMatch({
        ...DEFAULT_MATCH,
        playerHealth,
        computerHealth,
      });
      expect(model.forceMatchWinner()).toBe(expectedWinner);
    },
  );
});
