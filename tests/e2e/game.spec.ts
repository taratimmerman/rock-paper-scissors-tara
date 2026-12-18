import { expect, test } from "../baseTest";
import {
  defaultProgress,
  defaultStats,
  Move,
  Participant,
  Progress,
  Stats,
} from "../utils/data";

interface RoundTestCase {
  description: string;
  movePlayer: Move;
  moveComputer: Move;
  expectedWinner: Participant;
}

// ==========================================
// 1. STATE FACTORIES
// ==========================================

function getRound1ExpectedStats(winner: Participant) {
  const playerWon = winner === Participant.PLAYER;
  return {
    playerStats: {
      availableTaraMoves: playerWon ? 1 : 0,
      commonMove: null,
      health: playerWon ? 100 : 50,
      wins: 0,
    },
    computerStats: {
      availableTaraMoves: playerWon ? 0 : 1,
      commonMove: null,
      health: playerWon ? 50 : 100,
      wins: 0,
    },
  };
}

function getRound2ExpectedStats(
  winner: Participant,
  initialPlayerStats: Stats,
  initialComputerStats: Stats,
) {
  const playerWon = winner === Participant.PLAYER;
  return {
    playerStats: {
      availableTaraMoves: playerWon ? 0 : 1,
      commonMove: initialPlayerStats.commonMove,
      health: playerWon ? 100 : 30,
      wins: playerWon ? 2 : 1,
    },
    computerStats: {
      availableTaraMoves: playerWon ? 1 : 0,
      commonMove: initialComputerStats.commonMove,
      health: playerWon ? 0 : 50,
      wins: 1,
    },
  };
}

// ==========================================
// ROUND 1 TESTS
// ==========================================

const round1TestCases: RoundTestCase[] = [
  {
    description: "Player PAPER engulfs Computer ROCK",
    movePlayer: Move.PAPER,
    moveComputer: Move.ROCK,
    expectedWinner: Participant.PLAYER,
  },
  {
    description: "Player ROCK crushes Computer SCISSORS",
    movePlayer: Move.ROCK,
    moveComputer: Move.SCISSORS,
    expectedWinner: Participant.PLAYER,
  },
  {
    description: "Player SCISSORS cuts Computer PAPER",
    movePlayer: Move.SCISSORS,
    moveComputer: Move.PAPER,
    expectedWinner: Participant.PLAYER,
  },
  {
    description: "Computer ROCK crushes Player SCISSORS",
    movePlayer: Move.SCISSORS,
    moveComputer: Move.ROCK,
    expectedWinner: Participant.COMPUTER,
  },
];

test("persists match length and locks it until game data is reset", async ({
  gamePage,
  landingPage,
  page,
  seed,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.getByRole("button", { name: "Settings" }).click();

  const dialog = page.getByRole("dialog");
  const matchLengthGroup = dialog.getByRole("group", { name: "Match length" });
  const nineMatches = matchLengthGroup.getByRole("radio", {
    name: "9 matches",
    exact: true,
  });
  const thirtyOneMatches = matchLengthGroup.getByRole("radio", {
    name: "31 matches",
  });
  const ninetyNineMatches = matchLengthGroup.getByRole("radio", {
    name: "99 matches",
  });

  await expect(dialog).toContainText("Adjust your game settings.");
  await expect(ninetyNineMatches).toBeChecked();
  await ninetyNineMatches.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(thirtyOneMatches).toBeChecked();

  await nineMatches.focus();
  await page.keyboard.press("Space");
  await expect(nineMatches).toBeChecked();

  const dialogBox = await dialog.boundingBox();
  expect(dialogBox).not.toBeNull();
  if (!dialogBox) throw new Error("Settings dialog was not visible");
  expect(dialogBox.x).toBeGreaterThanOrEqual(0);
  expect(dialogBox.y).toBeGreaterThanOrEqual(0);
  expect(dialogBox.x + dialogBox.width).toBeLessThanOrEqual(375);
  expect(dialogBox.y + dialogBox.height).toBeLessThanOrEqual(667);
  expect(
    await dialog.evaluate(
      (element) => element.scrollHeight <= element.clientHeight + 1,
    ),
  ).toBe(true);

  await page.reload();
  await page.getByRole("button", { name: "Settings" }).click();
  const reloadedGroup = page
    .getByRole("dialog")
    .getByRole("group", { name: "Match length" });
  await expect(
    reloadedGroup.getByRole("radio", { name: "9 matches", exact: true }),
  ).toBeChecked();
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).click();

  await seed({
    matchLimit: 9,
    progress: { match: 1, round: 1 },
    playerStats: { health: 0 },
    computerStats: { health: 100 },
  });
  await landingPage.continueMatch();
  await gamePage.verifyHomeButtonVisible();
  await gamePage.goHome();

  await page.getByRole("button", { name: "Settings" }).click();
  const lockedDialog = page.getByRole("dialog");
  const lockedGroup = lockedDialog.getByRole("group", {
    name: "Match length",
  });
  await expect(lockedGroup).toHaveAttribute("disabled", "");
  await expect(lockedGroup.locator("input").first()).toBeDisabled();
  await expect(lockedDialog).toContainText(
    "Reset the game to change the match length.",
  );
  await expect(
    lockedDialog.getByRole("radio", { name: "System", exact: true }),
  ).toBeFocused();
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).click();

  await landingPage.resetGame();
  await page.getByRole("button", { name: "Settings" }).click();
  const resetGroup = page
    .getByRole("dialog")
    .getByRole("group", { name: "Match length" });
  await expect(resetGroup).not.toHaveAttribute("disabled");
  await expect(resetGroup.locator("input").first()).toBeEnabled();
  await expect(
    resetGroup.getByRole("radio", { name: "9 matches", exact: true }),
  ).toBeChecked();
});

