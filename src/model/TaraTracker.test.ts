import { ITaraStorage } from "../storage/IGameStorage";
import { Participant } from "../utils/dataObjectUtils";
import { MAX_TARA_COUNT, PARTICIPANTS } from "../utils/dataUtils";
import { TaraTracker } from "./TaraTracker";

describe("TaraTracker", () => {
  const createMockStorage = (): jest.Mocked<ITaraStorage> => ({
    getTaraCount: jest.fn((_participant: Participant) => 0),
    setTaraCount: jest.fn(),
    removeTaraCount: jest.fn(),
  });

  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  test("loads counts from storage and returns zero by default", () => {
    localStorage.setItem("playerTaraCount", "2");
    const storage = createMockStorage();
    storage.getTaraCount.mockImplementation((participant) =>
      participant === PARTICIPANTS.PLAYER ? 2 : 0,
    );
    const tracker = new TaraTracker(storage);

    expect(tracker.get(PARTICIPANTS.PLAYER)).toBe(2);
    expect(tracker.get(PARTICIPANTS.COMPUTER)).toBe(0);
  });

  test("sets and persists a participant's count", () => {
    const storage = createMockStorage();
    const tracker = new TaraTracker(storage);

    tracker.set(PARTICIPANTS.PLAYER, 2);

    expect(tracker.get(PARTICIPANTS.PLAYER)).toBe(2);
    expect(storage.setTaraCount).toHaveBeenCalledWith(PARTICIPANTS.PLAYER, 2);
  });

  test("counts persist between tracker instances", () => {
    const storage = createMockStorage();
    const counts = { player: 0, computer: 0 };
    storage.getTaraCount.mockImplementation(
      (participant) => counts[participant],
    );
    storage.setTaraCount.mockImplementation((participant, count) => {
      counts[participant] = count;
    });

    new TaraTracker(storage).set(PARTICIPANTS.COMPUTER, 1);
    const reloadedTracker = new TaraTracker(storage);

    expect(reloadedTracker.get(PARTICIPANTS.COMPUTER)).toBe(1);
  });

  test("grants counts up to the cap", () => {
    const tracker = new TaraTracker(createMockStorage());
    tracker.set(PARTICIPANTS.PLAYER, MAX_TARA_COUNT - 1);

    tracker.grant(PARTICIPANTS.PLAYER);
    tracker.grant(PARTICIPANTS.PLAYER);

    expect(tracker.get(PARTICIPANTS.PLAYER)).toBe(MAX_TARA_COUNT);
  });

  test("consumes available counts and reports when none remain", () => {
    const storage = createMockStorage();
    const tracker = new TaraTracker(storage);
    tracker.set(PARTICIPANTS.PLAYER, 1);

    expect(tracker.consume(PARTICIPANTS.PLAYER)).toBe(true);
    expect(tracker.get(PARTICIPANTS.PLAYER)).toBe(0);
    expect(storage.removeTaraCount).toHaveBeenCalledWith(PARTICIPANTS.PLAYER);
    expect(tracker.consume(PARTICIPANTS.PLAYER)).toBe(false);
  });

  test("reset clears and removes both participant counts; hasData tracks counts", () => {
    const storage = createMockStorage();
    const tracker = new TaraTracker(storage);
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
