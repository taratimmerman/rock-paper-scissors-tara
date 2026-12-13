/**
 * @jest-environment jsdom
 */
import { Controller } from "./Controller";
import { IModel } from "../model/IModel";
import { IArenaView } from "../views/arena/IArenaView";
import { IControlsView } from "../views/controls/IControlsView";
import { IGameView } from "../views/game/IGameView";
import { IMenuView } from "../views/menu/IMenuView";
import { IStatsView } from "../views/stats/IStatsView";
import { IStatusView } from "../views/status/IStatusView";
import { MAX_MATCHES, MAX_ROUNDS, MOVES } from "../utils/dataUtils";
import { LocalStorageGameStorage } from "../storage/LocalStorageGameStorage";
import { Model } from "../model/Model";
import { IThemeStorage } from "../storage/IGameStorage";
import { ThemeSettings } from "../theme/ThemeSettings";
import { ThemeService } from "../theme/ThemeService";

describe("Controller", () => {
  let controller: Controller;
  let mockModel: jest.Mocked<IModel>;
  let themeService: ThemeService;
  let mockThemeStorage: jest.Mocked<IThemeStorage>;
  let mockViews: {
    arenaView: jest.Mocked<IArenaView>;
    controlsView: jest.Mocked<IControlsView>;
    gameView: jest.Mocked<IGameView>;
    menuView: jest.Mocked<IMenuView>;
    statsView: jest.Mocked<IStatsView>;
    statusView: jest.Mocked<IStatusView>;
  };

  beforeEach(() => {
    delete document.documentElement.dataset.theme;
    mockThemeStorage = {
      getThemePreference: jest.fn().mockReturnValue(null),
      setThemePreference: jest.fn(),
    };
    themeService = new ThemeService(new ThemeSettings(mockThemeStorage));
    // 1. Setup Mock Model
    mockModel = {
      setDefaultMatchData: jest.fn(),
      getPlayerMove: jest.fn().mockReturnValue(MOVES.ROCK),
      getComputerMove: jest.fn().mockReturnValue(MOVES.PAPER),
      isMatchOver: jest.fn().mockReturnValue(false),
      taraIsEnabled: jest.fn().mockReturnValue(true),
      getMatchNumber: jest.fn().mockReturnValue(1),
      getRoundNumber: jest.fn().mockReturnValue(1),
      getPlayerScore: jest.fn().mockReturnValue(0),
      getComputerScore: jest.fn().mockReturnValue(0),
      getPlayerTaraCount: jest.fn().mockReturnValue(0),
      getComputerTaraCount: jest.fn().mockReturnValue(0),
      getPlayerMostCommonMove: jest.fn().mockReturnValue(MOVES.ROCK),
      getComputerMostCommonMove: jest.fn().mockReturnValue(MOVES.PAPER),
      getHealth: jest.fn().mockReturnValue(100),
      isDoubleKO: jest.fn().mockReturnValue(false),
      incrementWinnerScore: jest.fn(),
      incrementMatchNumber: jest.fn(),
      increaseRoundNumber: jest.fn(),
      forceMatchWinner: jest.fn().mockReturnValue("player"),
      getMatchWinner: jest.fn().mockReturnValue("player"),
      resetMoves: jest.fn(),
      registerPlayerMove: jest.fn(),
      registerComputerMove: jest.fn(),
      getCalculatedComputerMove: jest.fn().mockReturnValue(MOVES.PAPER),
      evaluateRound: jest.fn(),
      doesMoveBeat: jest.fn().mockReturnValue(true),
      setMatch: jest.fn(),
      isMatchActive: jest.fn().mockReturnValue(false),
      hasDataToReset: jest.fn().mockReturnValue(true),
      determineGameOutcome: jest.fn().mockReturnValue("gameWin"),
      resetGame: jest.fn(),
    } as unknown as jest.Mocked<IModel>;

    // 2. Setup Mock Views
    mockViews = {
      arenaView: {
        render: jest.fn(),
        clear: jest.fn(),
        playRoundSequence: jest.fn(),
        update: jest.fn(),
        setAnnouncement: jest.fn(),
        playRoundResult: jest.fn(),
        playMatchResult: jest.fn(),
      } as unknown as jest.Mocked<IArenaView>,
      controlsView: {
        render: jest.fn(),
        toggleVisibility: jest.fn(),
        flipAll: jest.fn().mockResolvedValue(undefined),
        bindPlayerMove: jest.fn(),
        bindStartNewMatch: jest.fn(),
        bindGoHome: jest.fn(),
      } as unknown as jest.Mocked<IControlsView>,
      gameView: {
        toggleVisibility: jest.fn(),
      } as unknown as jest.Mocked<IGameView>,
      menuView: {
        render: jest.fn(),
        toggleMenuVisibility: jest.fn(),
        updateMenu: jest.fn(),
        bindStartMatch: jest.fn(),
        bindResetGame: jest.fn(),
        bindSettings: jest.fn(),
        bindThemePreference: jest.fn(),
        openSettings: jest.fn(),
        updateThemePreference: jest.fn(),
      } as unknown as jest.Mocked<IMenuView>,
      statsView: {
        hasData: false,
        render: jest.fn(),
        update: jest.fn(),
        toggleGameStatsVisibility: jest.fn(),
      } as unknown as jest.Mocked<IStatsView>,
      statusView: {
        render: jest.fn(),
        setMessage: jest.fn(),
        handleEvent: jest.fn(),
        announceRound: jest.fn(),
      } as unknown as jest.Mocked<IStatusView>,
    };

    controller = new Controller(mockModel, themeService, mockViews);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test("applies the model preference and coordinates theme selection", async () => {
    controller.initialize();

    expect(document.documentElement.dataset.theme).toBe("light");
    expect(mockViews.menuView.render).toHaveBeenCalledWith(
      expect.objectContaining({ themePreference: "system" }),
    );

    const onThemePreference =
      mockViews.menuView.bindThemePreference.mock.calls[0][0];
    onThemePreference("dark");

    expect(mockThemeStorage.setThemePreference).toHaveBeenCalledWith("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(mockViews.menuView.updateThemePreference).toHaveBeenCalledWith(
      "dark",
    );
  });

  describe("startGame", () => {
    test("initializes the model and prepares one round", async () => {
      // @ts-expect-error - accessing private for testing
      await controller.startGame();

      expect(mockModel.setDefaultMatchData).toHaveBeenCalled();
      expect(mockViews.arenaView.clear).toHaveBeenCalledTimes(1);
      expect(mockViews.statsView.update).toHaveBeenCalledTimes(1);
      expect(mockViews.statusView.handleEvent).toHaveBeenNthCalledWith(1, {
        type: "PREPARE",
      });
      expect(mockViews.gameView.toggleVisibility).toHaveBeenCalledWith(true);
    });
  });

  test("displays zero when the stored player score is corrupted", () => {
    localStorage.setItem("playerScore", "not-a-number");
    controller = new Controller(
      new Model(new LocalStorageGameStorage()),
      themeService,
      mockViews,
    );

    // @ts-expect-error - accessing private for testing
    controller.updateStatsView();

    expect(mockViews.statsView.update).toHaveBeenCalledWith(
      expect.objectContaining({ playerScore: 0 }),
    );
  });

  describe("endRound", () => {
    test("updates scores and sets 'Start New Match' button when match is over", async () => {
      mockModel.isMatchOver.mockReturnValue(true);

      // @ts-expect-error - accessing private for testing
      await controller.endRound();

      expect(mockModel.getMatchWinner).toHaveBeenCalled();
      expect(mockViews.arenaView.playMatchResult).toHaveBeenCalledWith(
        "player",
        false,
      );
      expect(mockModel.incrementWinnerScore).toHaveBeenCalledWith("player");

      expect(mockViews.statsView.update).toHaveBeenCalled();

      expect(mockViews.controlsView.render).toHaveBeenCalledWith(
        expect.objectContaining({
          isMatchOver: true,
        }),
      );
      expect(mockModel.setMatch).toHaveBeenCalledWith(null);
    });

    test("passes the double-KO flag to playMatchResult", async () => {
      mockModel.isMatchOver.mockReturnValue(true);
      mockModel.isDoubleKO.mockReturnValue(true);

      // @ts-expect-error - accessing private for testing
      await controller.endRound();

      expect(mockViews.arenaView.playMatchResult).toHaveBeenCalledWith(
        "player",
        true,
      );
    });

    test("increments round and handles next round if match continues", async () => {
      jest.useFakeTimers();
      mockModel.isMatchOver.mockReturnValue(false);

      // @ts-expect-error - accessing private for testing
      const endRoundPromise = controller.endRound();

      expect(mockModel.increaseRoundNumber).toHaveBeenCalled();

      await jest.advanceTimersByTimeAsync(250);
      await endRoundPromise;
      expect(mockModel.resetMoves).toHaveBeenCalled();
    });

    test("forces a match winner when the round limit is reached", async () => {
      mockModel.getRoundNumber.mockReturnValue(MAX_ROUNDS);
      mockModel.isMatchOver.mockReturnValue(false);

      // @ts-expect-error - accessing private for testing
      await controller.endRound();

      expect(mockModel.forceMatchWinner).toHaveBeenCalled();
      expect(mockViews.statusView.handleEvent).toHaveBeenCalledWith({
        type: "ROUND_LIMIT_REACHED",
      });
      expect(mockModel.incrementWinnerScore).toHaveBeenCalledWith("player");
      expect(mockViews.controlsView.render).toHaveBeenCalledWith(
        expect.objectContaining({
          isMatchOver: true,
        }),
      );
      expect(mockModel.increaseRoundNumber).not.toHaveBeenCalled();
    });

    test("does not increment a score when the forced match result is a draw", async () => {
      mockModel.getRoundNumber.mockReturnValue(MAX_ROUNDS);
      mockModel.isMatchOver.mockReturnValue(false);
      mockModel.forceMatchWinner.mockReturnValue("draw");

      // @ts-expect-error - accessing private for testing
      await controller.endRound();

      expect(mockModel.forceMatchWinner).toHaveBeenCalled();
      expect(mockViews.arenaView.playMatchResult).toHaveBeenCalledWith(
        "draw",
        false,
      );
      expect(mockModel.incrementWinnerScore).not.toHaveBeenCalled();
      expect(mockViews.controlsView.render).toHaveBeenCalledWith(
        expect.objectContaining({
          isMatchOver: true,
        }),
      );
      expect(mockModel.setMatch).toHaveBeenCalledWith(null);
    });

    test("announces game over and resets the model after the final match", async () => {
      mockModel.isMatchOver.mockReturnValue(true);
      mockModel.getMatchNumber.mockReturnValue(MAX_MATCHES);

      await (
        controller as unknown as { endRound: () => Promise<void> }
      ).endRound();

      expect(mockViews.arenaView.setAnnouncement).toHaveBeenCalledWith({
        type: "GAME_OVER",
        outcome: "gameWin",
      });
      expect(mockModel.resetGame).toHaveBeenCalled();
      expect(mockModel.setMatch).not.toHaveBeenCalledWith(null);
    });
  });

  describe("handlePlayerMove", () => {
    test("executes the full combat sequence", async () => {
      jest.useFakeTimers();
      (mockModel.evaluateRound as jest.Mock).mockReturnValue({
        winner: "player",
        damageCalculated: 50,
      });

      const movePromise = controller.handlePlayerMove(MOVES.ROCK);
      expect(mockViews.statusView.handleEvent).toHaveBeenCalledWith({
        type: "LOCK_IN",
      });
      expect(mockViews.controlsView.flipAll).toHaveBeenCalledWith(false);

      await jest.advanceTimersByTimeAsync(250);
      await movePromise;

      expect(mockModel.registerPlayerMove).toHaveBeenCalledWith(MOVES.ROCK);
      expect(mockViews.arenaView.playRoundSequence).toHaveBeenCalled();
    });

    test("logs a model error from the bound move handler", async () => {
      jest.useFakeTimers();
      const error = new Error("model failure");
      mockModel.getCalculatedComputerMove.mockImplementation(() => {
        throw error;
      });
      const logError = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});
      controller.initialize();
      const moveHandler =
        mockViews.controlsView.bindPlayerMove.mock.calls[0][0];

      moveHandler(MOVES.ROCK);
      await jest.advanceTimersByTimeAsync(0);

      expect(logError).toHaveBeenCalledWith(error);
      logError.mockRestore();
    });
  });

  describe("resetGameState", () => {
    test("completely wipes model data without rebinding menu actions", () => {
      controller.initialize();
      mockViews.statsView.update.mockClear();
      mockViews.arenaView.clear.mockClear();

      controller.resetGameState();

      expect(mockModel.resetGame).toHaveBeenCalled();
      expect(mockViews.statsView.update).toHaveBeenCalledTimes(1);
      expect(mockViews.arenaView.clear).toHaveBeenCalledTimes(1);
      expect(mockViews.controlsView.toggleVisibility).toHaveBeenCalledWith(
        false,
      );
      expect(mockViews.menuView.bindStartMatch).toHaveBeenCalledTimes(1);
    });
  });

  describe("initialize", () => {
    test("sets up all initial view states and binds event listeners", () => {
      controller.initialize();

      expect(mockViews.menuView.render).toHaveBeenCalled();
      expect(mockViews.menuView.bindStartMatch).toHaveBeenCalled();
      expect(mockViews.controlsView.bindStartNewMatch).toHaveBeenCalled();
      expect(mockViews.controlsView.bindGoHome).toHaveBeenCalled();
      expect(
        mockViews.statsView.toggleGameStatsVisibility,
      ).toHaveBeenCalledWith(false);
    });
  });
});
