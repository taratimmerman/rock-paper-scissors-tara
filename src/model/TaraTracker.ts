import { ITaraStorage } from "../storage/IGameStorage";
import { Participant } from "../utils/dataObjectUtils";
import { MAX_TARA_COUNT, PARTICIPANTS } from "../utils/dataUtils";

export class TaraTracker {
  private readonly counts: Record<Participant, number>;

  constructor(
    private readonly storage: ITaraStorage,
  ) {
    this.counts = {
      player: this.storage.getTaraCount(PARTICIPANTS.PLAYER),
      computer: this.storage.getTaraCount(PARTICIPANTS.COMPUTER),
    };
  }

  get(participant: Participant): number {
    return this.counts[participant];
  }

  set(participant: Participant, count: number): void {
    this.counts[participant] = count;
    this.storage.setTaraCount(participant, count);
  }

  grant(participant: Participant): void {
    const currentCount = this.get(participant);
    if (currentCount < MAX_TARA_COUNT) {
      this.set(participant, currentCount + 1);
    }
  }

  consume(participant: Participant): boolean {
    const currentCount = this.get(participant);
    if (currentCount <= 0) return false;

    if (currentCount === 1) {
      this.resetCount(participant);
    } else {
      this.set(participant, currentCount - 1);
    }
    return true;
  }

  reset(): void {
    for (const participant of Object.values(PARTICIPANTS)) {
      this.resetCount(participant);
    }
  }

  hasData(): boolean {
    return Object.values(this.counts).some((count) => count !== 0);
  }

  private resetCount(participant: Participant): void {
    this.counts[participant] = 0;
    this.storage.removeTaraCount(participant);
  }
}
