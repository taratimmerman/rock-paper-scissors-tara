import { IMoveStatsStorage } from "../storage/IGameStorage";
import {
  Move,
  MoveCount,
  Participant,
  StandardMove,
} from "../utils/dataObjectUtils";
import { MOVES, PARTICIPANTS } from "../utils/dataUtils";
import { determineMostCommonMove, isStandardMove } from "../utils/gameRules";

export class MoveTracker {
  private readonly moves: Record<Participant, Move | null>;
  private readonly moveCounts: Record<Participant, MoveCount>;
  private readonly mostCommonMove: Record<Participant, StandardMove | null>;

  constructor(private readonly storage: IMoveStatsStorage) {
    this.moves = { player: null, computer: null };
    this.moveCounts = {
      player: { rock: 0, paper: 0, scissors: 0 },
      computer: { rock: 0, paper: 0, scissors: 0 },
    };
    this.mostCommonMove = { player: null, computer: null };

    for (const participant of Object.values(PARTICIPANTS)) {
      this.mostCommonMove[participant] =
        this.storage.getMostCommonMove(participant);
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

    this.moveCounts[participant][move] =
      (this.moveCounts[participant][move] || 0) + 1;
    this.storage.setMoveCounts(
      participant,
      this.moveCounts[participant],
    );

    const moveCounts = this.moveCounts[participant];
    this.updateMostCommonMove(participant, moveCounts);
  }

  getMostCommonMove(participant: Participant): StandardMove | null {
    return this.mostCommonMove[participant];
  }

  setMostCommonMove(participant: Participant): void {
    this.updateMostCommonMove(
      participant,
      this.moveCounts[participant],
    );
  }

  showMostCommonMove(): boolean {
    return (
      this.getMostCommonMove(PARTICIPANTS.PLAYER) !== null ||
      this.getMostCommonMove(PARTICIPANTS.COMPUTER) !== null
    );
  }

  isTie(): boolean | "tara-tie" {
    const playerMove = this.getMove(PARTICIPANTS.PLAYER);
    const computerMove = this.getMove(PARTICIPANTS.COMPUTER);
    if (playerMove === MOVES.TARA && computerMove === MOVES.TARA) {
      return "tara-tie";
    }
    return playerMove !== null && playerMove === computerMove;
  }

  reset(): void {
    this.resetMoves();
    for (const participant of Object.values(PARTICIPANTS)) {
      this.moveCounts[participant] = {
        rock: 0,
        paper: 0,
        scissors: 0,
      };
      this.mostCommonMove[participant] = null;
      this.storage.removeMoveCounts(participant);
      this.storage.removeMostCommonMove(participant);
    }
  }

  hasData(): boolean {
    const hasMove = Object.values(this.moves).some((move) => move !== null);
    const hasMoveCount = Object.values(this.moveCounts).some((moveCounts) =>
      Object.values(moveCounts).some((count) => count !== 0),
    );
    const hasMostCommonMove = Object.values(this.mostCommonMove).some(
      (move) => move !== null,
    );
    return hasMove || hasMoveCount || hasMostCommonMove;
  }

  private updateMostCommonMove(
    participant: Participant,
    moveCounts: MoveCount,
  ): void {
    const mostCommonMove = determineMostCommonMove(moveCounts);
    this.mostCommonMove[participant] = mostCommonMove;
    this.storage.setMostCommonMove(participant, mostCommonMove);
  }
}
