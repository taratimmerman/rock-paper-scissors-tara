import {
  GameState,
  Health,
  Match,
  Participant,
} from "../utils/dataObjectUtils";
import {
  DEFAULT_MATCH,
  DEFAULT_MATCH_NUMBER,
  HEALTH_KEYS,
  INITIAL_HEALTH,
  INITIAL_ROUND_NUMBER,
  PARTICIPANTS,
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

  getHealth(participant: Participant): Health {
    const match = this.getMatch();
    if (!match) return INITIAL_HEALTH;
    const value = match[HEALTH_KEYS[participant]];
    return value !== undefined && value !== null ? value : INITIAL_HEALTH;
  }

  decrementHealth(participant: Participant, damage: number): boolean {
    const match = this.getMatch();
    if (!match) return false;
    const key = HEALTH_KEYS[participant];
    this.setMatch({ ...match, [key]: Math.max(0, (match[key] ?? 0) - damage) });
    return true;
  }

  isDefeated(participant: Participant): boolean {
    const health = this.getHealth(participant);
    return health !== null && health <= 0;
  }

  isDoubleKO(): boolean {
    return (
      this.getHealth(PARTICIPANTS.PLAYER) === 0 &&
      this.getHealth(PARTICIPANTS.COMPUTER) === 0
    );
  }

  isMatchOver(): boolean {
    return (
      this.isDefeated(PARTICIPANTS.PLAYER) ||
      this.isDefeated(PARTICIPANTS.COMPUTER)
    );
  }

  getMatchWinner(): Participant | "draw" {
    const playerDefeated = this.isDefeated(PARTICIPANTS.PLAYER);
    const computerDefeated = this.isDefeated(PARTICIPANTS.COMPUTER);
    if (playerDefeated && computerDefeated) return "draw";
    if (playerDefeated) return PARTICIPANTS.COMPUTER;
    if (computerDefeated) return PARTICIPANTS.PLAYER;
    return "draw";
  }
}
