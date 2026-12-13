import { IThemeStorage } from "../storage/IGameStorage";
import { ThemeSettings } from "./ThemeSettings";

describe("ThemeSettings", () => {
  let mockGameStorage: jest.Mocked<IThemeStorage>;

  beforeEach(() => {
    localStorage.clear();
    mockGameStorage = {
      getThemePreference: jest.fn(() => {
        const preference = localStorage.getItem("themePreference");
        return preference === "light" ||
          preference === "dark" ||
          preference === "system"
          ? preference
          : null;
      }),
      setThemePreference: jest.fn((preference) => {
        localStorage.setItem("themePreference", preference);
      }),
    };
  });

  afterEach(() => {
    localStorage.clear();
  });

  test("defaults to the system preference when none is saved", () => {
    const themeSettings = new ThemeSettings(mockGameStorage);

    expect(themeSettings.get()).toBe("system");
  });

  test("saves and reloads the selected preference", () => {
    const themeSettings = new ThemeSettings(mockGameStorage);
    themeSettings.set("dark");

    expect(localStorage.getItem("themePreference")).toBe("dark");
    expect(new ThemeSettings(mockGameStorage).get()).toBe("dark");
  });
});
