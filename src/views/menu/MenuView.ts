import View from "../View";
import { IModal } from "../../components/modal/IModal";
import { IMenuView, MenuViewData } from "./IMenuView";
import type { ThemePreference } from "../../utils/dataObjectUtils";

export default class MenuView extends View<MenuViewData> implements IMenuView {
  declare protected _parentElement: HTMLElement;
  private readonly modal: IModal;
  private _startMatchHandler?: () => void;
  private _resetGameHandler?: () => void;
  private _settingsHandler?: () => void;
  private _themePreferenceHandler?: (theme: ThemePreference) => void;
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
      case "open-settings":
        if (!this._settingsHandler) return;
        event.preventDefault();
        this._settingsHandler();
        break;
    }
  };

  protected _generateMarkup(): string {
    const startText = this._data.isMatchActive
      ? "Continue Match"
      : "Start Match";

    return `
      <div class="menu-content">
        <h1 id="game-title" class="title-large">Rock Paper Scissors Tara</h1>
        <div class="menu-controls">
          <button id="start" class="btn-primary">${startText}</button>
          <button id="open-settings" class="btn-secondary">Settings</button>
          ${
            this._data.hasDataToReset
              ? '<button id="reset-game-state" class="btn-secondary">Reset Game State</button>'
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

  public openSettings(): void {
    const options = [
      { value: "system", label: "System" },
      { value: "light", label: "Light" },
      { value: "dark", label: "Dark" },
    ] as const;
    const fieldset = document.createElement("fieldset");
    fieldset.className = "theme-options";
    const legend = document.createElement("legend");
    legend.textContent = "Color theme";
    fieldset.append(legend);

    let initialFocusElement: HTMLInputElement | undefined;
    options.forEach(({ value, label }) => {
      const input = document.createElement("input");
      input.type = "radio";
      input.name = "theme-preference";
      input.id = `theme-${value}`;
      input.value = value;
      input.checked = this._data.themePreference === value;
      if (input.checked) initialFocusElement = input;
      input.addEventListener("change", () => {
        this._themePreferenceHandler?.(value);
      });

      const optionLabel = document.createElement("label");
      optionLabel.htmlFor = input.id;
      optionLabel.textContent = label;
      fieldset.append(input, optionLabel);
    });

    this.modal.open({
      title: "Settings",
      message: "Choose how the game looks.",
      actions: [],
      content: fieldset,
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
          label: "Reset Game State",
          onSelect: onConfirm,
          variant: "danger",
        },
      ],
      initialFocusActionId: "cancel",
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
