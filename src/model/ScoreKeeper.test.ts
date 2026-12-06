import { createMockGameStorage } from "../test/mockGameStorage";
import { PARTICIPANTS } from "../utils/dataUtils";
import { createInitialGameState } from "./createInitialGameState";
import { ScoreKeeper } from "./ScoreKeeper";

describe("ScoreKeeper", () => {
  let state: ReturnType<typeof createInitialGameState>;
  let storage: ReturnType<typeof createMockGameStorage>;
  let scoreKeeper: ScoreKeeper;

  beforeEach(() => {
    state = createInitialGameState();
    storage = createMockGameStorage();
    scoreKeeper = new ScoreKeeper(state, storage);
  });

  describe("Scores", () => {
    test("loads scores from storage into shared state", () => {
      storage.getScore.mockImplementation((participant) =>
        participant === PARTICIPANTS.PLAYER ? 5 : 3,
      );

      scoreKeeper = new ScoreKeeper(state, storage);

      expect(scoreKeeper.get(PARTICIPANTS.PLAYER)).toBe(5);
      expect(scoreKeeper.get(PARTICIPANTS.COMPUTER)).toBe(3);
    });

    test("gets and sets scores in state and storage", () => {
      scoreKeeper.set(PARTICIPANTS.PLAYER, 5);
      scoreKeeper.set(PARTICIPANTS.COMPUTER, 3);

      expect(scoreKeeper.get(PARTICIPANTS.PLAYER)).toBe(5);
      expect(scoreKeeper.get(PARTICIPANTS.COMPUTER)).toBe(3);
      expect(storage.setScore).toHaveBeenNthCalledWith(
        1,
        PARTICIPANTS.PLAYER,
        5,
      );
      expect(storage.setScore).toHaveBeenNthCalledWith(
        2,
        PARTICIPANTS.COMPUTER,
        3,
      );
    });

    test("reports whether either score is nonzero and resets scores", () => {
      expect(scoreKeeper.hasData()).toBe(false);
      scoreKeeper.set(PARTICIPANTS.PLAYER, 1);
      expect(scoreKeeper.hasData()).toBe(true);

      scoreKeeper.reset();

      expect(scoreKeeper.get(PARTICIPANTS.PLAYER)).toBe(0);
      expect(scoreKeeper.get(PARTICIPANTS.COMPUTER)).toBe(0);
      expect(scoreKeeper.hasData()).toBe(false);
      expect(storage.removeScore).toHaveBeenCalledWith(PARTICIPANTS.PLAYER);
      expect(storage.removeScore).toHaveBeenCalledWith(PARTICIPANTS.COMPUTER);
    });
  });

  describe("incrementWinnerScore", () => {
    test("increments the player's score only", () => {
      scoreKeeper.set(PARTICIPANTS.PLAYER, 4);
      scoreKeeper.set(PARTICIPANTS.COMPUTER, 2);

      scoreKeeper.increment(PARTICIPANTS.PLAYER);

      expect(scoreKeeper.get(PARTICIPANTS.PLAYER)).toBe(5);
      expect(scoreKeeper.get(PARTICIPANTS.COMPUTER)).toBe(2);
      expect(storage.setScore).toHaveBeenLastCalledWith(PARTICIPANTS.PLAYER, 5);
    });

    test("increments the computer's score only", () => {
      scoreKeeper.set(PARTICIPANTS.PLAYER, 4);
      scoreKeeper.set(PARTICIPANTS.COMPUTER, 2);

      scoreKeeper.increment(PARTICIPANTS.COMPUTER);

      expect(scoreKeeper.get(PARTICIPANTS.PLAYER)).toBe(4);
      expect(scoreKeeper.get(PARTICIPANTS.COMPUTER)).toBe(3);
      expect(storage.setScore).toHaveBeenLastCalledWith(
        PARTICIPANTS.COMPUTER,
        3,
      );
    });
  });
});
