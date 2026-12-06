import { GameOutcome, GameState, Participant } from "../utils/dataObjectUtils";
import { PARTICIPANTS } from "../utils/dataUtils";
import { IGameStorage } from "../storage/IGameStorage";
import { determineGameOutcome } from "../utils/gameRules";

export class ScoreKeeper {
  constructor(
    private readonly state: GameState,
    private readonly storage: IGameStorage,
  ) {
    this.state.scores.player = this.storage.getScore(PARTICIPANTS.PLAYER);
    this.state.scores.computer = this.storage.getScore(PARTICIPANTS.COMPUTER);
  }

  get(participant: Participant): number {
    return this.state.scores[participant];
  }

  set(participant: Participant, score: number): void {
    this.state.scores[participant] = score;
    this.storage.setScore(participant, score);
  }

  increment(participant: Participant): void {
    this.set(participant, this.get(participant) + 1);
  }

  determineGameOutcome(): GameOutcome {
    return determineGameOutcome(
      this.get(PARTICIPANTS.PLAYER),
      this.get(PARTICIPANTS.COMPUTER),
    );
  }

  reset(): void {
    for (const participant of Object.values(PARTICIPANTS)) {
      this.state.scores[participant] = 0;
      this.storage.removeScore(participant);
    }
  }

  hasData(): boolean {
    return Object.values(this.state.scores).some((score) => score !== 0);
  }
}