test.describe("Round 1", () => {
  test.beforeEach(async ({ landingPage }) => {
    await landingPage.startMatch();
  });

  for (const {
    description,
    movePlayer,
    moveComputer,
    expectedWinner,
  } of round1TestCases) {
    test(description, async ({ gamePage }) => {
      const isPlayerWinner = expectedWinner === Participant.PLAYER;
      const { playerStats, computerStats } =
        getRound1ExpectedStats(expectedWinner);
      const expectedProgress: Progress = {
        match: 1,
        round: 2,
        matchLimit: 99,
      };

      await test.step("Verify default initial game state", async () => {
        await Promise.all([
          gamePage.verifyStats(Participant.PLAYER, defaultStats),
          gamePage.verifyProgress(defaultProgress),
          gamePage.verifyStats(Participant.COMPUTER, defaultStats),
          gamePage.verifyStatus("Choose your attack!"),
        ]);
      });

      await test.step(`Participant moves: Player (${movePlayer}) vs Computer (${moveComputer})`, async () => {
        await gamePage.setComputerMove(moveComputer);
        await gamePage.choosePlayerAction(movePlayer);
        await gamePage.verifyStatus(
          new RegExp(
            `you played ${movePlayer}. computer played ${moveComputer}.`,
            "i",
          ),
        );
      });

      await test.step("Verify updated game state", async () => {
        await gamePage.verifyAnnouncement(
          new RegExp(`${expectedWinner} lands a blow`, "i"),
        );
        await gamePage.verifyStatus("Prepare your next move...");
        await gamePage.verifyStatus("Choose your attack!");

        if (isPlayerWinner) await gamePage.verifyTaraEnabled();

        await Promise.all([
          gamePage.verifyStats(Participant.PLAYER, playerStats),
          gamePage.verifyProgress(expectedProgress),
          gamePage.verifyStats(Participant.COMPUTER, computerStats),
        ]);
      });
    });
  }
});

test("Clips defeated cards to the arena interior", async ({
  gamePage,
  landingPage,
}) => {
  await landingPage.startMatch();

  const arenaContent = gamePage.page.locator(".arena-content");
  await expect(arenaContent).toHaveCSS("overflow", "visible");

  const playerCard = gamePage.page.locator("#reveal-player");
  await gamePage.setComputerMove(Move.ROCK);
  await gamePage.choosePlayerAction(Move.SCISSORS);

  await expect(playerCard).toHaveClass(/slide-in/);
  await gamePage.page.waitForTimeout(700);
  const startingCenterY = await playerCard.evaluate((card) => {
    const rect = card.getBoundingClientRect();
    return rect.top + rect.height / 2;
  });

  await expect(playerCard).toHaveClass(/card-defeated/);
  await expect(arenaContent).toHaveCSS("overflow", "clip");
  await gamePage.page.waitForTimeout(900);

  const defeatedCenterY = await playerCard.evaluate((card) => {
    const rect = card.getBoundingClientRect();
    return rect.top + rect.height / 2;
  });
  expect(Math.abs(defeatedCenterY - startingCenterY)).toBeLessThan(2);
});

