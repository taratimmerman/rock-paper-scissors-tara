import { GameState, Match } from "../utils/dataObjectUtils";
import {
  DEFAULT_MATCH,
  DEFAULT_MATCH_NUMBER,
  INITIAL_ROUND_NUMBER,
} from "../utils/dataUtils";
import { IGameStorage } from "../storage/IGameStorage";

export class MatchState {
  constructor(
    private readonly state: GameState,
    private readonly gameStorage: IGameStorage,
  ) {
    this.state.globalMatchNumber = this.gameStorage.getGlobalMatchNumber();
    this.state.currentMatch = this.gameStorage.getMatch();
  }

  getMatch(): Match | null {
    return this.state.currentMatch;
  }

  setMatch(match: Match | null): void {
    this.state.currentMatch = match;
    this.gameStorage.setMatch(match);
  }

  getMatchNumber(): number {
    return this.state.globalMatchNumber ?? DEFAULT_MATCH_NUMBER;
  }

  setMatchNumber(matchNumber: number | null): void {
    this.state.globalMatchNumber = matchNumber;
    this.gameStorage.setGlobalMatchNumber(matchNumber);
  }

  incrementMatchNumber(): void {
    this.setMatchNumber(this.getMatchNumber() + 1);
  }

  getRoundNumber(): number {
    return this.getMatch()?.matchRoundNumber ?? INITIAL_ROUND_NUMBER;
  }

  setRoundNumber(value: number): void {
    const match = this.getMatch();
    if (!match) return;
    this.setMatch({ ...match, matchRoundNumber: value });
  }

  increaseRoundNumber(): void {
    this.setRoundNumber(this.getRoundNumber() + 1);
  }

  setDefaultMatchData(): void {
    if (!this.isMatchActive()) {
      this.setMatch({ ...DEFAULT_MATCH });
    }
  }

  isMatchActive(): boolean {
    return this.gameStorage.getMatch() !== null;
  }

  reset(): void {
    this.setMatch(null);
    this.setMatchNumber(null);
  }

  hasData(): boolean {
    return (
      this.state.globalMatchNumber !== null ||
      this.state.currentMatch !== null
    );
  }
}
