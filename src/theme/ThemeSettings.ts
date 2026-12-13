import { IThemeStorage, ThemePreference } from "../storage/IGameStorage";

export class ThemeSettings {
  private preference: ThemePreference;

  constructor(private readonly gameStorage: IThemeStorage) {
    this.preference = this.gameStorage.getThemePreference() ?? "system";
  }

  get(): ThemePreference {
    return this.preference;
  }

  set(theme: ThemePreference): void {
    this.preference = theme;
    this.gameStorage.setThemePreference(theme);
  }
}
