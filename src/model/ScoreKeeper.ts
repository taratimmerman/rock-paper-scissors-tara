import { GameOutcome, Participant } from "../utils/dataObjectUtils";
import { PARTICIPANTS } from "../utils/dataUtils";
import { IScoreStorage } from "../storage/IGameStorage";
import { determineGameOutcome } from "../utils/gameRules";

export class ScoreKeeper {
  private readonly scores: Record<Participant, number>;

  constructor(private readonly storage: IScoreStorage) {
    this.scores = {
      player: this.storage.getScore(PARTICIPANTS.PLAYER),
      computer: this.storage.getScore(PARTICIPANTS.COMPUTER),
    };
  }

  get(participant: Participant): number {
    return this.scores[participant];
  }

  set(participant: Participant, score: number): void {
    this.scores[participant] = score;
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
      this.scores[participant] = 0;
      this.storage.removeScore(participant);
    }
  }

  hasData(): boolean {
    return Object.values(this.scores).some((score) => score !== 0);
  }
}
