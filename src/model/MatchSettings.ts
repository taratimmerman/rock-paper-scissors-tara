import type { IMatchSettingsStorage } from "../storage/IGameStorage";
import { DEFAULT_MATCH_LIMIT } from "../utils/dataUtils";
import type { MatchLimit } from "../utils/dataUtils";

export class MatchSettings {
  private matchLimit: MatchLimit;

  constructor(private readonly gameStorage: IMatchSettingsStorage) {
    this.matchLimit = this.gameStorage.getMatchLimit() ?? DEFAULT_MATCH_LIMIT;
  }

  getMatchLimit(): MatchLimit {
    return this.matchLimit;
  }

  setMatchLimit(matchLimit: MatchLimit): void {
    this.matchLimit = matchLimit;
    this.gameStorage.setMatchLimit(matchLimit);
  }
}
