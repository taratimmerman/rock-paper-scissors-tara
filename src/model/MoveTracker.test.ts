import { IMoveStatsStorage } from "../storage/IGameStorage";
import { MOVES, PARTICIPANTS } from "../utils/dataUtils";
import { MoveTracker } from "./MoveTracker";

describe("MoveTracker", () => {
  const createMockStorage = (): jest.Mocked<IMoveStatsStorage> => ({
    getMoveCounts: jest.fn((participant) => {
      const raw = localStorage.getItem(`${participant}MoveCounts`);
      return raw ? JSON.parse(raw) : { rock: 0, paper: 0, scissors: 0 };
    }),
    setMoveCounts: jest.fn((participant, moveCounts) => {
      localStorage.setItem(
        `${participant}MoveCounts`,
        JSON.stringify(moveCounts),
      );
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
    tracker.register(PARTICIPANTS.PLAYER, MOVES.ROCK);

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

  test("decays all counts on a standard throw", () => {
    const storage = createMockStorage();
    localStorage.setItem(
      "playerMoveCounts",
      JSON.stringify({ rock: 10, paper: 5, scissors: 2 }),
    );
    const tracker = new MoveTracker(storage);

    tracker.register(PARTICIPANTS.PLAYER, MOVES.PAPER);

    expect(storage.setMoveCounts).toHaveBeenLastCalledWith(
      PARTICIPANTS.PLAYER,
      {
        rock: 9.2,
        paper: 5.6,
        scissors: 1.84,
      },
    );
  });

  test("Tara does not change counts", () => {
    const storage = createMockStorage();
    localStorage.setItem(
      "playerMoveCounts",
      JSON.stringify({ rock: 2, paper: 1, scissors: 0.5 }),
    );
    const tracker = new MoveTracker(storage);

    tracker.register(PARTICIPANTS.PLAYER, MOVES.TARA);

    expect(storage.setMoveCounts).not.toHaveBeenCalled();
  });

  test("one and two throws do not produce a common move", () => {
    const storage = createMockStorage();
    const tracker = new MoveTracker(storage);

    tracker.register(PARTICIPANTS.PLAYER, MOVES.ROCK);
    expect(tracker.getMostCommonMove(PARTICIPANTS.PLAYER)).toBeNull();

    tracker.register(PARTICIPANTS.PLAYER, MOVES.ROCK);
    expect(tracker.getMostCommonMove(PARTICIPANTS.PLAYER)).toBeNull();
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

  test("loads decimal persisted counts and derives the common move", () => {
    const storage = createMockStorage();
    localStorage.setItem(
      "playerMoveCounts",
      JSON.stringify({
        rock: 3.25,
        paper: 1.4,
        scissors: 0.2,
      }),
    );

    const tracker = new MoveTracker(storage);

    expect(tracker.getMostCommonMove(PARTICIPANTS.PLAYER)).toBe(MOVES.ROCK);
  });
});
