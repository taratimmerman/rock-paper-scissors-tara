import {
  Match,
  MoveCount,
  Participant,
  StandardMove,
} from "../utils/dataObjectUtils";

export type ThemePreference = "system" | "light" | "dark";

/**
 * Interfaces for the module-specific slices of game state storage.
 * Abstracts the localStorage browser API
 */
export interface IScoreStorage {
  getScore(participant: Participant): number;
  setScore(participant: Participant, score: number): void;
  removeScore(participant: Participant): void;
}

export interface ITaraStorage {
  getTaraCount(participant: Participant): number;
  setTaraCount(participant: Participant, count: number): void;
  removeTaraCount(participant: Participant): void;
}

export interface IMoveStatsStorage {
  getMostCommonMove(participant: Participant): StandardMove | null;
  getMoveCounts(participant: Participant): MoveCount;
  setMostCommonMove(participant: Participant, move: StandardMove | null): void;
  setMoveCounts(participant: Participant, moveCounts: MoveCount): void;
  removeMostCommonMove(participant: Participant): void;
  removeMoveCounts(participant: Participant): void;
}

export interface IMatchStorage {
  getGlobalMatchNumber(): number | null;
  getMatch(): Match | null;
  setGlobalMatchNumber(match: number | null): void;
  setMatch(match: Match | null): void;
  removeGlobalMatchNumber(): void;
}

export interface IThemeStorage {
  getThemePreference(): ThemePreference | null;
  setThemePreference(theme: ThemePreference): void;
}

export interface IGameStorage
  extends
    IScoreStorage,
    ITaraStorage,
    IMoveStatsStorage,
    IMatchStorage,
    IThemeStorage {}
