/**
 * @jest-environment jsdom
 */
import { IThemeStorage } from "../storage/IGameStorage";
import { createMockMediaQueryList } from "../test/mockMatchMedia";
import { ThemeSettings } from "./ThemeSettings";
import { ThemeService } from "./ThemeService";

describe("ThemeService", () => {
  let originalMatchMedia: PropertyDescriptor | undefined;
  let storage: jest.Mocked<IThemeStorage>;
  let mediaQuery: ReturnType<typeof createMockMediaQueryList>;
  let service: ThemeService;

  beforeEach(() => {
    delete document.documentElement.dataset.theme;
    originalMatchMedia = Object.getOwnPropertyDescriptor(window, "matchMedia");
    mediaQuery = createMockMediaQueryList();
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: jest.fn(() => mediaQuery),
    });
    storage = {
      getThemePreference: jest.fn().mockReturnValue(null),
      setThemePreference: jest.fn(),
    };
    service = new ThemeService(new ThemeSettings(storage));
  });

  afterEach(() => {
    if (originalMatchMedia) {
      Object.defineProperty(window, "matchMedia", originalMatchMedia);
    } else {
      Reflect.deleteProperty(window, "matchMedia");
    }
  });

  test("applies the system preference and tracks system color changes", () => {
    mediaQuery.setMatches(true);

    service.initialize();

    expect(service.getPreference()).toBe("system");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(mediaQuery.listenerCount()).toBe(1);

    mediaQuery.setMatches(false);
    mediaQuery.fireChange();

    expect(document.documentElement.dataset.theme).toBe("light");
  });

  test("updates preference and does not follow system changes after selection", () => {
    service.initialize();

    service.setPreference("dark");
    expect(storage.setThemePreference).toHaveBeenCalledWith("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");

    mediaQuery.setMatches(false);
    mediaQuery.fireChange();

    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  test("resolves system preference to light when matchMedia is unavailable", () => {
    Reflect.deleteProperty(window, "matchMedia");

    service.initialize();

    expect(document.documentElement.dataset.theme).toBe("light");
  });

  test("removes the previous listener before adding a replacement", () => {
    service.initialize();
    service.initialize();

    expect(mediaQuery.listenerOperations).toEqual(["add", "remove", "add"]);
    expect(mediaQuery.listenerCount()).toBe(1);
  });
});
