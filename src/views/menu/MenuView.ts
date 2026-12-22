import View from "../View";
import { IModal } from "../../components/modal/IModal";
import { IMenuView, MenuViewData } from "./IMenuView";
import type { ThemePreference } from "../../utils/dataObjectUtils";
import { MATCH_LIMIT_OPTIONS } from "../../utils/dataUtils";
import type { MatchLimit } from "../../utils/dataUtils";
import titleLogo from "url:../../../public/images/rock-paper-scissors-tara.png";

export default class MenuView extends View<MenuViewData> implements IMenuView {
  declare protected _parentElement: HTMLElement;
  private readonly modal: IModal;
  private _startMatchHandler?: () => void;
  private _resetGameHandler?: () => void;
  private _settingsHandler?: () => void;
  private _themePreferenceHandler?: (theme: ThemePreference) => void;
  private _matchLimitHandler?: (matchLimit: MatchLimit) => void;
  private _clickListenerParent?: HTMLElement;

  constructor(modal: IModal) {
    super();
    this.modal = modal;
  }

  private _handleMenuClick = (event: MouseEvent): void => {
    if (!(event.target instanceof Element)) return;

    const button = event.target.closest("button");
    if (!button || !this._parentElement.contains(button)) return;

    switch (button.id) {
      case "start":
        if (!this._startMatchHandler) return;
        event.preventDefault();
        this._startMatchHandler();
        break;
      case "reset-game-state":
        if (!this._resetGameHandler) return;
        event.preventDefault();
        this._showResetConfirmation(this._resetGameHandler);
        break;
      case "open-how-to-play":
        button.focus();
        this._showHowToPlay();
        break;
      case "open-settings":
        if (!this._settingsHandler) return;
        event.preventDefault();
        this._settingsHandler();
        break;
      case "open-about":
        button.focus();
        this._showAbout();
        break;
    }
  };

  protected _generateMarkup(): string {
    const startText = this._data.isMatchActive
      ? "Continue Match"
      : "Start Match";

    return `
      <div class="menu-content">
        <h1 id="game-title" class="title-large">
          <img
            class="title-logo"
            src="${titleLogo}"
            alt=""
            width="966"
            height="900"
          />
          <span class="title-text">Rock Paper Scissors Tara</span>
        </h1>
        <div class="menu-controls">
          <button id="start" class="btn-primary">${startText}</button>
          <button id="open-how-to-play" class="btn-secondary">How to Play</button>
          <button id="open-settings" class="btn-secondary">Settings</button>
          <button id="open-about" class="btn-secondary">About</button>
          ${
            this._data.hasDataToReset
              ? '<button id="reset-game-state" class="btn-secondary">Reset Game</button>'
              : ""
          }
        </div>
      </div>
    `;
  }

  private _ensureParentElement(): void {
    if (!this._parentElement || !document.body.contains(this._parentElement)) {
      this._parentElement = this._getElement("main-menu");
    }
  }

  private _ensureClickListener(): void {
    this._ensureParentElement();

    if (this._clickListenerParent === this._parentElement) return;

    this._clickListenerParent?.removeEventListener(
      "click",
      this._handleMenuClick,
    );
    this._parentElement.addEventListener("click", this._handleMenuClick);
    this._clickListenerParent = this._parentElement;
  }

  public override render(data: MenuViewData): void {
    this._ensureParentElement();
    this._ensureClickListener();
    super.render(data);
  }

  public bindStartMatch(handler: () => void): void {
    this._startMatchHandler = handler;
    this._ensureClickListener();
  }

  public bindResetGame(handler: () => void): void {
    this._resetGameHandler = handler;
    this._ensureClickListener();
  }

  public bindSettings(handler: () => void): void {
    this._settingsHandler = handler;
    this._ensureClickListener();
  }

  public bindThemePreference(handler: (theme: ThemePreference) => void): void {
    this._themePreferenceHandler = handler;
  }

  public bindMatchLimit(handler: (matchLimit: MatchLimit) => void): void {
    this._matchLimitHandler = handler;
  }

