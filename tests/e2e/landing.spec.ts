import { expect, test } from "../baseTest";
import {
  defaultProgress,
  defaultStats,
  Move,
  Participant,
  Progress,
  Stats,
} from "../utils/data";
import { seedStorage } from "../utils/localStorageSeed";

test("the title logo swaps with accessible title text on hover", async ({
  landingPage,
  page,
}) => {
  const heading = page.getByRole("heading", {
    name: "Rock Paper Scissors Tara",
  });

  await expect(heading).toBeVisible();
  await expect(landingPage.titleLogo).toHaveJSProperty("naturalWidth", 966);
  await expect(landingPage.titleLogo).toHaveCSS("opacity", "1");
  await expect(landingPage.titleText).toHaveCSS("opacity", "0");

  await heading.hover();

  await expect(landingPage.titleLogo).toHaveCSS("opacity", "0");
  await expect(landingPage.titleText).toHaveCSS("opacity", "1");

  await page.mouse.move(0, 0);

  await expect(landingPage.titleLogo).toHaveCSS("opacity", "1");
  await expect(landingPage.titleText).toHaveCSS("opacity", "0");
});

test("the title logo and text stack on touch-sized screens", async ({
  browser,
  browserName,
  baseURL,
}) => {
  test.skip(browserName !== "chromium", "Mobile emulation uses Chromium.");
  if (!baseURL) throw new Error("Playwright baseURL is not configured.");

  const context = await browser.newContext({
    baseURL,
    hasTouch: true,
    isMobile: true,
    viewport: { width: 375, height: 667 },
  });

  try {
    const page = await context.newPage();
    await page.goto("/");
    await seedStorage(page, {
      progress: { match: 2, round: 2 },
      playerStats: { health: 100 },
      computerStats: { health: 100 },
    });

    expect(
      await page.evaluate(() => window.matchMedia("(hover: none)").matches),
    ).toBe(true);

    const heading = page.getByRole("heading", {
      name: "Rock Paper Scissors Tara",
    });
    const titleLogo = page.locator(".title-logo");
    const titleText = page.locator(".title-text");
    const continueButton = page.getByRole("button", {
      name: "Continue Match",
      exact: true,
    });
    const settingsButton = page.getByRole("button", {
      name: "Settings",
      exact: true,
    });
    const howToPlayButton = page.getByRole("button", {
      name: "How to Play",
      exact: true,
    });
    const resetButton = page.getByRole("button", {
      name: "Reset Game",
      exact: true,
    });
    const aboutButton = page.getByRole("button", {
      name: "About",
      exact: true,
    });

    await expect(heading).toBeVisible();
    await expect(titleLogo).toHaveJSProperty("naturalWidth", 966);
    await expect(titleLogo).toHaveCSS("opacity", "1");
    await expect(titleText).toHaveCSS("opacity", "1");
    await Promise.all([
      expect(continueButton).toBeInViewport(),
      expect(howToPlayButton).toBeInViewport(),
      expect(settingsButton).toBeInViewport(),
      expect(aboutButton).toBeInViewport(),
      expect(resetButton).toBeInViewport(),
    ]);

    const layoutByTheme = await page.evaluate(() =>
      ["light", "dark"].map((theme) => {
        document.documentElement.dataset.theme = theme;
        const image = document.querySelector(".title-logo")!;
        const text = document.querySelector(".title-text")!;
        const imageBounds = image.getBoundingClientRect();
        const textBounds = text.getBoundingClientRect();
        return {
          theme,
          imageOpacity: getComputedStyle(image).opacity,
          textOpacity: getComputedStyle(text).opacity,
          textBelowImage: textBounds.top >= imageBounds.bottom,
          hasHorizontalScroll:
            document.documentElement.scrollWidth > window.innerWidth,
          fitsVertically:
            document.documentElement.scrollHeight <= window.innerHeight,
        };
      }),
    );

    expect(layoutByTheme).toEqual([
      {
        theme: "light",
        imageOpacity: "1",
        textOpacity: "1",
        textBelowImage: true,
        hasHorizontalScroll: false,
        fitsVertically: true,
      },
      {
        theme: "dark",
        imageOpacity: "1",
        textOpacity: "1",
        textBelowImage: true,
        hasHorizontalScroll: false,
        fitsVertically: true,
      },
    ]);

    const howToPlayDialog = page.getByRole("dialog", {
      name: "How to Play",
    });
    for (const theme of ["light", "dark"]) {
      await page.evaluate((selectedTheme) => {
        document.documentElement.dataset.theme = selectedTheme;
      }, theme);
      await howToPlayButton.click();
      await expect(howToPlayDialog).toBeInViewport({ ratio: 1 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth,
        ),
      ).toBe(false);
      await page
        .getByRole("dialog", { name: "How to Play" })
        .getByRole("button", { name: "Close", exact: true })
        .click();
      await expect(howToPlayDialog).toBeHidden();
    }
  } finally {
    await context.close();
  }
});

