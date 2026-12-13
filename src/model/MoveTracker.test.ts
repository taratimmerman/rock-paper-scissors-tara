import { IMoveStatsStorage } from "../storage/IGameStorage";
import { MOVES, PARTICIPANTS } from "../utils/dataUtils";
import { MoveTracker } from "./MoveTracker";

describe("MoveTracker", () => {
  const createMockStorage = (): jest.Mocked<IMoveStatsStorage> => ({
    getMostCommonMove: jest.fn((participant) => {
      const move = localStorage.getItem(`${participant}MostCommonMove`);
      return move === "rock" || move === "paper" || move === "scissors"
        ? move
        : null;
    }),
    getMoveCounts: jest.fn((participant) => {
      const raw = localStorage.getItem(`${participant}MoveCounts`);
      return raw ? JSON.parse(raw) : { rock: 0, paper: 0, scissors: 0 };
    }),
    setMostCommonMove: jest.fn((participant, move) => {
      if (move) {
        localStorage.setItem(`${participant}MostCommonMove`, move);
      } else {
        localStorage.removeItem(`${participant}MostCommonMove`);
      }
    }),
    setMoveCounts: jest.fn((participant, moveCounts) => {
      localStorage.setItem(
        `${participant}MoveCounts`,
        JSON.stringify(moveCounts),
      );
    }),
    removeMostCommonMove: jest.fn((participant) => {
      localStorage.removeItem(`${participant}MostCommonMove`);
    }),
    removeMoveCounts: jest.fn((participant) => {
      localStorage.removeItem(`${participant}MoveCounts`);
    }),
  });

  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  test("sets and gets moves and resets current moves", () => {
    const storage = createMockStorage();
    const tracker = new MoveTracker(storage);

    tracker.setMove(PARTICIPANTS.PLAYER, MOVES.ROCK);
    tracker.setMove(PARTICIPANTS.COMPUTER, MOVES.PAPER);

    expect(tracker.getMove(PARTICIPANTS.PLAYER)).toBe(MOVES.ROCK);
    expect(tracker.getMove(PARTICIPANTS.COMPUTER)).toBe(MOVES.PAPER);

    tracker.resetMoves();
    expect(tracker.getMove(PARTICIPANTS.PLAYER)).toBeNull();
    expect(tracker.getMove(PARTICIPANTS.COMPUTER)).toBeNull();
  });

  test("register updates counts and most common moves for standard moves only", () => {
    const storage = createMockStorage();
    const tracker = new MoveTracker(storage);

    tracker.register(PARTICIPANTS.PLAYER, MOVES.ROCK);
    tracker.register(PARTICIPANTS.PLAYER, MOVES.ROCK);
    tracker.register(PARTICIPANTS.PLAYER, MOVES.PAPER);

    expect(tracker.getMostCommonMove(PARTICIPANTS.PLAYER)).toBe(MOVES.ROCK);

    tracker.register(PARTICIPANTS.PLAYER, MOVES.TARA);
    expect(tracker.getMostCommonMove(PARTICIPANTS.PLAYER)).toBe(MOVES.ROCK);
  });

  test("keeps per-participant count objects independent", () => {
    const storage = createMockStorage();
    const tracker = new MoveTracker(storage);

    tracker.register(PARTICIPANTS.PLAYER, MOVES.ROCK);

    expect(storage.setMoveCounts).toHaveBeenCalledWith(PARTICIPANTS.PLAYER, {
      rock: 1,
      paper: 0,
      scissors: 0,
    });
  });

  test("showMostCommonMove is true when either participant has a most common move", () => {
    const storage = createMockStorage();
    const tracker = new MoveTracker(storage);

    expect(tracker.showMostCommonMove()).toBe(false);

    tracker.register(PARTICIPANTS.COMPUTER, MOVES.SCISSORS);
    expect(tracker.showMostCommonMove()).toBe(true);
  });

  test("reset and hasData cover moves, counts, and most common moves", () => {
    const storage = createMockStorage();
    const tracker = new MoveTracker(storage);

    expect(tracker.hasData()).toBe(false);
    tracker.register(PARTICIPANTS.COMPUTER, MOVES.SCISSORS);

    expect(tracker.hasData()).toBe(true);
    tracker.reset();

    expect(tracker.hasData()).toBe(false);
    expect(tracker.getMove(PARTICIPANTS.COMPUTER)).toBeNull();
    expect(tracker.getMostCommonMove(PARTICIPANTS.COMPUTER)).toBeNull();
  });

  test("loads persisted counts and most common moves", () => {
    const storage = createMockStorage();
    localStorage.setItem(
      "playerMoveCounts",
      JSON.stringify({
        rock: 2,
        paper: 1,
        scissors: 0,
      }),
    );
    localStorage.setItem("playerMostCommonMove", MOVES.ROCK);

    const tracker = new MoveTracker(storage);

    expect(tracker.getMostCommonMove(PARTICIPANTS.PLAYER)).toBe(MOVES.ROCK);
  });
});