  public openSettings(): void {
    const themeOptions = [
      { value: "system", label: "System" },
      { value: "light", label: "Light" },
      { value: "dark", label: "Dark" },
    ] as const;
    const settingsOptions = document.createElement("div");
    settingsOptions.id = "settings-options";
    settingsOptions.className = "settings-options";

    let initialFocusElement: HTMLInputElement | undefined;
    const themeFieldset = document.createElement("fieldset");
    themeFieldset.id = "theme-options";
    themeFieldset.className = "theme-options";
    const themeLegend = document.createElement("legend");
    themeLegend.textContent = "Color theme";
    themeFieldset.append(themeLegend);

    themeOptions.forEach(({ value, label }) => {
      const input = document.createElement("input");
      input.type = "radio";
      input.name = "theme-preference";
      input.id = `theme-${value}`;
      input.value = value;
      input.checked = this._data.themePreference === value;
      if (input.checked && !themeFieldset.disabled) {
        initialFocusElement ??= input;
      }
      input.addEventListener("change", () => {
        this._themePreferenceHandler?.(value);
      });

      const optionLabel = document.createElement("label");
      optionLabel.htmlFor = input.id;
      optionLabel.textContent = label;
      themeFieldset.append(input, optionLabel);
    });

    const matchLimitFieldset = document.createElement("fieldset");
    matchLimitFieldset.id = "match-limit-options";
    matchLimitFieldset.className = "theme-options";
    matchLimitFieldset.disabled = this._data.hasDataToReset;
    const matchLimitLegend = document.createElement("legend");
    matchLimitLegend.textContent = "Match length";
    matchLimitFieldset.append(matchLimitLegend);

    MATCH_LIMIT_OPTIONS.forEach((value) => {
      const input = document.createElement("input");
      input.type = "radio";
      input.name = "match-limit";
      input.id = `match-limit-${value}`;
      input.value = value.toString();
      input.checked = this._data.matchLimit === value;
      if (input.checked && !matchLimitFieldset.disabled) {
        initialFocusElement ??= input;
      }
      input.addEventListener("change", () => {
        this._matchLimitHandler?.(value);
      });

      const optionLabel = document.createElement("label");
      optionLabel.htmlFor = input.id;
      optionLabel.textContent = `${value} matches`;
      matchLimitFieldset.append(input, optionLabel);
    });

    settingsOptions.append(themeFieldset, matchLimitFieldset);
    if (matchLimitFieldset.disabled) {
      const message = document.createElement("p");
      message.className = "settings-disabled-message";
      message.id = "match-limit-locked-message";
      message.textContent = "Reset the game to change the match length.";
      matchLimitFieldset.setAttribute("aria-describedby", message.id);
      settingsOptions.append(message);
    }

    this.modal.open({
      title: "Settings",
      message: "Adjust your game settings.",
      actions: [],
      content: settingsOptions,
      initialFocusElement,
    });
  }

  public updateThemePreference(theme: ThemePreference): void {
    this._data.themePreference = theme;
    const selected = document.querySelector<HTMLInputElement>(
      `input[name="theme-preference"][value="${theme}"]`,
    );
    if (selected) selected.checked = true;
  }

  public updateMatchLimit(matchLimit: MatchLimit): void {
    this._data.matchLimit = matchLimit;
    const selected = document.querySelector<HTMLInputElement>(
      `input[name="match-limit"][value="${matchLimit}"]`,
    );
    if (selected) selected.checked = true;
  }

  private _showResetConfirmation(onConfirm: () => void): void {
    this.modal.open({
      title: "Reset saved game data?",
      message: "This permanently clears your saved progress and statistics.",
      actions: [
        {
          id: "cancel",
          label: "Cancel",
          onSelect: () => {},
          variant: "secondary",
        },
        {
          id: "reset",
          label: "Reset Game",
          onSelect: onConfirm,
          variant: "danger",
        },
      ],
      initialFocusActionId: "cancel",
    });
  }

  private _showHowToPlay(): void {
    const list = document.createElement("ul");
    list.className = "how-to-play-list";

    const tips = [
      ["Tara:", " Beats Rock, Paper, and Scissors."],
      ["Habit:", " Adapts when you repeat a move, so mix up your picks."],
      [
        "Win:",
        " Win more matches than the computer, or take an unbeatable lead early.",
      ],
    ];

    tips.forEach(([lead, message]) => {
      const item = document.createElement("li");
      const strong = document.createElement("strong");
      strong.textContent = lead;
      item.append(strong, document.createTextNode(message));
      list.append(item);
    });

    this.modal.open({
      title: "How to Play",
      message: "Rock beats Scissors, Scissors beats Paper, Paper beats Rock.",
      actions: [],
      content: list,
    });
  }

  private _showAbout(): void {
    const paragraph = document.createElement("p");
    paragraph.className = "about-copy";

    const link = document.createElement("a");
    link.href =
      "https://taratimmerman.github.io/portfolio/rock-paper-scissors-tara";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "here";

    paragraph.append(
      document.createTextNode("This is a capstone project, learn more "),
      link,
      document.createTextNode("."),
    );

    this.modal.open({
      title: "About",
      message: "",
      actions: [],
      content: paragraph,
    });
  }

  public toggleMenuVisibility(show: boolean): void {
    this._ensureParentElement();
    this._toggleVisibility(this._parentElement, show);
  }

  public updateMenu(data: Partial<MenuViewData>): void {
    this._ensureParentElement();
    this._ensureClickListener();
    this._data = { ...this._data, ...data };
    super.render(this._data);
  }
}
