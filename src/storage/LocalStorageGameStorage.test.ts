import { LocalStorageGameStorage } from "./LocalStorageGameStorage";
import {
  DEFAULT_MATCH,
  MATCH_LIMIT_OPTIONS,
  MOVES,
  PARTICIPANTS,
} from "../utils/dataUtils";
import type { IComputerBrain } from "../utils/computer/IComputerBrain";
import { Model } from "../model/Model";

const computer: IComputerBrain = {
  calculateNextMove: () => MOVES.ROCK,
};

describe("LocalStorageGameStorage", () => {
  let storage: LocalStorageGameStorage;
  let warn: jest.SpyInstance;

  beforeEach(() => {
    localStorage.clear();
    storage = new LocalStorageGameStorage();
    warn = jest.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    warn.mockRestore();
    jest.restoreAllMocks();
    localStorage.clear();
  });

  test("returns defaults for corrupted numeric values", () => {
    localStorage.setItem("playerScore", "not-a-number");
    localStorage.setItem("playerTaraCount", "Infinity");
    localStorage.setItem("globalMatchNumber", "");

    expect(storage.getScore(PARTICIPANTS.PLAYER)).toBe(0);
    expect(storage.getTaraCount(PARTICIPANTS.PLAYER)).toBe(0);
    expect(storage.getGlobalMatchNumber()).toBeNull();
  });

  test("returns null for malformed or non-numeric match data", () => {
    localStorage.setItem(
      "currentMatch",
      JSON.stringify({
        matchRoundNumber: 1,
        playerHealth: "100",
        computerHealth: 100,
      }),
    );

    expect(storage.getMatch()).toBeNull();
    expect(warn).toHaveBeenCalled();
  });

  test.each(MATCH_LIMIT_OPTIONS)("round-trips match limit %s", (matchLimit) => {
    storage.setMatchLimit(matchLimit);

    expect(storage.getMatchLimit()).toBe(matchLimit);
  });

  test.each(["", "9.5", "10", "Infinity", "invalid"])(
    "returns null for invalid match limit %s",
    (matchLimit) => {
      localStorage.setItem("matchLimit", matchLimit);

      expect(storage.getMatchLimit()).toBeNull();
    },
  );

  test("keeps the match limit when the game data is reset", () => {
    storage.setMatchLimit(9);
    const model = new Model(storage, computer);
    model.setMatch({ ...DEFAULT_MATCH });

    model.resetGame();

    expect(storage.getMatchLimit()).toBe(9);
  });

  test("decimal move counts survive a save and load", () => {
    storage.setMoveCounts(PARTICIPANTS.PLAYER, {
      rock: 2.1,
      paper: 0.75,
      scissors: 1.25,
    });

    expect(localStorage.getItem("playerMoveCounts")).not.toBeNull();
    expect(storage.getMoveCounts(PARTICIPANTS.PLAYER)).toEqual({
      rock: 2.1,
      paper: 0.75,
      scissors: 1.25,
    });
  });

  test("warns and returns defaults when localStorage reads throw", () => {
    const getItem = jest
      .spyOn(localStorage, "getItem")
      .mockImplementation(() => {
        throw new Error("storage blocked");
      });

    expect(storage.getScore(PARTICIPANTS.PLAYER)).toBe(0);
    expect(storage.getTaraCount(PARTICIPANTS.PLAYER)).toBe(0);
    expect(storage.getMoveCounts(PARTICIPANTS.PLAYER)).toEqual({
      rock: 0,
      paper: 0,
      scissors: 0,
    });
    expect(storage.getGlobalMatchNumber()).toBeNull();
    expect(storage.getMatch()).toBeNull();
    expect(storage.getThemePreference()).toBeNull();
    expect(warn).toHaveBeenCalledTimes(6);
    getItem.mockRestore();
  });
});
