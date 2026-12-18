import type { Move } from "../../utils/dataObjectUtils";
import type { MoveCard } from "../../utils/dataObjectUtils";

export interface ControlsViewData {
  playerMove: Move | null;
  isMatchOver: boolean;
  isGameOver: boolean;
  taraIsEnabled: boolean;
  moves: MoveCard[];
}

export interface IControlsView {
  render(data: ControlsViewData): void;
  bindPlayerMove(handler: (move: Move) => void): void;
  bindStartNewMatch(handler: () => void): void;
  bindGoHome(handler: () => void): void;
  flipAll(faceUp: boolean): Promise<void>;
  toggleVisibility(show: boolean): void;
}
