import View from "../View";
import type { Move } from "../../utils/dataObjectUtils";
import { CARD_BACKS_DATABASE } from "../../utils/dataUtils";
import { ControlsViewData, IControlsView } from "./IControlsView";
import { renderIcon } from "../../utils/imageUtils";
import { renderCardInner } from "../../components/card/renderCardInner";

export default class ControlsView
  extends View<ControlsViewData>
  implements IControlsView
{
  declare protected _parentElement: HTMLElement;
  private _moveHandler?: (move: Move) => void;
  private _startNewMatchHandler?: () => void;
  private _goHomeHandler?: () => void;
  private _clickListenerParent?: HTMLElement;
  private _isFaceUp: boolean = false;

  public override render(data: ControlsViewData): void {
    this._ensureClickListener();
    super.render(data);
  }

  /**
   * Orchestrates the 3D flip for all choice cards.
   */
  public async flipAll(faceUp: boolean): Promise<void> {
    this._isFaceUp = faceUp;
    const cards = this._parentElement.querySelectorAll(".card-inner");

    if (cards.length === 0) return;

    this._parentElement.classList.toggle("interaction-locked", !faceUp);

    cards.forEach((card) => {
      if (faceUp) {
        card.classList.add("is-flipped");
      } else {
        card.classList.remove("is-flipped");
      }
    });

    await this._waitForAnimation(cards[0] as HTMLElement);
  }

  protected _generateMarkup(): string {
    const { isMatchOver, isGameOver, moves, taraIsEnabled } = this._data;

    if (isMatchOver) {
      return `
        <div id="progression-zone" aria-live="polite">
          ${
            !isGameOver
              ? `<button id="play-again" class="btn-primary">
            Start New Match
          </button>`
              : ""
          }
          <button id="go-home" class="btn-secondary">
            Go to Homepage
          </button>
        </div>`;
    }

    return `
      <div id="choices" role="group" aria-label="Select your move">
        ${moves
          .map((move) => {
            const isRuleDisabled = move.id === "tara" && !taraIsEnabled;

            return `
            <button
              id="${move.id}"
              class="card-button"
              ${isRuleDisabled ? "disabled" : ""}
            >
              ${renderCardInner({
                theme: "player",
                backImage: CARD_BACKS_DATABASE.PLAYER.image,
                iconMarkup: renderIcon(move.icon),
                label: move.text,
                flipped: this._isFaceUp,
              })}
            </button>`;
          })
          .join("")}
      </div>`;
  }

  public bindPlayerMove(handler: (move: Move) => void): void {
    this._moveHandler = handler;
    this._ensureClickListener();
  }

  public bindStartNewMatch(handler: () => void): void {
    this._startNewMatchHandler = handler;
    this._ensureClickListener();
  }

  public bindGoHome(handler: () => void): void {
    this._goHomeHandler = handler;
    this._ensureClickListener();
  }

  private _ensureParentElement(): void {
    if (!this._parentElement || !document.body.contains(this._parentElement)) {
      this._parentElement = this._getElement<HTMLElement>("game-controls");
    }
  }

  private _ensureClickListener(): void {
    this._ensureParentElement();

    if (this._clickListenerParent === this._parentElement) return;

    this._clickListenerParent?.removeEventListener("click", this._handleClick);
    this._parentElement.addEventListener("click", this._handleClick);
    this._clickListenerParent = this._parentElement;
  }

  private _handleClick = (event: MouseEvent): void => {
    if (!(event.target instanceof Element)) return;

    const button = event.target.closest("button");
    if (!button || !this._parentElement.contains(button)) return;

    switch (button.id) {
      case "play-again":
        this._startNewMatchHandler?.();
        return;
      case "go-home":
        this._goHomeHandler?.();
        return;
    }

    if (!this._isFaceUp) return;

    const moveButton = button.closest(".card-button");
    if (
      moveButton instanceof HTMLButtonElement &&
      !moveButton.disabled &&
      this._moveHandler
    ) {
      moveButton.classList.add("is-hidden");
      moveButton.disabled = true;
      this._moveHandler(moveButton.id as Move);
    }
  };

  public toggleVisibility(show: boolean): void {
    this._ensureParentElement();
    this._toggleVisibility(this._parentElement, show);
  }
}
