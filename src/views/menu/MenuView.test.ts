import MenuView from "./MenuView";
import { IModal, ModalOptions } from "../../components/modal/IModal";

describe("MenuView", () => {
  let view: MenuView;
  let container: HTMLElement;
  let modal: jest.Mocked<IModal>;

  const getStartBtn = () =>
    document.getElementById("start") as HTMLButtonElement;
  const getResetBtn = () =>
    document.getElementById("reset-game-state") as HTMLButtonElement;
  const getSettingsBtn = () =>
    document.getElementById("open-settings") as HTMLButtonElement;
  const getAboutBtn = () =>
    document.getElementById("open-about") as HTMLButtonElement;

  beforeEach(() => {
    document.body.innerHTML = `
      <section id="main-menu" class="menu-view"></section>
    `;
    container = document.getElementById("main-menu")!;

    modal = { open: jest.fn(), close: jest.fn() };
    view = new MenuView(modal);

    view.render({
      isMatchActive: false,
      hasDataToReset: true,
      themePreference: "system",
      matchLimit: 99,
    });
  });

  describe("Rendering Logic", () => {
    test.each([false, true])(
      "renders the logo and title text when isMatchActive is %s",
      (isMatchActive) => {
        view.render({
          isMatchActive,
          hasDataToReset: true,
          themePreference: "system",
          matchLimit: 99,
        });

        const title = document.getElementById("game-title");
        const logos = title?.querySelectorAll("img.title-logo");
        const titleText = title?.querySelector("span.title-text");

        expect(logos).toHaveLength(1);
        expect(logos?.[0]?.getAttribute("alt")).toBe("");
        expect(logos?.[0]?.getAttribute("width")).toBe("966");
        expect(logos?.[0]?.getAttribute("height")).toBe("900");
        expect(titleText?.textContent).toBe("Rock Paper Scissors Tara");
      },
    );

    test("keeps the title markup identical between start and continue states", () => {
      const startStateMarkup = container.innerHTML;
      const titleMarkup = document.getElementById("game-title")?.outerHTML;

      view.updateMenu({ isMatchActive: true });

      expect(document.getElementById("game-title")?.outerHTML).toBe(
        titleMarkup,
      );
      expect(getStartBtn().textContent?.trim()).toBe("Continue Match");
      expect(container.innerHTML.replace("Continue Match", "Start Match")).toBe(
        startStateMarkup,
      );
    });

    test("sets correct text for 'Start' vs 'Continue'", () => {
      expect(getStartBtn().textContent?.trim()).toBe("Start Match");

      view.updateMenu({ isMatchActive: true });
      expect(getStartBtn().textContent?.trim()).toBe("Continue Match");
    });

    test("renders reset button when there is data to reset", () => {
      expect(getResetBtn()).toBeTruthy();
    });

    test("places Settings between Start and Reset Game State", () => {
      const buttonIds = Array.from(
        container.querySelectorAll<HTMLButtonElement>(".menu-controls button"),
      ).map((button) => button.id);

      expect(buttonIds).toEqual([
        "start",
        "open-how-to-play",
        "open-settings",
        "open-about",
        "reset-game-state",
      ]);
    });

    test.each([
      { hasDataToReset: false, isMatchActive: false },
      { hasDataToReset: true, isMatchActive: true },
    ])(
      "renders How to Play when hasDataToReset is $hasDataToReset and isMatchActive is $isMatchActive",
      ({ hasDataToReset, isMatchActive }) => {
        view.updateMenu({ hasDataToReset, isMatchActive });

        expect(container.querySelector("#open-how-to-play")).toBeTruthy();
      },
    );

    test("opens How to Play without a bound handler", () => {
      document
        .getElementById("open-how-to-play")
        ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));

      expect(modal.open).toHaveBeenCalledTimes(1);
      const options = modal.open.mock.calls[0][0];
      expect(options).toMatchObject({
        title: "How to Play",
        message: "Rock beats Scissors, Scissors beats Paper, Paper beats Rock.",
        actions: [],
      });
      expect(options.content?.matches("ul.how-to-play-list")).toBe(true);
      const listItems = options.content?.querySelectorAll(
        "ul.how-to-play-list > li",
      );
      expect(listItems).toHaveLength(3);
      expect(
        Array.from(listItems ?? []).map((item) => item.textContent),
      ).toEqual([
        "Tara: Beats Rock, Paper, and Scissors.",
        "Habit: Adapts when you repeat a move, so mix up your picks.",
        "Win: Win more matches than the computer, or take an unbeatable lead early.",
      ]);
      expect(listItems?.[0]?.querySelector("strong")?.textContent).toBe(
        "Tara:",
      );
      expect(listItems?.[1]?.querySelector("strong")?.textContent).toBe(
        "Habit:",
      );
      expect(listItems?.[2]?.querySelector("strong")?.textContent).toBe("Win:");
    });

    test("does not render reset button when there is no data to reset", () => {
      view.updateMenu({ hasDataToReset: false });

      expect(document.getElementById("reset-game-state")).toBeNull();
    });
  });

  describe("Visibility & State", () => {
    test("controls CSS hidden class", () => {
      view.toggleMenuVisibility(false);
      expect(container.classList.contains("hidden")).toBe(true);

      view.toggleMenuVisibility(true);
      expect(container.classList.contains("hidden")).toBe(false);
    });
  });

  describe("Interaction Bindings", () => {
    test("opens the About modal", () => {
      getAboutBtn().click();

      expect(modal.open).toHaveBeenCalledTimes(1);
      const options = modal.open.mock.calls[0][0] as ModalOptions;
      expect(options.title).toBe("About");
      expect(options.actions).toEqual([]);
      expect(options.content?.className).toBe("about-copy");
      expect(options.content?.textContent).toContain(
        "This is a capstone project, learn more",
      );

      const link = options.content?.querySelector<HTMLAnchorElement>("a");
      expect(link?.href).toBe(
        "https://taratimmerman.github.io/portfolio/rock-paper-scissors-tara",
      );
      expect(link?.target).toBe("_blank");
      expect(link?.rel).toBe("noopener noreferrer");
    });

    test("triggers 'Start' handler on click", () => {
      const handler = jest.fn();
      view.bindStartMatch(handler);

      getStartBtn().click();
      expect(handler).toHaveBeenCalled();
    });

    test("keeps the start handler after re-rendering the menu", () => {
      const handler = jest.fn();
      view.bindStartMatch(handler);

      view.updateMenu({ isMatchActive: true });
      getStartBtn().click();

      expect(handler).toHaveBeenCalledTimes(1);
    });

    test("replaces a previously bound start handler", () => {
      const firstHandler = jest.fn();
      const secondHandler = jest.fn();
      view.bindStartMatch(firstHandler);
      view.bindStartMatch(secondHandler);

      getStartBtn().click();

      expect(firstHandler).not.toHaveBeenCalled();
      expect(secondHandler).toHaveBeenCalledTimes(1);
    });

    test("triggers 'Reset' handler on click", () => {
      const handler = jest.fn();
      view.bindResetGame(handler);

      getResetBtn().click();

      expect(handler).not.toHaveBeenCalled();
      expect(modal.open).toHaveBeenCalledWith(
        expect.objectContaining({
          title: expect.any(String),
          actions: expect.arrayContaining([
            expect.objectContaining({ id: "cancel" }),
            expect.objectContaining({ id: "reset" }),
          ]),
          initialFocusActionId: "cancel",
        }),
      );

      const options = modal.open.mock.calls[0][0] as ModalOptions;
      options.actions.find((action) => action.id === "reset")?.onSelect();
      expect(handler).toHaveBeenCalledTimes(1);
    });

    test("emits Settings clicks and theme preference changes", () => {
      const settingsHandler = jest.fn();
      const themeHandler = jest.fn();
      view.bindSettings(settingsHandler);
      view.bindThemePreference(themeHandler);
      view.updateMenu({ hasDataToReset: false });

      getSettingsBtn().click();
      expect(settingsHandler).toHaveBeenCalledTimes(1);

      view.openSettings();
      const options = modal.open.mock.calls[0][0] as ModalOptions;
      const darkOption =
        options.content?.querySelector<HTMLInputElement>("#theme-dark");
      const defaultMatchLimit =
        options.content?.querySelector<HTMLInputElement>("#match-limit-99");
      expect(options.title).toBe("Settings");
      expect(options.message).toBe("Adjust your game settings.");
      expect(options.content?.querySelectorAll("fieldset")).toHaveLength(2);
      expect(options.content?.querySelector("#theme-options")).toBeTruthy();
      expect(
        options.content?.querySelector("#match-limit-options"),
      ).toBeTruthy();

      if (!darkOption) throw new Error("Dark theme option was not rendered");
      if (!defaultMatchLimit) {
        throw new Error("Default match length option was not rendered");
      }

      expect(defaultMatchLimit.checked).toBe(true);
      darkOption.checked = true;
      darkOption.dispatchEvent(new Event("change", { bubbles: true }));
      expect(themeHandler).toHaveBeenCalledWith("dark");
    });

    test("emits match limit changes and disables the group when game data exists", () => {
      const matchLimitHandler = jest.fn();
      view.bindMatchLimit(matchLimitHandler);
      view.updateMenu({ hasDataToReset: false });
      view.openSettings();

      const options = modal.open.mock.calls[0][0] as ModalOptions;
      const group = options.content?.querySelector<HTMLFieldSetElement>(
        "#match-limit-options",
      );
      const nineMatches =
        options.content?.querySelector<HTMLInputElement>("#match-limit-9");
      if (!group || !nineMatches) {
        throw new Error("Match length options were not rendered");
      }

      expect(group.disabled).toBe(false);
      nineMatches.checked = true;
      nineMatches.dispatchEvent(new Event("change", { bubbles: true }));
      expect(matchLimitHandler).toHaveBeenCalledWith(9);

      view.updateMenu({ hasDataToReset: true });
      view.openSettings();

      const lockedOptions = modal.open.mock.calls[1][0] as ModalOptions;
      const lockedGroup =
        lockedOptions.content?.querySelector<HTMLFieldSetElement>(
          "#match-limit-options",
        );
      expect(lockedGroup?.disabled).toBe(true);
      expect(lockedOptions.content?.textContent).toContain(
        "Reset the game to change the match length.",
      );
    });
  });
});
