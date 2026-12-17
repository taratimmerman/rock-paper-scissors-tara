import View from "../View";
import { IStatsView, StatsViewData } from "./IStatsView";
import { renderIcon } from "../../utils/imageUtils";
import {
  MAX_TARA_COUNT,
  MOVES_DATABASE,
  PLAYER_MOVES_DATA,
  STANDARD_MOVE_NAMES,
} from "../../utils/dataUtils";
import type { StandardMove } from "../../utils/dataObjectUtils";
import { t } from "../../utils/i18n";

export default class StatsView
  extends View<StatsViewData>
  implements IStatsView
{
  declare protected _parentElement: HTMLElement;

  private _ensureParentElement(): void {
    if (!this._parentElement || !document.body.contains(this._parentElement)) {
      this._parentElement = this._getElement<HTMLElement>("game-stats");
    }
  }

  public override update(data: StatsViewData): void {
    this._ensureParentElement();

    if (!this.hasData) {
      super.render(data);
    } else {
      super.update(data);
    }
  }

  public toggleGameStatsVisibility(show: boolean): void {
    this._ensureParentElement();
    this._toggleVisibility(this._parentElement, show);
  }

  public updateHealth(playerHealth: number, computerHealth: number): void {
    const playerBar = this._parentElement?.querySelector(
      "#player-health",
    ) as HTMLElement;
    const computerBar = this._parentElement?.querySelector(
      "#computer-health",
    ) as HTMLElement;

    if (playerBar) playerBar.style.width = `${playerHealth}%`;
    if (computerBar) computerBar.style.width = `${computerHealth}%`;

    this._data.playerHealth = playerHealth;
    this._data.computerHealth = computerHealth;
  }

  private _generateTaraIcons(availableCount: number): string {
    let iconsMarkup = "";

    for (let i = 0; i < MAX_TARA_COUNT; i++) {
      // If the current index is less than the available count, it's active
      const statusClass = i < availableCount ? "tara-active" : "tara-inactive";

      iconsMarkup += `
        <div class="tara-icon-wrapper ${statusClass}">
          ${renderIcon(MOVES_DATABASE.TARA.icon)}
        </div>
      `;
    }

    return iconsMarkup;
  }

  private _generateCommonMoveSlot(
    moveId: StandardMove | null | undefined,
    alignment: "left" | "right",
  ): string {
    let allIconsMarkup = "";

    STANDARD_MOVE_NAMES.forEach((standardMove) => {
      const moveObj = PLAYER_MOVES_DATA.find((m) => m.id === standardMove);

      if (moveObj) {
        // Only remove the hidden class if it matches the current moveId
        const isCurrentMove = moveId === standardMove;
        const hiddenClass = isCurrentMove ? "" : "hidden";

        allIconsMarkup += `
          <div class="common-icon-slot ${hiddenClass}" data-move="${standardMove}">
            ${renderIcon(moveObj.icon)}
          </div>
        `;
      }
    });

    return `
      <div class="common-move-wrapper ${alignment}-aligned">
        <span class="common-move-label">HABIT</span>
        <div class="common-move-slot">
          ${allIconsMarkup}
        </div>
      </div>
    `;
  }

  protected _generateMarkup(): string {
    const {
      playerHealth,
      computerHealth,
      playerScore,
      computerScore,
      playerTara,
      computerTara,
      playerMostCommonMove,
      computerMostCommonMove,
      glow,
      matchNumber,
      matchLimit,
      roundNumber,
    } = this._data;
    const glowMessage = (state: "leader" | "danger" | "none"): string => {
      if (state === "leader") return t("stats_glowLeader");
      if (state === "danger") return t("stats_glowDanger");
      return "";
    };

    return `
      <aside id="player-stats" class="stats" data-glow="${glow.player}" style="--glow: ${glow.intensity}">
        <div class="score-row"><span>${playerScore.toString().padStart(2, "0")}</span> <span>WINS</span></div>

        <div class="bar-wrapper">
          <div class="bar" id="player-health" style="width: ${playerHealth}%"></div>
          <span class="bar-text">PLAYER</span>
        </div>

        <div class="tara-container player-tara-container">
          ${this._generateTaraIcons(playerTara)}
        </div>

        ${this._generateCommonMoveSlot(playerMostCommonMove, "left")}
        <span class="visually-hidden glow-status${glow.player === "none" ? " hidden" : ""}">${glowMessage(glow.player)}</span>
      </aside>

      <section id="game-progress-container">
        <h2>Match ${matchNumber} of ${matchLimit}</h2>
        <h3>Round ${roundNumber}</h3>
      </section>

      <aside id="computer-stats" class="stats" data-glow="${glow.computer}" style="--glow: ${glow.intensity}">
        <div class="score-row"><span>WINS</span> <span>${computerScore.toString().padStart(2, "0")}</span></div>

        <div class="bar-wrapper">
          <div class="bar" id="computer-health" style="width: ${computerHealth}%"></div>
          <span class="bar-text">COMPUTER</span>
        </div>

        <div class="tara-container computer-tara-container">
          ${this._generateTaraIcons(computerTara)}
        </div>

        ${this._generateCommonMoveSlot(computerMostCommonMove, "right")}
        <span class="visually-hidden glow-status${glow.computer === "none" ? " hidden" : ""}">${glowMessage(glow.computer)}</span>
      </aside>
    `;
  }
}
