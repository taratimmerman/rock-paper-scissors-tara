import type { IGameStorage } from "./IGameStorage";
import type { ThemePreference } from "../utils/dataObjectUtils";
import type {
  Match,
  MoveCount,
  Participant,
  StandardMove,
} from "../utils/dataObjectUtils";
import { MOVES, STANDARD_MOVE_NAMES } from "../utils/dataUtils";

const KEY_SUFFIX_SCORE = "Score";
const KEY_SUFFIX_TARA_COUNT = "TaraCount";
const KEY_SUFFIX_MOST_COMMON_MOVE = "MostCommonMove";
const KEY_SUFFIX_MOVE_COUNTS = "MoveCounts";

const KEY_GLOBAL_MATCH_NUMBER = "globalMatchNumber";
const KEY_CURRENT_MATCH = "currentMatch";
const KEY_THEME_PREFERENCE = "themePreference";

const DEFAULT_NUMERIC_VALUE = 0;

const DEFAULT_MOVE_COUNTS: MoveCount = {
  [MOVES.ROCK]: 0,
  [MOVES.PAPER]: 0,
  [MOVES.SCISSORS]: 0,
};

/**
 * Implementation of IGameStorage using browser's localStorage.
 */
export class LocalStorageGameStorage implements IGameStorage {
  private formatKey(participant: Participant, suffix: string): string {
    return `${participant}${suffix}`;
  }

  private safelySetItem(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      console.warn(`LocalStorage Error: Failed to save "${key}".`, e);
    }
  }

  private safelyGetItem(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      console.warn(`LocalStorage Error: Failed to read "${key}".`, e);
      return null;
    }
  }

  private parseFiniteNumber(value: string | null): number | null {
    if (value === null || value.trim() === "") return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  private isMatch(value: unknown): value is Match {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      return false;
    }

    const match = value as Record<string, unknown>;
    return (
      typeof match.matchRoundNumber === "number" &&
      Number.isFinite(match.matchRoundNumber) &&
      typeof match.playerHealth === "number" &&
      Number.isFinite(match.playerHealth) &&
      typeof match.computerHealth === "number" &&
      Number.isFinite(match.computerHealth)
    );
  }

  // ===== Getters =====

  getScore(participant: Participant): number {
    const key = this.formatKey(participant, KEY_SUFFIX_SCORE);
    return (
      this.parseFiniteNumber(this.safelyGetItem(key)) ?? DEFAULT_NUMERIC_VALUE
    );
  }

  getTaraCount(participant: Participant): number {
    const key = this.formatKey(participant, KEY_SUFFIX_TARA_COUNT);
    return (
      this.parseFiniteNumber(this.safelyGetItem(key)) ?? DEFAULT_NUMERIC_VALUE
    );
  }

  getMostCommonMove(participant: Participant): StandardMove | null {
    const key = this.formatKey(participant, KEY_SUFFIX_MOST_COMMON_MOVE);
    const move = this.safelyGetItem(key);
    return move && STANDARD_MOVE_NAMES.includes(move as StandardMove)
      ? (move as StandardMove)
      : null;
  }

  getMoveCounts(participant: Participant): MoveCount {
    const key = this.formatKey(participant, KEY_SUFFIX_MOVE_COUNTS);
    try {
      const raw = this.safelyGetItem(key);
      if (!raw) {
        return { ...DEFAULT_MOVE_COUNTS };
      }

      const parsed = JSON.parse(raw) as MoveCount;
      return {
        rock: parsed.rock ?? 0,
        paper: parsed.paper ?? 0,
        scissors: parsed.scissors ?? 0,
      };
    } catch (e) {
      console.warn(`LocalStorage Error: Failed to parse "${key}".`, e);
      return { ...DEFAULT_MOVE_COUNTS };
    }
  }

  getGlobalMatchNumber(): number | null {
    return this.parseFiniteNumber(this.safelyGetItem(KEY_GLOBAL_MATCH_NUMBER));
  }

  getMatch(): Match | null {
    const raw = this.safelyGetItem(KEY_CURRENT_MATCH);
    if (!raw) return null;

    try {
      const parsed: unknown = JSON.parse(raw);
      if (this.isMatch(parsed)) return parsed;
      console.warn(`LocalStorage Error: Invalid currentMatch data.`);
      return null;
    } catch (e) {
      console.warn(`LocalStorage Error: Failed to parse currentMatch.`, e);
      return null;
    }
  }

  getThemePreference(): ThemePreference | null {
    const stored = this.safelyGetItem(KEY_THEME_PREFERENCE);
    return stored === "light" || stored === "dark" || stored === "system"
      ? stored
      : null;
  }

  // ===== Setters =====

  setScore(participant: Participant, score: number): void {
    const key = this.formatKey(participant, KEY_SUFFIX_SCORE);
    this.safelySetItem(key, score.toString());
  }

  setTaraCount(participant: Participant, count: number): void {
    const key = this.formatKey(participant, KEY_SUFFIX_TARA_COUNT);
    this.safelySetItem(key, count.toString());
  }

  setMostCommonMove(participant: Participant, move: StandardMove | null): void {
    const key = this.formatKey(participant, KEY_SUFFIX_MOST_COMMON_MOVE);
    if (move) {
      this.safelySetItem(key, move);
    } else {
      localStorage.removeItem(key);
    }
  }

  setMoveCounts(participant: Participant, moveCounts: MoveCount): void {
    const key = this.formatKey(participant, KEY_SUFFIX_MOVE_COUNTS);
    this.safelySetItem(key, JSON.stringify(moveCounts));
  }

  setGlobalMatchNumber(matchNumber: number | null): void {
    if (matchNumber) {
      this.safelySetItem(KEY_GLOBAL_MATCH_NUMBER, matchNumber.toString());
    } else {
      localStorage.removeItem(KEY_GLOBAL_MATCH_NUMBER);
    }
  }

  setMatch(match: Match | null): void {
    if (match) {
      this.safelySetItem(KEY_CURRENT_MATCH, JSON.stringify(match));
    } else {
      localStorage.removeItem(KEY_CURRENT_MATCH);
    }
  }

  setThemePreference(theme: ThemePreference): void {
    this.safelySetItem(KEY_THEME_PREFERENCE, theme);
  }

  // ===== Removers =====

  removeScore(participant: Participant): void {
    const key = this.formatKey(participant, KEY_SUFFIX_SCORE);
    localStorage.removeItem(key);
  }

  removeTaraCount(participant: Participant): void {
    const key = this.formatKey(participant, KEY_SUFFIX_TARA_COUNT);
    localStorage.removeItem(key);
  }

  removeMostCommonMove(participant: Participant): void {
    const key = this.formatKey(participant, KEY_SUFFIX_MOST_COMMON_MOVE);
    localStorage.removeItem(key);
  }

  removeMoveCounts(participant: Participant): void {
    const key = this.formatKey(participant, KEY_SUFFIX_MOVE_COUNTS);
    localStorage.removeItem(key);
  }
}