// ==========================================
// ROUND 2 TESTS
// ==========================================

const round2TestCases: RoundTestCase[] = [
  {
    description: "Player TARA obliterates Computer ROCK",
    movePlayer: Move.TARA,
    moveComputer: Move.ROCK,
    expectedWinner: Participant.PLAYER,
  },
  {
    description: "Player TARA obliterates Computer PAPER",
    movePlayer: Move.TARA,
    moveComputer: Move.PAPER,
    expectedWinner: Participant.PLAYER,
  },
  {
    description: "Player TARA obliterates Computer SCISSORS",
    movePlayer: Move.TARA,
    moveComputer: Move.ROCK,
    expectedWinner: Participant.PLAYER,
  },
  {
    description: "Computer TARA obliterates Player ROCK",
    movePlayer: Move.ROCK,
    moveComputer: Move.TARA,
    expectedWinner: Participant.COMPUTER,
  },
];

test.describe("Round 2", () => {
  const round2Progress: Progress = { match: 3, round: 2, matchLimit: 99 };
  const initialPlayerStats: Stats = {
    availableTaraMoves: 1,
    commonMove: Move.PAPER,
    health: 100,
    wins: 1,
  };
  const initialComputerStats: Stats = {
    availableTaraMoves: 1,
    commonMove: Move.ROCK,
    health: 50,
    wins: 1,
  };

  test.beforeEach(async ({ landingPage, seed }) => {
    await seed({
      progress: round2Progress,
      playerStats: initialPlayerStats,
      computerStats: initialComputerStats,
    });
    await landingPage.continueMatch();
  });

  for (const {
    description,
    movePlayer,
    moveComputer,
    expectedWinner,
  } of round2TestCases) {
    test(description, async ({ gamePage }) => {
      const isPlayerWinner = expectedWinner === Participant.PLAYER;
      const { playerStats, computerStats } = getRound2ExpectedStats(
        expectedWinner,
        initialPlayerStats,
        initialComputerStats,
      );

      await test.step("Verify default initial game state", async () => {
        await Promise.all([
          gamePage.verifyStats(Participant.PLAYER, initialPlayerStats),
          gamePage.verifyProgress(round2Progress),
          gamePage.verifyStats(Participant.COMPUTER, initialComputerStats),
          gamePage.verifyStatus("Choose your attack!"),
          gamePage.verifyNewMatchButtonVisible(false),
        ]);
      });

      await test.step(`Participant moves: Player (${movePlayer}) vs Computer (${moveComputer})`, async () => {
        await gamePage.setComputerMove(moveComputer);
        await gamePage.choosePlayerAction(movePlayer);
        await gamePage.verifyStatus(
          new RegExp(
            `you played ${movePlayer}. computer played ${moveComputer}.`,
            "i",
          ),
        );
      });

      await test.step("Verify updated game state", async () => {
        await gamePage.verifyAnnouncement(
          new RegExp(`${expectedWinner} lands a blow`, "i"),
        );

        if (isPlayerWinner) {
          await gamePage.verifyAnnouncement(
            new RegExp(`${expectedWinner} won the match`, "i"),
          );
        }

        await Promise.all([
          gamePage.verifyStats(Participant.PLAYER, playerStats),
          gamePage.verifyProgress(round2Progress),
          gamePage.verifyStats(Participant.COMPUTER, computerStats),
          gamePage.verifyNewMatchButtonVisible(isPlayerWinner),
        ]);
      });
    });
  }
});