test("opens and closes How to Play from the menu", async ({
  landingPage,
  page,
}) => {
  await landingPage.openHowToPlay();
  await landingPage.verifyHowToPlayDialogVisible();
  await expect(
    landingPage.howToPlayDialog.locator(".how-to-play-list > li"),
  ).toHaveCount(3);

  await landingPage.closeHowToPlay();
  await landingPage.verifyHowToPlayDialogVisible(false);
  await expect(landingPage.howToPlayButton).toBeFocused();

  await landingPage.openHowToPlay();
  await page.keyboard.press("Escape");
  await landingPage.verifyHowToPlayDialogVisible(false);
  await expect(landingPage.howToPlayButton).toBeFocused();
});

test("opens and closes About from the menu", async ({ page }) => {
  const aboutButton = page.getByRole("button", {
    name: "About",
    exact: true,
  });
  const aboutDialog = page.getByRole("dialog", { name: "About" });

  await aboutButton.click();
  await expect(aboutDialog).toBeVisible();
  await expect(aboutDialog).toContainText(
    "This is a capstone project, learn more here.",
  );

  await aboutDialog.getByRole("button", { name: "Close", exact: true }).click();
  await expect(aboutDialog).toBeHidden();
  await expect(aboutButton).toBeFocused();

  await aboutButton.click();
  await page.keyboard.press("Escape");
  await expect(aboutDialog).toBeHidden();
  await expect(aboutButton).toBeFocused();
});

test("loads default match UI with no saved game state", async ({
  gamePage,
  landingPage,
}) => {
  await test.step("Start match from landing page", async () => {
    await landingPage.verifyHeadingVisible();
    await landingPage.verifyResetButtonVisible(false);
    await landingPage.startMatch();
    await landingPage.verifyHeadingVisible(false);
  });

  await test.step("Verify default initial game state", async () => {
    await Promise.all([
      gamePage.verifyStats(Participant.PLAYER, defaultStats),
      gamePage.verifyProgress(defaultProgress),
      gamePage.verifyStats(Participant.COMPUTER, defaultStats),
      gamePage.verifyPlayerButtonsVisible(),
      gamePage.verifyTaraEnabled(false),
    ]);
  });
});

test("loads custom match UI with seeded game state", async ({
  gamePage,
  landingPage,
  seed,
}) => {
  const expectedProgress: Progress = {
    match: 2,
    round: 2,
    matchLimit: 99,
  };

  const expectedPlayerStats: Stats = {
    availableTaraMoves: 3,
    commonMove: Move.ROCK,
    health: 100,
    wins: 1,
  };

  const expectedComputerStats: Stats = {
    availableTaraMoves: 0,
    commonMove: Move.SCISSORS,
    health: 50,
    wins: 0,
  };

  await seed({
    progress: expectedProgress,
    playerStats: expectedPlayerStats,
    computerStats: expectedComputerStats,
  });

  await test.step("Continue match from landing page", async () => {
    await landingPage.verifyHeadingVisible();
    await landingPage.continueMatch();
    await landingPage.verifyHeadingVisible(false);
  });

  await test.step("Verify UI renders with expected progress and stats", async () => {
    await Promise.all([
      gamePage.verifyStats(Participant.PLAYER, expectedPlayerStats),
      gamePage.verifyProgress(expectedProgress),
      gamePage.verifyStats(Participant.COMPUTER, expectedComputerStats),
      gamePage.verifyPlayerButtonsVisible(),
      gamePage.verifyTaraEnabled(),
    ]);
  });
});

test("resets an active game to default state", async ({
  gamePage,
  landingPage,
  page,
  seed,
}) => {
  const customProgress: Progress = { match: 4, round: 5, matchLimit: 99 };
  const customPlayerStats: Stats = {
    availableTaraMoves: 2,
    commonMove: null,
    health: 90,
    wins: 3,
  };
  const customComputerStats: Stats = {
    availableTaraMoves: 1,
    commonMove: Move.ROCK,
    health: 30,
    wins: 1,
  };

  await seed({
    progress: customProgress,
    playerStats: customPlayerStats,
    computerStats: customComputerStats,
  });

  await test.step("Verify seeded game allows continuation", async () => {
    await landingPage.verifyStartButtonVisible(false);
    await landingPage.verifyContinueButtonVisible(true);
    await landingPage.verifyResetButtonVisible(true);

    await landingPage.continueMatch();

    await gamePage.verifyProgress(customProgress);
    await gamePage.verifyStats(Participant.PLAYER, customPlayerStats);
    await gamePage.verifyStats(Participant.COMPUTER, customComputerStats);
    await gamePage.verifyTaraEnabled(true);
  });

  await test.step("Reset game state", async () => {
    await page.reload();
    await landingPage.resetGame();
  });

  await test.step("Verify game defaults are restored", async () => {
    await landingPage.verifyContinueButtonVisible(false);
    await landingPage.verifyResetButtonVisible(false);

    await landingPage.startMatch();

    await gamePage.verifyProgress(defaultProgress);
    await gamePage.verifyStats(Participant.PLAYER, defaultStats);
    await gamePage.verifyStats(Participant.COMPUTER, defaultStats);
    await gamePage.verifyTaraEnabled(false);
  });
});
