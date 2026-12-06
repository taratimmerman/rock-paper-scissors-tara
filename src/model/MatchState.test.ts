import { MatchState } from "./MatchState";
import {
  DEFAULT_MATCH,
  DEFAULT_MATCH_NUMBER,
  INITIAL_HEALTH,
  PARTICIPANTS,
} from "../utils/dataUtils";
import { Match } from "../utils/dataObjectUtils";
import { LocalStorageGameStorage } from "../storage/LocalStorageGameStorage";
import { createMockGameStorage } from "../test/mockGameStorage";
import { createInitialGameState } from "./createInitialGameState";

describe("MatchState", () => {
  let state: ReturnType<typeof createInitialGameState>;
  let gameStorage: ReturnType<typeof createMockGameStorage>;
  let matchState: MatchState;

  beforeEach(() => {
    localStorage.clear();
    state = createInitialGameState();
    gameStorage = createMockGameStorage();
    matchState = new MatchState(state, gameStorage);
  });

  describe("Round Number", () => {
    test("defaults to round 1 when no match is loaded", () => {
      expect(matchState.getRoundNumber()).toBe(1);
    });

    test("sets and increases the round number in state and storage", () => {
      gameStorage.getMatch.mockReturnValue({
        matchRoundNumber: 1,
        playerHealth: INITIAL_HEALTH,
        computerHealth: INITIAL_HEALTH,
      });
      matchState = new MatchState(state, gameStorage);

      matchState.setRoundNumber(3);

      expect(matchState.getRoundNumber()).toBe(3);
      expect(gameStorage.setMatch).toHaveBeenLastCalledWith(
        expect.objectContaining({ matchRoundNumber: 3 }),
      );

      matchState.increaseRoundNumber();

      expect(matchState.getRoundNumber()).toBe(4);
      expect(gameStorage.setMatch).toHaveBeenLastCalledWith(
        expect.objectContaining({ matchRoundNumber: 4 }),
      );
    });

    test("does not persist a round number without a current match", () => {
      matchState.setRoundNumber(3);

      expect(matchState.getRoundNumber()).toBe(1);
      expect(gameStorage.setMatch).not.toHaveBeenCalled();
    });
  });

  describe("setDefaultMatchData", () => {
    test("creates a fresh default match when no match is active", () => {
      matchState.setDefaultMatchData();

      expect(matchState.getMatch()).toEqual(DEFAULT_MATCH);
      expect(matchState.getMatch()).not.toBe(DEFAULT_MATCH);
      expect(gameStorage.setMatch).toHaveBeenCalledWith(DEFAULT_MATCH);
    });

    test("preserves the match when a match is active", () => {
      const activeMatch: Match = {
        matchRoundNumber: 16,
        playerHealth: INITIAL_HEALTH,
        computerHealth: 50,
      };
      matchState.setMatch(activeMatch);

      matchState.setDefaultMatchData();

      expect(matchState.getMatch()).toEqual(activeMatch);
      expect(gameStorage.setMatch).toHaveBeenCalledTimes(1);
      expect(gameStorage.setMatch).toHaveBeenCalledWith(activeMatch);
    });
  });

  describe("isMatchActive", () => {
    test("uses in-memory state as its source of truth", () => {
      expect(matchState.isMatchActive()).toBe(false);
      matchState.setMatch({ ...DEFAULT_MATCH });
      expect(matchState.isMatchActive()).toBe(true);
    });

    test("does not let storage disagree with in-memory state", () => {
      gameStorage.getMatch.mockReturnValue({ ...DEFAULT_MATCH });
      matchState.setMatch(null);
      expect(matchState.isMatchActive()).toBe(false);

      matchState.setMatch({ ...DEFAULT_MATCH });
      gameStorage.getMatch.mockReturnValue(null);
      expect(matchState.isMatchActive()).toBe(true);
    });
  });

  describe("Health", () => {
    test("returns initial health without a match and stored health when active", () => {
      expect(matchState.getHealth(PARTICIPANTS.PLAYER)).toBe(INITIAL_HEALTH);

      matchState.setMatch({
        ...DEFAULT_MATCH,
        playerHealth: 45,
        computerHealth: 60,
      });

      expect(matchState.getHealth(PARTICIPANTS.PLAYER)).toBe(45);
      expect(matchState.getHealth(PARTICIPANTS.COMPUTER)).toBe(60);
    });

    test("decrements health through setMatch and clamps it at zero", () => {
      matchState.setMatch({
        ...DEFAULT_MATCH,
        playerHealth: 20,
      });

      expect(matchState.decrementHealth(PARTICIPANTS.PLAYER, 15)).toBe(true);
      expect(matchState.getHealth(PARTICIPANTS.PLAYER)).toBe(5);
      expect(gameStorage.setMatch).toHaveBeenLastCalledWith({
        ...DEFAULT_MATCH,
        playerHealth: 5,
      });

      expect(matchState.decrementHealth(PARTICIPANTS.PLAYER, 10)).toBe(true);
      expect(matchState.getHealth(PARTICIPANTS.PLAYER)).toBe(0);
    });

    test("does not decrement health or persist without an active match", () => {
      expect(matchState.decrementHealth(PARTICIPANTS.PLAYER, 10)).toBe(false);
      expect(gameStorage.setMatch).not.toHaveBeenCalled();
    });

    test("identifies defeat and simultaneous defeat", () => {
      matchState.setMatch({
        ...DEFAULT_MATCH,
        playerHealth: 0,
      });

      expect(matchState.isDefeated(PARTICIPANTS.PLAYER)).toBe(true);
      expect(matchState.isDefeated(PARTICIPANTS.COMPUTER)).toBe(false);
      expect(matchState.isDoubleKO()).toBe(false);

      matchState.setMatch({
        ...DEFAULT_MATCH,
        playerHealth: 0,
        computerHealth: 0,
      });

      expect(matchState.isDoubleKO()).toBe(true);
    });
  });

  describe("isMatchOver", () => {
    test("returns true when either participant is defeated", () => {
      matchState.setMatch({
        ...DEFAULT_MATCH,
        playerHealth: 0,
      });

      expect(matchState.isMatchOver()).toBe(true);
    });

    test("returns false when health is positive or no match is active", () => {
      matchState.setMatch({ ...DEFAULT_MATCH });
      expect(matchState.isMatchOver()).toBe(false);

      matchState.setMatch(null);
      expect(matchState.isMatchOver()).toBe(false);
    });
  });

  describe("getMatchWinner", () => {
    test("returns the other participant when one participant is defeated", () => {
      matchState.setMatch({
        ...DEFAULT_MATCH,
        playerHealth: 0,
      });

      expect(matchState.getMatchWinner()).toBe(PARTICIPANTS.COMPUTER);

      matchState.setMatch({
        ...DEFAULT_MATCH,
        computerHealth: 0,
      });

      expect(matchState.getMatchWinner()).toBe(PARTICIPANTS.PLAYER);
    });

    test("returns a draw for a double KO or an ongoing match", () => {
      matchState.setMatch({
        ...DEFAULT_MATCH,
        playerHealth: 0,
        computerHealth: 0,
      });
      expect(matchState.getMatchWinner()).toBe("draw");

      matchState.setMatch({ ...DEFAULT_MATCH });
      expect(matchState.getMatchWinner()).toBe("draw");
    });
  });

  describe("match number persistence", () => {
    test("loads, sets, increments, and clears the persisted match number", () => {
      const storage = new LocalStorageGameStorage();
      const initialState = createInitialGameState();
      let currentMatchState = new MatchState(initialState, storage);
      expect(currentMatchState.getMatchNumber()).toBe(DEFAULT_MATCH_NUMBER);

      currentMatchState.setMatchNumber(5);
      currentMatchState = new MatchState(createInitialGameState(), storage);
      expect(currentMatchState.getMatchNumber()).toBe(5);

      currentMatchState.incrementMatchNumber();
      currentMatchState = new MatchState(createInitialGameState(), storage);
      expect(currentMatchState.getMatchNumber()).toBe(6);

      currentMatchState.setMatchNumber(null);
      currentMatchState = new MatchState(createInitialGameState(), storage);
      expect(currentMatchState.getMatchNumber()).toBe(DEFAULT_MATCH_NUMBER);
    });
  });

  describe("constructor", () => {
    test("loads the current match and match number into the root state", () => {
      const existingMatch: Match = {
        matchRoundNumber: 3,
        playerHealth: 50,
        computerHealth: 100,
      };
      gameStorage.getMatch.mockReturnValue(existingMatch);
      gameStorage.getGlobalMatchNumber.mockReturnValue(5);

      matchState = new MatchState(state, gameStorage);

      expect(state.currentMatch).toEqual(existingMatch);
      expect(state.globalMatchNumber).toBe(5);
    });

    test("loads the match number when there is no active match", () => {
      gameStorage.getGlobalMatchNumber.mockReturnValue(42);

      matchState = new MatchState(state, gameStorage);

      expect(state.currentMatch).toBeNull();
      expect(state.globalMatchNumber).toBe(42);
    });

    test("preserves null match data when storage is empty", () => {
      gameStorage.getGlobalMatchNumber.mockReturnValue(null);
      gameStorage.getMatch.mockReturnValue(null);

      matchState = new MatchState(state, gameStorage);

      expect(state.currentMatch).toBeNull();
      expect(state.globalMatchNumber).toBeNull();
    });
  });

  test("reset clears match data and hasData reports the resettable state", () => {
    matchState.setMatch({ ...DEFAULT_MATCH });
    matchState.setMatchNumber(3);
    expect(matchState.hasData()).toBe(true);

    matchState.reset();

    expect(matchState.getMatch()).toBeNull();
    expect(matchState.getMatchNumber()).toBe(DEFAULT_MATCH_NUMBER);
    expect(matchState.hasData()).toBe(false);
    expect(gameStorage.setMatch).toHaveBeenLastCalledWith(null);
    expect(gameStorage.setGlobalMatchNumber).toHaveBeenLastCalledWith(null);
  });
});