test("Match ends with a double KO", async ({ gamePage, landingPage, seed }) => {
  const sameMove = Move.PAPER;

  const initialStats: Stats = {
    availableTaraMoves: 1,
    commonMove: Move.PAPER,
    health: 10,
    wins: 1,
  };

  const initialProgress: Progress = {
    match: 2,
    round: 2,
    matchLimit: 99,
  };

  await seed({
    progress: initialProgress,
    playerStats: initialStats,
    computerStats: initialStats,
  });

  await landingPage.continueMatch();

  await test.step("Verify match initially 2", async () => {
    await Promise.all([
      gamePage.verifyStats(Participant.PLAYER, initialStats),
      gamePage.verifyProgress(initialProgress),
      gamePage.verifyStats(Participant.COMPUTER, initialStats),
      gamePage.verifyNewMatchButtonVisible(false),
    ]);
  });

  await test.step(`Participant moves: Player (${sameMove}) vs Computer (${sameMove})`, async () => {
    await gamePage.setComputerMove(sameMove);
    await gamePage.choosePlayerAction(sameMove);
    await gamePage.verifyStatus(
      new RegExp(`you played ${sameMove}. computer played ${sameMove}.`, "i"),
    );
  });

  await test.step("Verify match results in a double KO", async () => {
    const doubleKOText = new RegExp(`double ko`, "i");

    await gamePage.verifyAnnouncement(doubleKOText);
    await gamePage.verifyNewMatchButtonVisible();
  });
});

test("Match resolves by health when the round limit is reached", async ({
  gamePage,
  landingPage,
  seed,
}) => {
  const initialStats: Stats = {
    availableTaraMoves: 0,
    commonMove: Move.PAPER,
    health: 100,
    wins: 0,
  };
  const initialProgress: Progress = { match: 1, round: 99, matchLimit: 99 };

  await seed({
    progress: initialProgress,
    playerStats: initialStats,
    computerStats: { ...initialStats, health: 50 },
  });
  await landingPage.continueMatch();

  await gamePage.setComputerMove(Move.PAPER);
  await gamePage.choosePlayerAction(Move.PAPER);

  await test.step("Verify the higher-health participant wins the match", async () => {
    await expect(gamePage.announcementContainer).toContainText(
      /player won the match/i,
      { timeout: 15000 },
    );
    await gamePage.verifyStatus(
      "Round limit reached. Match resolved by remaining health.",
    );
    await gamePage.verifyProgress(initialProgress);
    await gamePage.verifyStats(Participant.PLAYER, {
      ...initialStats,
      health: 90,
      wins: 1,
    });
    await gamePage.verifyStats(Participant.COMPUTER, {
      ...initialStats,
      health: 40,
    });
    await gamePage.verifyNewMatchButtonVisible();
  });
});

test("Forced draw ends the match without awarding a win", async ({
  gamePage,
  landingPage,
  seed,
}) => {
  const initialStats: Stats = {
    availableTaraMoves: 0,
    commonMove: Move.PAPER,
    health: 70,
    wins: 0,
  };

  await seed({
    progress: { match: 1, round: 99 },
    playerStats: initialStats,
    computerStats: initialStats,
  });
  await landingPage.continueMatch();

  await gamePage.setComputerMove(Move.PAPER);
  await gamePage.choosePlayerAction(Move.PAPER);

  await expect(gamePage.announcementContainer).toContainText(
    /it's a draw! nobody wins!/i,
    { timeout: 15000 },
  );
  await gamePage.verifyStatus(
    "Round limit reached. Match resolved by remaining health.",
  );
  await gamePage.verifyNewMatchButtonVisible();
  await Promise.all([
    gamePage.verifyStats(Participant.PLAYER, { ...initialStats, health: 60 }),
    gamePage.verifyStats(Participant.COMPUTER, {
      ...initialStats,
      health: 60,
    }),
  ]);
});

test("the match-limit end shows only the homepage action", async ({
  gamePage,
  landingPage,
  seed,
}) => {
  await seed({
    matchLimit: 9,
    progress: { match: 9, round: 99 },
    playerStats: { health: 100, wins: 0 },
    computerStats: { health: 50, wins: 0 },
  });
  await landingPage.continueMatch();

  await gamePage.setComputerMove(Move.PAPER);
  await gamePage.choosePlayerAction(Move.PAPER);

  await expect(gamePage.announcementContainer).toContainText(
    "GAME OVER! YOU WIN!",
    { timeout: 15000 },
  );
  await gamePage.verifyStatus("Match limit reached. Game over.");
  await Promise.all([
    gamePage.verifyHomeButtonVisible(),
    gamePage.verifyNewMatchButtonVisible(false),
  ]);
  await expect(gamePage.newMatchButton).toHaveCount(0);
});

