import { GameState } from "../utils/dataObjectUtils";

export function createInitialGameState(): GameState {
  return {
    scores: { player: 0, computer: 0 },
    moves: { player: null, computer: null },
    taras: { player: 0, computer: 0 },
    mostCommonMove: { player: null, computer: null },
    moveCounts: {
      player: { rock: 0, paper: 0, scissors: 0 },
      computer: { rock: 0, paper: 0, scissors: 0 },
    },
    globalMatchNumber: null,
    currentMatch: null,
  };
}
