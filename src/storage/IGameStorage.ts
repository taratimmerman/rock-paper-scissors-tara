import type { Match, MoveCount, Participant } from "../utils/dataObjectUtils";
import type { ThemePreference } from "../utils/dataObjectUtils";
import type { MatchLimit } from "../utils/dataUtils";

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
  getMoveCounts(participant: Participant): MoveCount;
  setMoveCounts(participant: Participant, moveCounts: MoveCount): void;
  removeMoveCounts(participant: Participant): void;
}

export interface IMatchStorage {
  getGlobalMatchNumber(): number | null;
  getMatch(): Match | null;
  setGlobalMatchNumber(match: number | null): void;
  setMatch(match: Match | null): void;
}

export interface IThemeStorage {
  getThemePreference(): ThemePreference | null;
  setThemePreference(theme: ThemePreference): void;
}

export interface IMatchSettingsStorage {
  getMatchLimit(): MatchLimit | null;
  setMatchLimit(matchLimit: MatchLimit): void;
}

export interface IGameStorage
  extends
    IScoreStorage,
    ITaraStorage,
    IMoveStatsStorage,
    IMatchStorage,
    IThemeStorage,
    IMatchSettingsStorage {}