test("Checkmate ends the game after its announcement", async ({
  gamePage,
  landingPage,
  seed,
}) => {
  await seed({
    progress: { match: 91, round: 1 },
    playerStats: { health: 100, wins: 10 },
    computerStats: { health: 50, wins: 0 },
  });
  await landingPage.continueMatch();

  await gamePage.setComputerMove(Move.SCISSORS);
  await gamePage.choosePlayerAction(Move.ROCK);

  await expect(gamePage.announcementContainer).toContainText(
    "CHECKMATE! PLAYER TAKES THE GAME!",
    { timeout: 15000 },
  );
  await gamePage.verifyStatus("Checkmate at match 91 of 99. Game over.");
  await Promise.all([
    gamePage.verifyHomeButtonVisible(),
    gamePage.verifyNewMatchButtonVisible(false),
  ]);
  await expect(gamePage.announcementContainer).toContainText(
    "GAME OVER! YOU WIN!",
    { timeout: 15000 },
  );
  await gamePage.verifyStatus("Checkmate at match 91 of 99. Game over.");
  await expect(gamePage.newMatchButton).toHaveCount(0);
});

test("resolves a defeated match when continuing saved game", async ({
  gamePage,
  landingPage,
  seed,
}) => {
  await seed({
    matchLimit: 9,
    progress: { match: 8, round: 3 },
    playerStats: { health: 90, wins: 5 },
    computerStats: { health: 0, wins: 3 },
  });
  await landingPage.continueMatch();

  await expect(gamePage.announcementContainer).toContainText(
    "GAME OVER! YOU WIN!",
    { timeout: 15000 },
  );
  await gamePage.verifyStatus("Checkmate at match 8 of 9. Game over.");
});

test("uses a stored match limit in the checkmate message", async ({
  gamePage,
  landingPage,
  seed,
}) => {
  await gamePage.page.setViewportSize({ width: 375, height: 667 });
  await seed({
    matchLimit: 9,
    progress: { match: 5, round: 1 },
    playerStats: { health: 100, wins: 4 },
    computerStats: { health: 50, wins: 0 },
  });
  await landingPage.continueMatch();
  await gamePage.verifyProgress({ match: 5, round: 1, matchLimit: 9 });
  await expect(
    gamePage.progressMatchHeading.evaluate((heading) => {
      const range = document.createRange();
      range.selectNodeContents(heading);
      return range.getClientRects().length;
    }),
  ).resolves.toBe(1);

  await gamePage.setComputerMove(Move.SCISSORS);
  await gamePage.choosePlayerAction(Move.ROCK);

  await expect(gamePage.announcementContainer).toContainText(
    "CHECKMATE! PLAYER TAKES THE GAME!",
    { timeout: 15000 },
  );
  await gamePage.verifyStatus("Checkmate at match 5 of 9. Game over.");
});

test("shows the checkmate leader and danger glow", async ({
  gamePage,
  landingPage,
  seed,
}) => {
  await seed({
    progress: { match: 81, round: 1 },
    playerStats: { health: 100, wins: 10 },
    computerStats: { health: 100, wins: 0 },
  });
  await landingPage.continueMatch();

  await expect(gamePage.statsGlowState(Participant.PLAYER)).resolves.toBe(
    "leader",
  );
  await expect(gamePage.statsGlowState(Participant.COMPUTER)).resolves.toBe(
    "danger",
  );
});

test("does not glow when the checkmate lead is not close enough", async ({
  gamePage,
  landingPage,
  seed,
}) => {
  await seed({
    progress: { match: 81, round: 1 },
    playerStats: { health: 100, wins: 9 },
    computerStats: { health: 100, wins: 0 },
  });
  await landingPage.continueMatch();

  await expect(gamePage.statsGlowState(Participant.PLAYER)).resolves.toBe(
    "none",
  );
  await expect(gamePage.statsGlowState(Participant.COMPUTER)).resolves.toBe(
    "none",
  );
});

