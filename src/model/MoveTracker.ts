import { IGameStorage } from "../storage/IGameStorage";
import {
  GameState,
  Move,
  MoveCount,
  Participant,
  StandardMove,
} from "../utils/dataObjectUtils";
import { MOVES, PARTICIPANTS } from "../utils/dataUtils";
import { determineMostCommonMove, isStandardMove } from "../utils/gameRules";

export class MoveTracker {
  private readonly state: GameState;
  private readonly storage: IGameStorage;

  constructor(state: GameState, storage: IGameStorage);
  constructor(storage: IGameStorage, state: GameState);
  constructor(
    stateOrStorage: GameState | IGameStorage,
    storageOrState: IGameStorage | GameState,
  ) {
    if ("scores" in stateOrStorage) {
      this.state = stateOrStorage as GameState;
      this.storage = storageOrState as IGameStorage;
    } else {
      this.storage = stateOrStorage as IGameStorage;
      this.state = storageOrState as GameState;
    }

    for (const participant of Object.values(PARTICIPANTS)) {
      this.state.mostCommonMove[participant] =
        this.storage.getMostCommonMove(participant);
      this.state.moveCounts[participant] = {
        ...this.storage.getMoveCounts(participant),
      };
    }
  }

  setMove(participant: Participant, move: Move | null): void {
    this.state.moves[participant] = move;
  }

  getMove(participant: Participant): Move | null {
    return this.state.moves[participant];
  }

  resetMoves(): void {
    for (const participant of Object.values(PARTICIPANTS)) {
      this.setMove(participant, null);
    }
  }

  register(participant: Participant, move: Move): void {
    this.setMove(participant, move);
    if (!isStandardMove(move)) return;

    this.state.moveCounts[participant][move] =
      (this.state.moveCounts[participant][move] || 0) + 1;
    this.storage.setMoveCounts(
      participant,
      this.state.moveCounts[participant],
    );

    const moveCounts = this.state.moveCounts[participant];
    this.updateMostCommonMove(participant, moveCounts);
  }

  getMostCommonMove(participant: Participant): StandardMove | null {
    return this.state.mostCommonMove[participant];
  }

  setMostCommonMove(participant: Participant): void {
    this.updateMostCommonMove(
      participant,
      this.state.moveCounts[participant],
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
      this.state.moveCounts[participant] = {
        rock: 0,
        paper: 0,
        scissors: 0,
      };
      this.state.mostCommonMove[participant] = null;
      this.storage.removeMoveCounts(participant);
      this.storage.removeMostCommonMove(participant);
    }
  }

  hasData(): boolean {
    const hasMove = Object.values(this.state.moves).some((move) => move !== null);
    const hasMoveCount = Object.values(this.state.moveCounts).some((moveCounts) =>
      Object.values(moveCounts).some((count) => count !== 0),
    );
    const hasMostCommonMove = Object.values(this.state.mostCommonMove).some(
      (move) => move !== null,
    );
    return hasMove || hasMoveCount || hasMostCommonMove;
  }

  private updateMostCommonMove(
    participant: Participant,
    moveCounts: MoveCount,
  ): void {
    const mostCommonMove = determineMostCommonMove(moveCounts);
    this.state.mostCommonMove[participant] = mostCommonMove;
    this.storage.setMostCommonMove(participant, mostCommonMove);
  }
}
