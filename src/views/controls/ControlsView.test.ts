import ControlsView from "./ControlsView";
import { MOVES, PLAYER_MOVES_DATA } from "../../utils/dataUtils";

describe("ControlsView", () => {
  let view: ControlsView;

  const mockMoves = [
    { id: MOVES.ROCK, text: "Rock", icon: "🪨" },
    { id: MOVES.PAPER, text: "Paper", icon: "📄" },
    { id: MOVES.SCISSORS, text: "Scissors", icon: "✂️" },
    { id: MOVES.TARA, text: "Tara", icon: "✨" },
  ];

  beforeEach(() => {
    document.body.innerHTML = `<div id="game-controls"></div>`;
    view = new ControlsView();
  });

  // ===== TRANSITION & VISIBILITY =====

  test("toggleVisibility(false) makes element inert and hidden", () => {
    const container = document.getElementById("game-controls")!;

    view.render({
      playerMove: null,
      isMatchOver: false,
      isGameOver: false,
      taraIsEnabled: true,
      moves: mockMoves,
    });

    // INITIAL STATE CHECK: Should be visible and active after a standard render
    expect(container.hasAttribute("inert")).toBe(false);
    expect(container.classList.contains("hidden")).toBe(false);

    // ACT
    view.toggleVisibility(false);

    // ASSERT
    expect(container.hasAttribute("inert")).toBe(true);
    expect(container.classList.contains("hidden")).toBe(true);
  });

  test("toggleVisibility(true) removes inert and hidden states", () => {
    const container = document.getElementById("game-controls")!;

    // ARRANGE: Set the state to "hidden"
    container.setAttribute("inert", "");
    container.classList.add("hidden");

    // INITIAL STATE CHECK
    expect(container.hasAttribute("inert")).toBe(true);
    expect(container.classList.contains("hidden")).toBe(true);

    // ACT
    view.toggleVisibility(true);

    // ASSERT
    expect(container.hasAttribute("inert")).toBe(false);
    expect(container.classList.contains("hidden")).toBe(false);
  });

  test("renders move buttons when playerMove is null", () => {
    view.render({
      playerMove: null,
      isMatchOver: false,
      isGameOver: false,
      taraIsEnabled: true,
      moves: mockMoves,
    });

    const buttons = document.querySelectorAll(".card-button");
    expect(buttons.length).toBe(mockMoves.length);
    expect(document.getElementById(MOVES.ROCK)).toBeTruthy();
    expect(document.getElementById("play-again")).toBeFalsy();
  });

  test("renders image-backed card backs for player choices", () => {
    view.render({
      playerMove: null,
      isMatchOver: false,
      isGameOver: false,
      taraIsEnabled: true,
      moves: mockMoves,
    });

    const cardBackImages = document.querySelectorAll(".card-back-image");
    expect(cardBackImages.length).toBeGreaterThan(0);
    expect(document.querySelectorAll(".card-back.player-theme")).toHaveLength(
      mockMoves.length,
    );
    expect(document.querySelectorAll(".card-front.player-theme")).toHaveLength(
      mockMoves.length,
    );
  });

  test("renders Tara with an image icon when provided by move data", () => {
    view.render({
      playerMove: null,
      isMatchOver: false,
      isGameOver: false,
      taraIsEnabled: true,
      moves: PLAYER_MOVES_DATA,
    });

    const taraButton = document.getElementById(MOVES.TARA);
    const taraImage = taraButton?.querySelector('img[src*="test-file-stub"]');

    expect(taraImage).toBeTruthy();
  });

  test("disables Tara button when taraIsEnabled is false", () => {
    view.render({
      playerMove: null,
      isMatchOver: false,
      isGameOver: false,
      taraIsEnabled: false,
      moves: mockMoves,
    });

    const taraBtn = document.getElementById(MOVES.TARA) as HTMLButtonElement;
    const rockBtn = document.getElementById(MOVES.ROCK) as HTMLButtonElement;

    expect(taraBtn.disabled).toBe(true);
    expect(rockBtn.disabled).toBe(false);
  });

  test("bindPlayerMove() dispatches move id on click", async () => {
    const handler = jest.fn();
    view.bindPlayerMove(handler);
    view.render({
      playerMove: null,
      isMatchOver: false,
      isGameOver: false,
      taraIsEnabled: true,
      moves: mockMoves,
    });

    await view.flipAll(true);
    document.getElementById(MOVES.PAPER)?.click();

    expect(handler).toHaveBeenCalledWith(MOVES.PAPER);
  });

  test("hides and disables the clicked move card after selection", async () => {
    const handler = jest.fn();
    view.bindPlayerMove(handler);
    view.render({
      playerMove: null,
      isMatchOver: false,
      isGameOver: false,
      taraIsEnabled: true,
      moves: mockMoves,
    });

    await view.flipAll(true);
    const rockButton = document.getElementById(MOVES.ROCK) as HTMLButtonElement;

    rockButton.click();

    expect(handler).toHaveBeenCalledWith(MOVES.ROCK);
    expect(rockButton.classList.contains("is-hidden")).toBe(true);
    expect(rockButton.disabled).toBe(true);
  });

  test("renders move buttons when match is NOT over", () => {
    view.render({
      playerMove: null,
      isMatchOver: false,
      isGameOver: false,
      taraIsEnabled: true,
      moves: mockMoves,
    });

    const buttons = document.querySelectorAll(".card-button");
    expect(buttons.length).toBe(mockMoves.length);
    expect(document.getElementById("choices")).toBeTruthy();
    expect(document.getElementById("play-again")).toBeFalsy();
  });

  test("renders move buttons when game is over but match is NOT over", () => {
    view.render({
      playerMove: null,
      isMatchOver: false,
      isGameOver: true,
      taraIsEnabled: true,
      moves: mockMoves,
    });

    expect(document.getElementById("choices")).toBeTruthy();
    expect(document.getElementById("play-again")).toBeFalsy();
    expect(document.getElementById("go-home")).toBeFalsy();
  });

  test("renders 'Start New Match' button ONLY when match is over", () => {
    view.render({
      playerMove: MOVES.ROCK,
      isMatchOver: true,
      isGameOver: false,
      taraIsEnabled: true,
      moves: mockMoves,
    });

    const btn = document.getElementById("play-again");
    expect(btn).toBeTruthy();
    expect(btn?.textContent?.trim()).toBe("Start New Match");
    expect(document.getElementById("go-home")).toBeTruthy();
    expect(document.getElementById("choices")).toBeFalsy();
  });

  test("omits 'Start New Match' when the game is over and keeps the home action", () => {
    const handler = jest.fn();
    view.bindGoHome(handler);

    view.render({
      playerMove: MOVES.ROCK,
      isMatchOver: true,
      isGameOver: true,
      taraIsEnabled: true,
      moves: mockMoves,
    });

    const progressionZone = document.getElementById("progression-zone");
    expect(progressionZone?.getAttribute("aria-live")).toBe("polite");
    expect(document.getElementById("play-again")).toBeFalsy();
    expect(document.getElementById("go-home")).toBeTruthy();

    document.getElementById("go-home")?.click();

    expect(handler).toHaveBeenCalledTimes(1);
  });

  test("cards remain in DOM if playerMove exists but match is NOT over", () => {
    view.render({
      playerMove: MOVES.ROCK,
      isMatchOver: false,
      isGameOver: false,
      taraIsEnabled: true,
      moves: mockMoves,
    });

    expect(document.getElementById("choices")).toBeTruthy();
    expect(document.getElementById("play-again")).toBeFalsy();
  });

  test("bindStartNewMatch() triggers handler via delegation", () => {
    const handler = jest.fn();
    view.render({
      playerMove: MOVES.ROCK,
      isMatchOver: true,
      isGameOver: false,
      taraIsEnabled: true,
      moves: mockMoves,
    });

    view.bindStartNewMatch(handler);
    document.getElementById("play-again")?.click();

    expect(handler).toHaveBeenCalledTimes(1);
  });

  test("renders and binds a home action beneath Start New Match", () => {
    const handler = jest.fn();
    view.render({
      playerMove: MOVES.ROCK,
      isMatchOver: true,
      isGameOver: false,
      taraIsEnabled: true,
      moves: mockMoves,
    });

    view.bindGoHome(handler);

    const homeButton = document.getElementById("go-home");
    expect(homeButton).toBeTruthy();
    expect(homeButton?.textContent?.trim()).toBe("Go to Homepage");
    expect(homeButton?.previousElementSibling?.id).toBe("play-again");

    homeButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));

    expect(handler).toHaveBeenCalledTimes(1);
  });

  test("supports binding all actions before the first render", async () => {
    const moveHandler = jest.fn();
    const startNewMatchHandler = jest.fn();
    const goHomeHandler = jest.fn();
    view.bindPlayerMove(moveHandler);
    view.bindStartNewMatch(startNewMatchHandler);
    view.bindGoHome(goHomeHandler);

    view.render({
      playerMove: null,
      isMatchOver: false,
      isGameOver: false,
      taraIsEnabled: true,
      moves: mockMoves,
    });

    await view.flipAll(true);
    document.getElementById(MOVES.ROCK)?.click();
    expect(moveHandler).toHaveBeenCalledTimes(1);
    expect(moveHandler).toHaveBeenCalledWith(MOVES.ROCK);

    view.render({
      playerMove: MOVES.ROCK,
      isMatchOver: true,
      isGameOver: false,
      taraIsEnabled: true,
      moves: mockMoves,
    });
    document.getElementById("play-again")?.click();
    document.getElementById("go-home")?.click();

    expect(startNewMatchHandler).toHaveBeenCalledTimes(1);
    expect(goHomeHandler).toHaveBeenCalledTimes(1);
  });

  test("re-binding actions replaces handlers without duplicate calls", async () => {
    const previousMoveHandler = jest.fn();
    const previousStartNewMatchHandler = jest.fn();
    const previousGoHomeHandler = jest.fn();
    const moveHandler = jest.fn();
    const startNewMatchHandler = jest.fn();
    const goHomeHandler = jest.fn();

    view.bindPlayerMove(previousMoveHandler);
    view.bindStartNewMatch(previousStartNewMatchHandler);
    view.bindGoHome(previousGoHomeHandler);
    view.bindPlayerMove(moveHandler);
    view.bindStartNewMatch(startNewMatchHandler);
    view.bindGoHome(goHomeHandler);

    view.render({
      playerMove: null,
      isMatchOver: false,
      isGameOver: false,
      taraIsEnabled: true,
      moves: mockMoves,
    });

    await view.flipAll(true);
    document.getElementById(MOVES.ROCK)?.click();
    expect(previousMoveHandler).not.toHaveBeenCalled();
    expect(moveHandler).toHaveBeenCalledTimes(1);

    view.render({
      playerMove: MOVES.ROCK,
      isMatchOver: true,
      isGameOver: false,
      taraIsEnabled: true,
      moves: mockMoves,
    });
    document.getElementById("play-again")?.click();
    document.getElementById("go-home")?.click();

    expect(previousStartNewMatchHandler).not.toHaveBeenCalled();
    expect(previousGoHomeHandler).not.toHaveBeenCalled();
    expect(startNewMatchHandler).toHaveBeenCalledTimes(1);
    expect(goHomeHandler).toHaveBeenCalledTimes(1);
  });

  // ===== RE-RENDERING / DOM DIFFING =====

  test("maintains flipped state in markup across multiple renders", async () => {
    const data = {
      playerMove: null,
      isMatchOver: false,
      isGameOver: false,
      moves: PLAYER_MOVES_DATA,
      taraIsEnabled: true,
    };

    view.render(data);
    await view.flipAll(true);
    view.render(data);

    const cards = document.querySelectorAll(".card-inner");
    cards.forEach((card) => {
      expect(card.classList.contains("is-flipped")).toBe(true);
    });
  });

  test("flipAll waits for the animation to complete", async () => {
    const data = {
      playerMove: null,
      isMatchOver: false,
      isGameOver: false,
      moves: PLAYER_MOVES_DATA,
      taraIsEnabled: true,
    };
    view.render(data);

    const flipPromise = view.flipAll(true);
    await expect(flipPromise).resolves.toBeUndefined();

    const card = document.querySelector(".card-inner");
    expect(card?.classList.contains("is-flipped")).toBe(true);
  });

  test("prevents move selection when cards are face-down", async () => {
    const handler = jest.fn();
    view.bindPlayerMove(handler);
    view.render({
      playerMove: null,
      isMatchOver: false,
      isGameOver: false,
      taraIsEnabled: true,
      moves: mockMoves,
    });

    // 1. Flip cards face-down (isFaceUp = false)
    await view.flipAll(false);

    // 2. Attempt to click a move
    document.getElementById(MOVES.ROCK)?.click();

    // ASSERT: Handler should NOT have been called
    expect(handler).not.toHaveBeenCalled();
  });

  test("allows move selection only when cards are face-up", async () => {
    const handler = jest.fn();
    view.bindPlayerMove(handler);
    view.render({
      playerMove: null,
      isMatchOver: false,
      isGameOver: false,
      taraIsEnabled: true,
      moves: mockMoves,
    });

    // 1. Flip cards face-up
    await view.flipAll(true);

    // 2. Click a move
    document.getElementById(MOVES.ROCK)?.click();

    // ASSERT: Handler should be called
    expect(handler).toHaveBeenCalledWith(MOVES.ROCK);
  });

  test("applies 'interaction-locked' class when face-down", async () => {
    const container = document.getElementById("game-controls")!;
    view.render({
      playerMove: null,
      isMatchOver: false,
      isGameOver: false,
      taraIsEnabled: true,
      moves: mockMoves,
    });

    await view.flipAll(false);
    expect(container.classList.contains("interaction-locked")).toBe(true);

    await view.flipAll(true);
    expect(container.classList.contains("interaction-locked")).toBe(false);
  });
});