test("keeps the glow clear of the viewport edges on mobile", async ({
  gamePage,
  landingPage,
  seed,
}) => {
  await gamePage.page.setViewportSize({ width: 375, height: 667 });
  await seed({
    progress: { match: 81, round: 1 },
    playerStats: { health: 100, wins: 10 },
    computerStats: { health: 100, wins: 0 },
  });
  await landingPage.continueMatch();

  const layout = await gamePage.page.evaluate(() => {
    const panels = Array.from(document.querySelectorAll(".stats"));
    const readGlowShadows = (participant: "player" | "computer") => {
      const panel = document.getElementById(`${participant}-stats`)!;
      const intensity = panel.style.getPropertyValue("--glow");
      const active = getComputedStyle(panel).boxShadow;
      panel.style.setProperty("--glow", "1");
      const maximum = getComputedStyle(panel).boxShadow;
      panel.style.setProperty("--glow", intensity);
      return { active, maximum };
    };
    document.documentElement.dataset.theme = "light";
    const lightTheme = {
      dangerColor: getComputedStyle(document.documentElement)
        .getPropertyValue("--color-danger")
        .trim(),
      player: readGlowShadows("player"),
      computer: readGlowShadows("computer"),
    };
    document.documentElement.dataset.theme = "dark";
    const darkTheme = {
      dangerColor: getComputedStyle(document.documentElement)
        .getPropertyValue("--color-danger")
        .trim(),
      player: readGlowShadows("player"),
      computer: readGlowShadows("computer"),
    };

    return {
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: window.innerWidth,
      lightTheme,
      darkTheme,
      panelEdges: panels.map((panel) => {
        const { left, right } = panel.getBoundingClientRect();
        return { left, right };
      }),
    };
  });

  expect(layout.documentWidth).toBeLessThanOrEqual(layout.viewportWidth);
  expect(layout.panelEdges).toHaveLength(2);
  expect(layout.lightTheme.dangerColor).not.toBe(layout.darkTheme.dangerColor);
  for (const theme of [layout.lightTheme, layout.darkTheme]) {
    expect(theme.player.active).toMatch(/0px 0px (?!0px)[\d.]+px/);
    expect(theme.computer.active).toMatch(/0px 0px (?!0px)[\d.]+px/);
    expect(theme.player.maximum).not.toBe(theme.player.active);
    expect(theme.computer.maximum).not.toBe(theme.computer.active);
  }
  expect(layout.lightTheme.computer.active).not.toBe(
    layout.darkTheme.computer.active,
  );
  for (const { left, right } of layout.panelEdges) {
    expect(left).toBeGreaterThanOrEqual(40);
    expect(375 - right).toBeGreaterThanOrEqual(40);
  }
});

interface GameOutcomeTestCase {
  description: string;
  playerHealth: number;
  computerHealth: number;
  movePlayer: Move;
  moveComputer: Move;
  expectedAnnouncement: string;
}

const gameOutcomeTestCases: GameOutcomeTestCase[] = [
  {
    description: "player wins the game",
    playerHealth: 100,
    computerHealth: 1,
    movePlayer: Move.PAPER,
    moveComputer: Move.ROCK,
    expectedAnnouncement: "GAME OVER! YOU WIN!",
  },
  {
    description: "computer wins the game",
    playerHealth: 1,
    computerHealth: 100,
    movePlayer: Move.SCISSORS,
    moveComputer: Move.ROCK,
    expectedAnnouncement: "GAME OVER! YOU LOSE!",
  },
  {
    description: "the game ends in a draw",
    playerHealth: 10,
    computerHealth: 10,
    movePlayer: Move.PAPER,
    moveComputer: Move.PAPER,
    expectedAnnouncement: "GAME OVER! IT'S A DRAW!",
  },
];

for (const {
  description,
  playerHealth,
  computerHealth,
  movePlayer,
  moveComputer,
  expectedAnnouncement,
} of gameOutcomeTestCases) {
  test(`Final game outcome: ${description}`, async ({
    gamePage,
    landingPage,
    seed,
  }) => {
    const baseStats: Omit<Stats, "health"> = {
      availableTaraMoves: 0,
      commonMove: null,
      wins: 0,
    };

    await seed({
      progress: { match: 99, round: 2 },
      playerStats: { ...baseStats, health: playerHealth },
      computerStats: { ...baseStats, health: computerHealth },
    });
    await landingPage.continueMatch();

    await gamePage.setComputerMove(moveComputer);
    await gamePage.choosePlayerAction(movePlayer);

    await expect(gamePage.announcementContainer).toContainText(
      expectedAnnouncement,
      {
        timeout: 15000,
      },
    );
  });
}

