import { createMockGameStorage } from "../test/mockGameStorage";
import { MAX_TARA_COUNT, PARTICIPANTS } from "../utils/dataUtils";
import { TaraTracker } from "./TaraTracker";

describe("TaraTracker", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test("loads counts from storage and returns zero by default", () => {
    localStorage.setItem("playerTaraCount", "2");
    const storage = createMockGameStorage();
    const tracker = new TaraTracker(storage, { player: 0, computer: 0 });

    expect(tracker.get(PARTICIPANTS.PLAYER)).toBe(2);
    expect(tracker.get(PARTICIPANTS.COMPUTER)).toBe(0);
  });

  test("sets and persists a participant's count", () => {
    const storage = createMockGameStorage();
    const tracker = new TaraTracker(storage, { player: 0, computer: 0 });

    tracker.set(PARTICIPANTS.PLAYER, 2);

    expect(tracker.get(PARTICIPANTS.PLAYER)).toBe(2);
    expect(storage.setTaraCount).toHaveBeenCalledWith(PARTICIPANTS.PLAYER, 2);
  });

  test("counts persist between tracker instances", () => {
    const storage = createMockGameStorage();
    storage.setTaraCount.mockImplementation((participant, count) => {
      localStorage.setItem(`${participant}TaraCount`, count.toString());
    });

    new TaraTracker(storage, { player: 0, computer: 0 }).set(
      PARTICIPANTS.COMPUTER,
      1,
    );
    const reloadedTracker = new TaraTracker(storage, { player: 0, computer: 0 });

    expect(reloadedTracker.get(PARTICIPANTS.COMPUTER)).toBe(1);
  });

  test("grants counts up to the cap", () => {
    const tracker = new TaraTracker(createMockGameStorage(), {
      player: 0,
      computer: 0,
    });
    tracker.set(PARTICIPANTS.PLAYER, MAX_TARA_COUNT - 1);

    tracker.grant(PARTICIPANTS.PLAYER);
    tracker.grant(PARTICIPANTS.PLAYER);

    expect(tracker.get(PARTICIPANTS.PLAYER)).toBe(MAX_TARA_COUNT);
  });

  test("consumes available counts and reports when none remain", () => {
    const storage = createMockGameStorage();
    const tracker = new TaraTracker(storage, { player: 1, computer: 0 });
    tracker.set(PARTICIPANTS.PLAYER, 1);

    expect(tracker.consume(PARTICIPANTS.PLAYER)).toBe(true);
    expect(tracker.get(PARTICIPANTS.PLAYER)).toBe(0);
    expect(storage.removeTaraCount).toHaveBeenCalledWith(PARTICIPANTS.PLAYER);
    expect(tracker.consume(PARTICIPANTS.PLAYER)).toBe(false);
  });

  test("reset clears and removes both participant counts; hasData tracks counts", () => {
    const storage = createMockGameStorage();
    const tracker = new TaraTracker(storage, { player: 0, computer: 0 });
    tracker.set(PARTICIPANTS.PLAYER, 1);
    tracker.set(PARTICIPANTS.COMPUTER, 2);

    expect(tracker.hasData()).toBe(true);
    tracker.reset();

    expect(tracker.get(PARTICIPANTS.PLAYER)).toBe(0);
    expect(tracker.get(PARTICIPANTS.COMPUTER)).toBe(0);
    expect(storage.removeTaraCount).toHaveBeenCalledWith(PARTICIPANTS.PLAYER);
    expect(storage.removeTaraCount).toHaveBeenCalledWith(PARTICIPANTS.COMPUTER);
    expect(tracker.hasData()).toBe(false);
  });
});
