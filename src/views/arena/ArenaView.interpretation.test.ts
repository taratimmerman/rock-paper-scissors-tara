import ArenaView from "./ArenaView";
import { Participant, RoundResult } from "../../utils/dataObjectUtils";
import { ArenaAnnouncementEvent } from "./IArenaView";

type ArenaInterpretationView = {
  _waitForAnimation: jest.Mock;
  determineRoundAnnouncement: (
    roundResult: RoundResult,
  ) => ArenaAnnouncementEvent;
  determineMatchAnnouncement: (
    winner: Participant | "draw",
    isDoubleKO: boolean,
  ) => ArenaAnnouncementEvent;
};

describe("ArenaView Interpretation Logic", () => {
  let view: ArenaView;

  beforeEach(() => {
    document.body.innerHTML = `<div id="arena"></div>`;
    view = new ArenaView();
    (view as unknown as ArenaInterpretationView)._waitForAnimation = jest
      .fn()
      .mockResolvedValue(undefined);
  });

  describe("determineRoundAnnouncement", () => {
    it("returns DOUBLE_KO event when both players take mutual damage", () => {
      const roundResult: RoundResult = {
        winner: "tie",
        isDoubleKO: true,
        damageCalculated: 25,
      };

      const event = (
        view as unknown as ArenaInterpretationView
      ).determineRoundAnnouncement(roundResult);

      expect(event.type).toBe("DOUBLE_KO");
    });

    it("returns ROUND_WIN event when player wins the round", () => {
      const roundResult: RoundResult = {
        winner: "player",
        isDoubleKO: false,
        damageCalculated: 30,
      };

      const event = (
        view as unknown as ArenaInterpretationView
      ).determineRoundAnnouncement(roundResult);

      expect(event.type).toBe("ROUND_WIN");
      expect(
        (event as { payload: { winner: Participant } }).payload.winner,
      ).toBe("player");
    });

    it("returns ROUND_WIN event when computer wins the round", () => {
      const roundResult: RoundResult = {
        winner: "computer",
        isDoubleKO: false,
        damageCalculated: 30,
      };

      const event = (
        view as unknown as ArenaInterpretationView
      ).determineRoundAnnouncement(roundResult);

      expect(event.type).toBe("ROUND_WIN");
      expect(
        (event as { payload: { winner: Participant } }).payload.winner,
      ).toBe("computer");
    });

    it("returns TIE event when round is a tie (non-double-KO)", () => {
      const roundResult: RoundResult = {
        winner: "tie",
        isDoubleKO: false,
        damageCalculated: 0,
      };

      const event = (
        view as unknown as ArenaInterpretationView
      ).determineRoundAnnouncement(roundResult);

      expect(event.type).toBe("TIE");
    });

    it("prioritizes DOUBLE_KO over TIE even if winner is tie", () => {
      // Edge case: both double KO'd AND it's a tie
      const roundResult: RoundResult = {
        winner: "tie",
        isDoubleKO: true,
        damageCalculated: 25,
      };

      const event = (
        view as unknown as ArenaInterpretationView
      ).determineRoundAnnouncement(roundResult);

      // Should emit DOUBLE_KO, not TIE
      expect(event.type).toBe("DOUBLE_KO");
    });
  });

  describe("determineMatchAnnouncement", () => {
    it("returns MATCH_DOUBLE_KO when isDoubleKO is true", () => {
      const event = (
        view as unknown as ArenaInterpretationView
      ).determineMatchAnnouncement("player", true);

      expect(event.type).toBe("MATCH_DOUBLE_KO");
    });

    it("returns MATCH_WIN with winner=player when player wins", () => {
      const event = (
        view as unknown as ArenaInterpretationView
      ).determineMatchAnnouncement("player", false);

      expect(event.type).toBe("MATCH_WIN");
      expect(
        (event as { payload: { winner: Participant } }).payload.winner,
      ).toBe("player");
    });

    it("returns MATCH_WIN with winner=computer when computer wins", () => {
      const event = (
        view as unknown as ArenaInterpretationView
      ).determineMatchAnnouncement("computer", false);

      expect(event.type).toBe("MATCH_WIN");
      expect(
        (event as { payload: { winner: Participant } }).payload.winner,
      ).toBe("computer");
    });

    it("returns MATCH_DRAW when health forces a draw", () => {
      const event = (
        view as unknown as ArenaInterpretationView
      ).determineMatchAnnouncement("draw", false);

      expect(event.type).toBe("MATCH_DRAW");
    });

    it("ignores winner parameter when isDoubleKO is true", () => {
      // Even though player is passed, should emit MATCH_DOUBLE_KO
      const event = (
        view as unknown as ArenaInterpretationView
      ).determineMatchAnnouncement("player", true);

      expect(event.type).toBe("MATCH_DOUBLE_KO");
      expect((event as { payload?: unknown }).payload).toBeUndefined();
    });
  });

  /**
   * Integration test: Verifies that public methods use the helper methods correctly
   */
  describe("Integration: Public methods call helpers", () => {
    beforeEach(() => {
      view.render({ phase: "result" });
    });

    it("playRoundResult calls determineRoundAnnouncement and setAnnouncement", () => {
      const setAnnouncementSpy = jest.spyOn(view, "setAnnouncement");

      const roundResult: RoundResult = {
        winner: "player",
        isDoubleKO: false,
        damageCalculated: 30,
      };

      view.playRoundResult(roundResult);

      expect(setAnnouncementSpy).toHaveBeenCalledWith(
        expect.objectContaining({ type: "ROUND_WIN" }),
      );
    });

    it("playMatchResult calls determineMatchAnnouncement and setAnnouncement", () => {
      const setAnnouncementSpy = jest.spyOn(view, "setAnnouncement");

      view.playMatchResult("computer", false);

      expect(setAnnouncementSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "MATCH_WIN",
          payload: { winner: "computer" },
        }),
      );
    });

    it("announces a forced draw without treating draw as a participant", () => {
      view.render({ phase: "waiting" });
      view.playMatchResult("draw", false);

      expect(
        document.querySelector("#announcement-container")?.textContent,
      ).toContain("IT'S A DRAW! NOBODY WINS!");
    });

    it("translates CHECKMATE with the winner", () => {
      view.render({ phase: "waiting" });
      view.setAnnouncement({
        type: "CHECKMATE",
        payload: { winner: "player" },
      });

      expect(
        document
          .querySelector("#announcement-container")
          ?.textContent?.trim(),
      ).toBe("CHECKMATE! PLAYER TAKES THE GAME!");
    });

    it("renders an announcement when the arena is waiting", () => {
      view.render({ phase: "waiting" });

      view.setAnnouncement({
        type: "CHECKMATE",
        payload: { winner: "player" },
      });

      expect(
        document
          .querySelector("#announcement-container")
          ?.textContent?.trim(),
      ).toBe("CHECKMATE! PLAYER TAKES THE GAME!");
    });
  });
});
