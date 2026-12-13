/**
 * @jest-environment jsdom
 */
import { LocalStorageGameStorage } from "./LocalStorageGameStorage";
import { PARTICIPANTS } from "../utils/dataUtils";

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

  test("warns and returns defaults when localStorage reads throw", () => {
    jest.spyOn(localStorage, "getItem").mockImplementation(() => {
      throw new Error("storage blocked");
    });

    expect(storage.getScore(PARTICIPANTS.PLAYER)).toBe(0);
    expect(storage.getTaraCount(PARTICIPANTS.PLAYER)).toBe(0);
    expect(storage.getMostCommonMove(PARTICIPANTS.PLAYER)).toBeNull();
    expect(storage.getMoveCounts(PARTICIPANTS.PLAYER)).toEqual({
      rock: 0,
      paper: 0,
      scissors: 0,
    });
    expect(storage.getGlobalMatchNumber()).toBeNull();
    expect(storage.getMatch()).toBeNull();
    expect(storage.getThemePreference()).toBeNull();
    expect(warn).toHaveBeenCalledTimes(7);
  });
});
