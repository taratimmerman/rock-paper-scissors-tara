import type { ThemePreference } from "../utils/dataObjectUtils";

export interface IThemeService {
  initialize(): void;
  getPreference(): ThemePreference;
  setPreference(theme: ThemePreference): void;
}
