import { IMoveStatsStorage } from "../storage/IGameStorage";
import {
  Move,
  MoveCount,
  Participant,
  StandardMove,
} from "../utils/dataObjectUtils";
import { PARTICIPANTS } from "../utils/dataUtils";
import { determineMostCommonMove, isStandardMove } from "../utils/gameRules";
import { MOVE_COUNT_DECAY_FACTOR } from "../utils/gameRules";

export class MoveTracker {
  private readonly moves: Record<Participant, Move | null>;
  private readonly moveCounts: Record<Participant, MoveCount>;

  constructor(private readonly storage: IMoveStatsStorage) {
    this.moves = { player: null, computer: null };
    this.moveCounts = {
      player: { rock: 0, paper: 0, scissors: 0 },
      computer: { rock: 0, paper: 0, scissors: 0 },
    };

    for (const participant of Object.values(PARTICIPANTS)) {
      this.moveCounts[participant] = {
        ...this.storage.getMoveCounts(participant),
      };
    }
  }

  setMove(participant: Participant, move: Move | null): void {
    this.moves[participant] = move;
  }

  getMove(participant: Participant): Move | null {
    return this.moves[participant];
  }

  resetMoves(): void {
    for (const participant of Object.values(PARTICIPANTS)) {
      this.setMove(participant, null);
    }
  }

  register(participant: Participant, move: Move): void {
    this.setMove(participant, move);
    if (!isStandardMove(move)) return;

    for (const countedMove of Object.keys(
      this.moveCounts[participant],
    ) as StandardMove[]) {
      const decayedCount =
        this.moveCounts[participant][countedMove] * MOVE_COUNT_DECAY_FACTOR;
      this.moveCounts[participant][countedMove] = Number(
        decayedCount.toFixed(12),
      );
    }
    const updatedCount = (this.moveCounts[participant][move] || 0) + 1;
    this.moveCounts[participant][move] = Number(updatedCount.toFixed(12));
    this.storage.setMoveCounts(participant, this.moveCounts[participant]);
  }

  getMostCommonMove(participant: Participant): StandardMove | null {
    return determineMostCommonMove(this.moveCounts[participant]);
  }

  reset(): void {
    this.resetMoves();
    for (const participant of Object.values(PARTICIPANTS)) {
      this.moveCounts[participant] = {
        rock: 0,
        paper: 0,
        scissors: 0,
      };
      this.storage.removeMoveCounts(participant);
    }
  }

  hasData(): boolean {
    const hasMove = Object.values(this.moves).some((move) => move !== null);
    const hasMoveCount = Object.values(this.moveCounts).some((moveCounts) =>
      Object.values(moveCounts).some((count) => count !== 0),
    );
    return hasMove || hasMoveCount;
  }
}
