import { MatchState } from "./MatchState";
import {
  DEFAULT_MATCH,
  DEFAULT_MATCH_NUMBER,
  INITIAL_HEALTH,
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
