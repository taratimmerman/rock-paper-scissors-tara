import type { ThemePreference } from "../../utils/dataObjectUtils";
import type { MatchLimit } from "../../utils/dataUtils";

export interface MenuViewData {
  isMatchActive: boolean;
  hasDataToReset: boolean;
  themePreference: ThemePreference;
  matchLimit: MatchLimit;
}

export interface IMenuView {
  render(data: MenuViewData): void;
  bindStartMatch(handler: () => void): void;
  bindResetGame(handler: () => void): void;
  bindSettings(handler: () => void): void;
  bindThemePreference(handler: (theme: ThemePreference) => void): void;
  bindMatchLimit(handler: (matchLimit: MatchLimit) => void): void;
  openSettings(): void;
  updateThemePreference(theme: ThemePreference): void;
  updateMatchLimit(matchLimit: MatchLimit): void;
  toggleMenuVisibility(show: boolean): void;
  updateMenu(data: Partial<MenuViewData>): void;
}