test("an ordinary match end offers a new match and continues the game", async ({
  gamePage,
  landingPage,
  seed,
}) => {
  await seed({
    progress: { match: 2, round: 99 },
    playerStats: { health: 100, wins: 1 },
    computerStats: { health: 50, wins: 0 },
  });
  await landingPage.continueMatch();

  await gamePage.setComputerMove(Move.PAPER);
  await gamePage.choosePlayerAction(Move.PAPER);
  await expect(gamePage.announcementContainer).toContainText(
    /player won the match/i,
    { timeout: 15000 },
  );
  await Promise.all([
    gamePage.verifyHomeButtonVisible(),
    gamePage.verifyNewMatchButtonVisible(),
  ]);

  await gamePage.startNewMatch();

  await Promise.all([
    gamePage.verifyProgress({ match: 3, round: 1, matchLimit: 99 }),
    gamePage.verifyStats(Participant.PLAYER, { ...defaultStats, wins: 2 }),
    gamePage.verifyStats(Participant.COMPUTER, defaultStats),
    gamePage.verifyStatus("Choose your attack!"),
  ]);
});

for (const key of ["Enter", "Space"]) {
  test(`the homepage action is keyboard-activatable with ${key}`, async ({
    gamePage,
    landingPage,
    seed,
  }) => {
    await gamePage.page.setViewportSize({ width: 375, height: 667 });
    await seed({
      matchLimit: 9,
      progress: { match: 9, round: 99 },
      playerStats: { health: 100, wins: 0 },
      computerStats: { health: 50, wins: 0 },
    });
    await landingPage.continueMatch();

    await gamePage.setComputerMove(Move.PAPER);
    await gamePage.choosePlayerAction(Move.PAPER);
    await expect(gamePage.announcementContainer).toContainText(
      "GAME OVER! YOU WIN!",
      { timeout: 15000 },
    );

    await gamePage.homeButton.focus();
    await expect(gamePage.homeButton).toBeFocused();
    await gamePage.page.keyboard.press(key);

    await landingPage.verifyHeadingVisible();
  });
}

test("the single homepage action fits on a mobile viewport in both themes", async ({
  gamePage,
  landingPage,
  seed,
}) => {
  await gamePage.page.setViewportSize({ width: 375, height: 667 });
  await seed({
    matchLimit: 9,
    progress: { match: 9, round: 99 },
    playerStats: { health: 100, wins: 0 },
    computerStats: { health: 50, wins: 0 },
  });
  await landingPage.continueMatch();

  await gamePage.setComputerMove(Move.PAPER);
  await gamePage.choosePlayerAction(Move.PAPER);
  await expect(gamePage.announcementContainer).toContainText(
    "GAME OVER! YOU WIN!",
    { timeout: 15000 },
  );

  const layoutByTheme = await gamePage.page.evaluate(() => {
    const results: Record<
      string,
      { hasHorizontalScroll: boolean; fits: boolean }
    > = {};
    for (const theme of ["light", "dark"]) {
      document.documentElement.dataset.theme = theme;
      const button = document.getElementById("go-home")!;
      const bounds = button.getBoundingClientRect();
      results[theme] = {
        hasHorizontalScroll:
          document.documentElement.scrollWidth > window.innerWidth,
        fits: bounds.left >= 0 && bounds.right <= window.innerWidth,
      };
    }
    return results;
  });

  expect(layoutByTheme).toEqual({
    light: { hasHorizontalScroll: false, fits: true },
    dark: { hasHorizontalScroll: false, fits: true },
  });
});

test("Home returns to the landing menu after match over", async ({
  gamePage,
  landingPage,
  seed,
}) => {
  await seed({
    progress: { match: 99, round: 2 },
    playerStats: { health: 100, wins: 0 },
    computerStats: { health: 1, wins: 0 },
  });
  await landingPage.continueMatch();

  await gamePage.setComputerMove(Move.ROCK);
  await gamePage.choosePlayerAction(Move.PAPER);
  await expect(gamePage.announcementContainer).toContainText(
    "GAME OVER! YOU WIN!",
    { timeout: 15000 },
  );
  await Promise.all([
    gamePage.verifyHomeButtonVisible(),
    gamePage.verifyNewMatchButtonVisible(false),
  ]);

  await gamePage.goHome();

  await landingPage.verifyHeadingVisible();
  await landingPage.verifyStartButtonVisible();
  await landingPage.verifyContinueButtonVisible(false);
});
