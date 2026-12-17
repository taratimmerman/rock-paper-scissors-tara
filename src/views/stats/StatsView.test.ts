import { MOVES, MOVES_DATABASE } from "../../utils/dataUtils";
import StatsView from "./StatsView";
import { StatsViewData } from "./IStatsView";

describe("StatsView", () => {
  let view: StatsView;
  let defaultData: StatsViewData;

  beforeEach(() => {
    // 1. Scaffold only the mount point, just like the real index.html
    document.body.innerHTML = `<section id="game-stats"></section>`;

    view = new StatsView();

    // 2. Setup baseline data for rendering
    defaultData = {
      playerHealth: 100,
      computerHealth: 100,
      playerScore: 0,
      computerScore: 0,
      playerTara: 0,
      computerTara: 0,
      playerMostCommonMove: null,
      computerMostCommonMove: null,
      glow: { player: "none", computer: "none", intensity: 0 },
      matchNumber: 1,
      matchLimit: 99,
      roundNumber: 1,
    };
  });

  describe("toggleGameStatsVisibility()", () => {
    test("adds or removes the hidden class on the main stats container", () => {
      // Must update first so the parent element is cached
      view.update(defaultData);
      const statsContainer = document.getElementById("game-stats")!;

      view.toggleGameStatsVisibility(false);
      expect(statsContainer.classList.contains("hidden")).toBe(true);

      view.toggleGameStatsVisibility(true);
      expect(statsContainer.classList.contains("hidden")).toBe(false);
    });
  });

  describe("update()", () => {
    test("renders active glow states on first render", () => {
      view.update({
        ...defaultData,
        glow: { player: "leader", computer: "danger", intensity: 0.5 },
      });

      const playerPanel = document.getElementById("player-stats")!;
      const computerPanel = document.getElementById("computer-stats")!;
      const playerStatus = playerPanel.querySelector(".glow-status")!;
      const computerStatus = computerPanel.querySelector(".glow-status")!;

      expect(playerPanel.dataset.glow).toBe("leader");
      expect(playerPanel.style.getPropertyValue("--glow")).toBe("0.5");
      expect(playerPanel.querySelectorAll(".glow-status")).toHaveLength(1);
      expect(playerStatus.textContent).toBe("Close to winning by checkmate");
      expect(playerStatus.classList.contains("visually-hidden")).toBe(true);
      expect(playerStatus.classList.contains("hidden")).toBe(false);
      expect(computerPanel.dataset.glow).toBe("danger");
      expect(computerPanel.style.getPropertyValue("--glow")).toBe("0.5");
      expect(computerPanel.querySelectorAll(".glow-status")).toHaveLength(1);
      expect(computerStatus.textContent).toBe("In danger of checkmate");
      expect(computerStatus.classList.contains("visually-hidden")).toBe(true);
      expect(computerStatus.classList.contains("hidden")).toBe(false);
    });

    test("renders glow state and keeps hidden status spans in place across updates", () => {
      view.update(defaultData);

      const playerPanel = document.getElementById("player-stats")!;
      const computerPanel = document.getElementById("computer-stats")!;
      const playerStatus = playerPanel.querySelector(".glow-status")!;
      const computerStatus = computerPanel.querySelector(".glow-status")!;

      expect(playerPanel.querySelectorAll(".glow-status")).toHaveLength(1);
      expect(computerPanel.querySelectorAll(".glow-status")).toHaveLength(1);
      expect(playerPanel.dataset.glow).toBe("none");
      expect(playerPanel.style.getPropertyValue("--glow")).toBe("0");
      expect(playerStatus.classList.contains("hidden")).toBe(true);
      expect(computerPanel.dataset.glow).toBe("none");
      expect(computerPanel.style.getPropertyValue("--glow")).toBe("0");
      expect(computerStatus.classList.contains("hidden")).toBe(true);

      view.update({
        ...defaultData,
        glow: { player: "leader", computer: "danger", intensity: 0.5 },
      });

      expect(document.getElementById("player-stats")).toBe(playerPanel);
      expect(document.getElementById("computer-stats")).toBe(computerPanel);
      expect(playerPanel.dataset.glow).toBe("leader");
      expect(playerPanel.style.getPropertyValue("--glow")).toBe("0.5");
      expect(playerStatus.textContent).toBe("Close to winning by checkmate");
      expect(playerStatus.classList.contains("hidden")).toBe(false);
      expect(computerPanel.dataset.glow).toBe("danger");
      expect(computerPanel.style.getPropertyValue("--glow")).toBe("0.5");
      expect(computerStatus.textContent).toBe("In danger of checkmate");
      expect(computerStatus.classList.contains("hidden")).toBe(false);

      view.update(defaultData);

      expect(playerPanel.dataset.glow).toBe("none");
      expect(playerPanel.style.getPropertyValue("--glow")).toBe("0");
      expect(playerStatus.textContent).toBe("Close to winning by checkmate");
      expect(playerStatus.classList.contains("hidden")).toBe(true);
      expect(computerPanel.dataset.glow).toBe("none");
      expect(computerPanel.style.getPropertyValue("--glow")).toBe("0");
      expect(computerStatus.textContent).toBe("In danger of checkmate");
      expect(computerStatus.classList.contains("hidden")).toBe(true);
    });

    test("generates and injects the full markup on first call (initial render)", () => {
      view.update(defaultData);

      expect(document.getElementById("player-health")!.style.width).toBe(
        "100%",
      );
      expect(document.getElementById("computer-health")!.style.width).toBe(
        "100%",
      );
      expect(
        document.querySelector("#player-stats .common-move-label")!.textContent,
      ).toBe("HABIT");
      expect(
        document.querySelector("#computer-stats .common-move-label")!
          .textContent,
      ).toBe("HABIT");
      // Finds the <span> inside the score-row
      expect(
        document.querySelector("#player-stats .score-row span")!.textContent,
      ).toBe("00");
      expect(
        document.querySelector("#game-progress-container h2")!.textContent,
      ).toBe("Match 1 of 99");
    });

    test("updates the match heading when the match limit changes", () => {
      view.update(defaultData);
      view.update({ ...defaultData, matchNumber: 4, matchLimit: 9 });

      expect(
        document.querySelector("#game-progress-container h2")!.textContent,
      ).toBe("Match 4 of 9");
    });

    test("hides all common move icons when common move is null", () => {
      view.update(defaultData); // defaultData has null for most common moves

      // Query for common move slots that DO NOT have the 'hidden' class
      const playerVisibleIcons = document.querySelectorAll(
        "#player-stats .common-icon-slot:not(.hidden)",
      );
      const computerVisibleIcons = document.querySelectorAll(
        "#computer-stats .common-icon-slot:not(.hidden)",
      );

      // Since the move is null, no icons should be visible (length of 0)
      expect(playerVisibleIcons.length).toBe(0);
      expect(computerVisibleIcons.length).toBe(0);
    });

    test("updates health bar width attributes without replacing elements (diff on subsequent calls)", () => {
      // First call does initial render
      view.update(defaultData);
      const oldPlayerHealthBar = document.getElementById("player-health")!;

      // Second call uses diff update
      const newData = { ...defaultData, playerHealth: 45, computerHealth: 12 };
      view.update(newData);

      const newPlayerHealthBar = document.getElementById("player-health")!;

      expect(newPlayerHealthBar.style.width).toBe("45%");
      expect(document.getElementById("computer-health")!.style.width).toBe(
        "12%",
      );

      // Crucial check: ensures DOM diffing worked and didn't just wipe innerHTML
      expect(newPlayerHealthBar).toBe(oldPlayerHealthBar);
    });

    test("updates scores and pads them correctly", () => {
      // First call does initial render
      view.update(defaultData);

      // Second call uses diff update
      const newData = { ...defaultData, playerScore: 5, computerScore: 12 };
      view.update(newData);

      expect(
        document.querySelector("#player-stats .score-row span:first-child")!
          .textContent,
      ).toBe("05");
      expect(
        document.querySelector("#computer-stats .score-row span:last-child")!
          .textContent,
      ).toBe("12");
    });

    test("updates most common moves by toggling the hidden class on the correct icon slot", () => {
      // First call does initial render
      view.update(defaultData);

      // Second call uses diff update
      const newData = {
        ...defaultData,
        playerMostCommonMove: MOVES.ROCK,
        computerMostCommonMove: MOVES.PAPER,
      };
      view.update(newData);

      // Select specific move slots for both players based on the data-move attribute
      const playerRockSlot = document.querySelector(
        '#player-stats .common-icon-slot[data-move="rock"]',
      )!;
      const playerPaperSlot = document.querySelector(
        '#player-stats .common-icon-slot[data-move="paper"]',
      )!;

      const computerPaperSlot = document.querySelector(
        '#computer-stats .common-icon-slot[data-move="paper"]',
      )!;
      const computerRockSlot = document.querySelector(
        '#computer-stats .common-icon-slot[data-move="rock"]',
      )!;

      // Player checks: Rock should be visible, Paper should be hidden
      expect(playerRockSlot.classList.contains("hidden")).toBe(false);
      expect(playerPaperSlot.classList.contains("hidden")).toBe(true);

      // Computer checks: Paper should be visible, Rock should be hidden
      expect(computerPaperSlot.classList.contains("hidden")).toBe(false);
      expect(computerRockSlot.classList.contains("hidden")).toBe(true);
    });

    test("renders tara icons using the shared move definition", () => {
      view.update(defaultData);

      const taraIcon = document.querySelector(
        ".tara-icon-wrapper img",
      ) as HTMLImageElement | null;

      expect(taraIcon).not.toBeNull();
      expect(taraIcon?.getAttribute("src")).toBe(MOVES_DATABASE.TARA.icon);
    });
  });
});
