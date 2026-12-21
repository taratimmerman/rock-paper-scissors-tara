import type { ThemePreference } from "../utils/dataObjectUtils";
import { IThemeService } from "./IThemeService";
import { ThemeSettings } from "./ThemeSettings";

export class ThemeService implements IThemeService {
  private systemThemeQuery?: MediaQueryList;

  constructor(private readonly themeSettings: ThemeSettings) {}

  initialize(): void {
    this.apply();
    this.bindSystemThemeChanges();
  }

  getPreference(): ThemePreference {
    return this.themeSettings.get();
  }

  setPreference(theme: ThemePreference): void {
    this.themeSettings.set(theme);
    this.apply();
  }

  apply(): void {
    const themePreference = this.getPreference();
    const prefersDark =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.dataset.theme =
      themePreference === "system"
        ? prefersDark
          ? "dark"
          : "light"
        : themePreference;
  }

  private handleSystemThemeChange = (): void => {
    if (this.getPreference() === "system") {
      this.apply();
    }
  };

  private bindSystemThemeChanges(): void {
    if (typeof window.matchMedia !== "function") return;

    this.systemThemeQuery?.removeEventListener(
      "change",
      this.handleSystemThemeChange,
    );
    this.systemThemeQuery = window.matchMedia("(prefers-color-scheme: dark)");
    this.systemThemeQuery.addEventListener(
      "change",
      this.handleSystemThemeChange,
    );
  }
}
