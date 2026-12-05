import { IGameStorage, ThemePreference } from "../storage/IGameStorage";
import {
  MoveCount,
  Participant,
  StandardMove,
} from "../utils/dataObjectUtils";

export function createMockGameStorage(): jest.Mocked<IGameStorage> {
  return {
    getScore: jest.fn((participant: Participant) =>
      parseInt(localStorage.getItem(`${participant}Score`) || "0", 10),
    ),
    setScore: jest.fn(),
    removeScore: jest.fn(),
    getTaraCount: jest.fn((participant: Participant) =>
      parseInt(
        localStorage.getItem(`${participant}TaraCount`) || "0",
        10,
      ),
    ),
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
        localStorage.setItem(
          `${participant}MoveCounts`,
          JSON.stringify(moveCounts),
        );
      },
    ),
    removeMoveCounts: jest.fn((participant: Participant) => {
      localStorage.removeItem(`${participant}MoveCounts`);
    }),
    getMatch: jest.fn(() => null),
    getThemePreference: jest.fn(() => {
      const preference = localStorage.getItem("themePreference");
      return preference === "light" ||
        preference === "dark" ||
        preference === "system"
        ? (preference as ThemePreference)
        : null;
    }),
    setMatch: jest.fn(),
    setThemePreference: jest.fn((preference: ThemePreference) => {
      localStorage.setItem("themePreference", preference);
    }),
    getGlobalMatchNumber: jest.fn(() => 1),
    setGlobalMatchNumber: jest.fn(),
    removeGlobalMatchNumber: jest.fn(),
  };
}
