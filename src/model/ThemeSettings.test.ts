import { IGameStorage } from "../storage/IGameStorage";
import { createMockGameStorage } from "../test/mockGameStorage";
import { ThemeSettings } from "./ThemeSettings";

describe("ThemeSettings", () => {
  let mockGameStorage: jest.Mocked<IGameStorage>;

  beforeEach(() => {
    localStorage.clear();
    mockGameStorage = createMockGameStorage();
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
