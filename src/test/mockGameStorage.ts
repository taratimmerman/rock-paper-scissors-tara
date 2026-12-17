import type { IGameStorage } from "../storage/IGameStorage";
import type {
  MoveCount,
  Participant,
  ThemePreference,
} from "../utils/dataObjectUtils";
import { MATCH_LIMIT_OPTIONS } from "../utils/dataUtils";
import type { MatchLimit } from "../utils/dataUtils";

export function createMockGameStorage(): jest.Mocked<IGameStorage> {
  return {
    getScore: jest.fn((participant: Participant) =>
      parseInt(localStorage.getItem(`${participant}Score`) || "0", 10),
    ),
    setScore: jest.fn(),
    removeScore: jest.fn(),
    getTaraCount: jest.fn((participant: Participant) =>
      parseInt(localStorage.getItem(`${participant}TaraCount`) || "0", 10),
    ),
    setTaraCount: jest.fn(),
    removeTaraCount: jest.fn(),
    getMoveCounts: jest.fn((participant: Participant) => {
      const raw = localStorage.getItem(`${participant}MoveCounts`);
      const parsed = raw ? (JSON.parse(raw) as MoveCount) : null;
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
    getMatchLimit: jest.fn(() => {
      const matchLimit = localStorage.getItem("matchLimit");
      return (
        MATCH_LIMIT_OPTIONS.find(
          (option) => option.toString() === matchLimit,
        ) ?? null
      );
    }),
    setMatch: jest.fn(),
    setThemePreference: jest.fn((preference: ThemePreference) => {
      localStorage.setItem("themePreference", preference);
    }),
    setMatchLimit: jest.fn((matchLimit: MatchLimit) => {
      localStorage.setItem("matchLimit", matchLimit.toString());
    }),
    getGlobalMatchNumber: jest.fn(() => 1),
    setGlobalMatchNumber: jest.fn(),
  };
}
