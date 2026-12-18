import { Controller } from "./Controller";
import { IModel } from "../model/IModel";
import { IArenaView } from "../views/arena/IArenaView";
import { IControlsView } from "../views/controls/IControlsView";
import { IGameView } from "../views/game/IGameView";
import { IMenuView } from "../views/menu/IMenuView";
import { IStatsView } from "../views/stats/IStatsView";
import { IStatusView } from "../views/status/IStatusView";
import { DEFAULT_MATCH_LIMIT, MAX_ROUNDS, MOVES } from "../utils/dataUtils";
import type { ThemePreference } from "../utils/dataObjectUtils";
import { ThemeSettings } from "../theme/ThemeSettings";
import { ThemeService } from "../theme/ThemeService";

describe("Controller", () => {
  let controller: Controller;
  let mockModel: jest.Mocked<IModel>;
  let themeService: ThemeService;
  let mockThemeStorage: jest.Mocked<{
    getThemePreference(): ThemePreference | null;
    setThemePreference(theme: ThemePreference): void;
  }>;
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
      getMatchLimit: jest.fn().mockReturnValue(DEFAULT_MATCH_LIMIT),
      setMatchLimit: jest.fn(),
      isMatchLimitLocked: jest.fn().mockReturnValue(true),
      getPlayerMove: jest.fn().mockReturnValue(MOVES.ROCK),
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
      getGlowState: jest.fn().mockReturnValue({
        player: "none",
        computer: "none",
        intensity: 0,
      }),
      getGameEndReason: jest.fn().mockReturnValue(null),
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
      evaluateRound: jest.fn().mockReturnValue({
        winner: "player",
        damageCalculated: 50,
        isDoubleKO: false,
      }),
      setMatch: jest.fn(),
      isMatchActive: jest.fn().mockReturnValue(false),
      hasDataToReset: jest.fn().mockReturnValue(true),
      determineGameOutcome: jest.fn().mockReturnValue("gameWin"),
      resetGame: jest.fn(),
    };

    // 2. Setup Mock Views
    mockViews = {
      arenaView: {
        render: jest.fn(),
        clear: jest.fn(),
        playRoundSequence: jest.fn().mockResolvedValue(undefined),
        update: jest.fn(),
        setAnnouncement: jest.fn(),
        playRoundResult: jest.fn(),
        playMatchResult: jest.fn(),
      },
      controlsView: {
        render: jest.fn(),
        toggleVisibility: jest.fn(),
        flipAll: jest.fn().mockResolvedValue(undefined),
        bindPlayerMove: jest.fn(),
        bindStartNewMatch: jest.fn(),
        bindGoHome: jest.fn(),
      },
      gameView: {
        toggleVisibility: jest.fn(),
      },
      menuView: {
        render: jest.fn(),
        toggleMenuVisibility: jest.fn(),
        updateMenu: jest.fn(),
        bindStartMatch: jest.fn(),
        bindResetGame: jest.fn(),
        bindSettings: jest.fn(),
        bindThemePreference: jest.fn(),
        bindMatchLimit: jest.fn(),
        openSettings: jest.fn(),
        updateThemePreference: jest.fn(),
        updateMatchLimit: jest.fn(),
      },
      statsView: {
        update: jest.fn(),
        updateHealth: jest.fn(),
        toggleGameStatsVisibility: jest.fn(),
      },
      statusView: {
        render: jest.fn(),
        setMessage: jest.fn(),
        handleEvent: jest.fn(),
        announceRound: jest.fn(),
      },
    };

    controller = new Controller(mockModel, themeService, mockViews);
  });

  afterEach(() => {
    jest.useRealTimers();
    localStorage.clear();
  });

  const initializeAndCaptureHandlers = () => {
    controller.initialize();
    return {
      onThemePreference:
        mockViews.menuView.bindThemePreference.mock.calls[0][0],
      onStartMatch: mockViews.menuView.bindStartMatch.mock.calls[0][0],
      onResetGame: mockViews.menuView.bindResetGame.mock.calls[0][0],
      onPlayerMove: mockViews.controlsView.bindPlayerMove.mock.calls[0][0],
    };
  };

  const flushAsyncHandler = async (): Promise<void> => {
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
  };

  test("applies the model preference and coordinates theme selection", async () => {
    controller.initialize();

    expect(document.documentElement.dataset.theme).toBe("light");
    expect(mockViews.menuView.render).toHaveBeenCalledWith(
      expect.objectContaining({
        themePreference: "system",
        matchLimit: DEFAULT_MATCH_LIMIT,
      }),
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

  test("routes match limit selections to the model and menu view", () => {
    controller.initialize();

    const onMatchLimit = mockViews.menuView.bindMatchLimit.mock.calls[0][0];
    onMatchLimit(9);

    expect(mockModel.setMatchLimit).toHaveBeenCalledWith(9);
    expect(mockViews.menuView.updateMatchLimit).toHaveBeenCalledWith(9);
  });

  describe("startGame", () => {
    test("initializes the model and prepares one round", async () => {
      const { onStartMatch } = initializeAndCaptureHandlers();
      mockViews.statsView.update.mockClear();
      onStartMatch();
      await flushAsyncHandler();

      expect(mockModel.setDefaultMatchData).toHaveBeenCalled();
      expect(mockViews.arenaView.clear).toHaveBeenCalledTimes(1);
      expect(mockViews.statsView.update).toHaveBeenCalledTimes(1);
      expect(mockViews.statusView.handleEvent).toHaveBeenNthCalledWith(1, {
        type: "PREPARE",
      });
      expect(mockViews.gameView.toggleVisibility).toHaveBeenCalledWith(true);
    });
  });

  test("maps model values into the stats view", () => {
    mockModel.getHealth.mockImplementation((participant) =>
      participant === "player" ? 70 : 40,
    );
    mockModel.getPlayerScore.mockReturnValue(3);
    mockModel.getComputerScore.mockReturnValue(2);
    mockModel.getPlayerTaraCount.mockReturnValue(1);
    mockModel.getComputerTaraCount.mockReturnValue(2);
    mockModel.getPlayerMostCommonMove.mockReturnValue(MOVES.ROCK);
    mockModel.getComputerMostCommonMove.mockReturnValue(MOVES.PAPER);
    mockModel.getMatchNumber.mockReturnValue(4);
    mockModel.getMatchLimit.mockReturnValue(9);
    mockModel.getRoundNumber.mockReturnValue(5);

    initializeAndCaptureHandlers();

    expect(mockViews.statsView.update).toHaveBeenCalledWith({
      playerHealth: 70,
      computerHealth: 40,
      playerScore: 3,
      computerScore: 2,
      playerTara: 1,
      computerTara: 2,
      playerMostCommonMove: MOVES.ROCK,
      computerMostCommonMove: MOVES.PAPER,
      glow: { player: "none", computer: "none", intensity: 0 },
      matchNumber: 4,
      matchLimit: 9,
      roundNumber: 5,
    });
  });

  describe("endRound", () => {
    test("updates scores and sets 'Start New Match' button when match is over", async () => {
      mockModel.isMatchOver.mockReturnValue(true);
      const { onPlayerMove } = initializeAndCaptureHandlers();
      onPlayerMove(MOVES.ROCK);
      await flushAsyncHandler();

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
          isGameOver: false,
        }),
      );
      expect(mockModel.setMatch).toHaveBeenCalledWith(null);
    });

    test("passes the double-KO flag to playMatchResult", async () => {
      mockModel.isMatchOver.mockReturnValue(true);
      mockModel.isDoubleKO.mockReturnValue(true);
      const { onPlayerMove } = initializeAndCaptureHandlers();
      onPlayerMove(MOVES.ROCK);
      await flushAsyncHandler();

      expect(mockViews.arenaView.playMatchResult).toHaveBeenCalledWith(
        "player",
        true,
      );
    });

    test("increments round and handles next round if match continues", async () => {
      jest.useFakeTimers();
      mockModel.isMatchOver.mockReturnValue(false);
      const { onPlayerMove } = initializeAndCaptureHandlers();
      onPlayerMove(MOVES.ROCK);
      await jest.advanceTimersByTimeAsync(250);

      expect(mockModel.increaseRoundNumber).toHaveBeenCalled();
      expect(mockModel.resetMoves).toHaveBeenCalled();
      expect(mockViews.controlsView.render).toHaveBeenLastCalledWith(
        expect.objectContaining({
          isMatchOver: false,
          isGameOver: false,
        }),
      );
    });

    test("forces a match winner when the round limit is reached", async () => {
      mockModel.getRoundNumber.mockReturnValue(MAX_ROUNDS);
      mockModel.isMatchOver.mockReturnValue(false);
      const { onPlayerMove } = initializeAndCaptureHandlers();
      onPlayerMove(MOVES.ROCK);
      await flushAsyncHandler();

      expect(mockModel.forceMatchWinner).toHaveBeenCalled();
      expect(mockViews.statusView.handleEvent).toHaveBeenCalledWith({
        type: "ROUND_LIMIT_REACHED",
      });
      expect(mockModel.incrementWinnerScore).toHaveBeenCalledWith("player");
      expect(mockViews.controlsView.render).toHaveBeenCalledWith(
        expect.objectContaining({
          isMatchOver: true,
          isGameOver: false,
        }),
      );
      expect(mockModel.increaseRoundNumber).not.toHaveBeenCalled();
    });

    test("does not increment a score when the forced match result is a draw", async () => {
      mockModel.getRoundNumber.mockReturnValue(MAX_ROUNDS);
      mockModel.isMatchOver.mockReturnValue(false);
      mockModel.forceMatchWinner.mockReturnValue("draw");
      const { onPlayerMove } = initializeAndCaptureHandlers();
      onPlayerMove(MOVES.ROCK);
      await flushAsyncHandler();

      expect(mockModel.forceMatchWinner).toHaveBeenCalled();
      expect(mockViews.arenaView.playMatchResult).toHaveBeenCalledWith(
        "draw",
        false,
      );
      expect(mockModel.incrementWinnerScore).not.toHaveBeenCalled();
      expect(mockViews.controlsView.render).toHaveBeenCalledWith(
        expect.objectContaining({
          isMatchOver: true,
          isGameOver: false,
        }),
      );
      expect(mockModel.setMatch).toHaveBeenCalledWith(null);
    });

    test("announces game over and resets the model after the final match", async () => {
      mockModel.isMatchOver.mockReturnValue(true);
      mockModel.getMatchNumber.mockReturnValue(DEFAULT_MATCH_LIMIT);
      mockModel.getGameEndReason.mockReturnValue({ reason: "matchLimit" });
      const { onPlayerMove } = initializeAndCaptureHandlers();
      onPlayerMove(MOVES.ROCK);
      await flushAsyncHandler();

      expect(mockViews.arenaView.setAnnouncement).toHaveBeenCalledWith({
        type: "GAME_OVER",
        outcome: "gameWin",
      });
      expect(mockModel.resetGame).toHaveBeenCalled();
      expect(mockModel.setMatch).not.toHaveBeenCalledWith(null);
      expect(mockViews.controlsView.render).toHaveBeenCalledWith(
        expect.objectContaining({
          isMatchOver: true,
          isGameOver: true,
        }),
      );
    });

    test("announces checkmate before game over after the delay", async () => {
      jest.useFakeTimers();
      mockModel.isMatchOver.mockReturnValue(true);
      mockModel.getMatchNumber.mockReturnValue(5);
      mockModel.getMatchLimit.mockReturnValue(9);
      mockModel.getGameEndReason.mockReturnValue({
        reason: "checkmate",
        winner: "player",
      });
      const { onPlayerMove } = initializeAndCaptureHandlers();

      onPlayerMove(MOVES.ROCK);
      await jest.advanceTimersByTimeAsync(0);

      expect(mockViews.arenaView.setAnnouncement).toHaveBeenCalledWith({
        type: "CHECKMATE",
        payload: { winner: "player" },
      });
      expect(mockViews.statusView.handleEvent).toHaveBeenCalledWith({
        type: "CHECKMATE_REACHED",
        payload: { matchNumber: 5, totalMatches: 9 },
      });
      expect(mockViews.controlsView.render).toHaveBeenCalledWith(
        expect.objectContaining({
          isMatchOver: true,
          isGameOver: true,
        }),
      );
      expect(mockModel.resetGame).not.toHaveBeenCalled();

      await jest.advanceTimersByTimeAsync(1499);
      expect(mockModel.resetGame).not.toHaveBeenCalled();

      await jest.advanceTimersByTimeAsync(1);
      expect(mockViews.arenaView.setAnnouncement).toHaveBeenLastCalledWith({
        type: "GAME_OVER",
        outcome: "gameWin",
      });
      expect(mockModel.resetGame).toHaveBeenCalled();
    });

    test("continues the game when the model has no game end reason", async () => {
      mockModel.isMatchOver.mockReturnValue(true);
      mockModel.getGameEndReason.mockReturnValue(null);
      const { onPlayerMove } = initializeAndCaptureHandlers();

      onPlayerMove(MOVES.ROCK);
      await flushAsyncHandler();

      expect(mockModel.incrementMatchNumber).toHaveBeenCalled();
      expect(mockModel.setMatch).toHaveBeenCalledWith(null);
      expect(mockModel.resetGame).not.toHaveBeenCalled();
      expect(mockViews.controlsView.render).toHaveBeenCalledWith(
        expect.objectContaining({
          isMatchOver: true,
          isGameOver: false,
        }),
      );
    });
  });

  describe("handlePlayerMove", () => {
    test("executes the full combat sequence", async () => {
      jest.useFakeTimers();
      (mockModel.evaluateRound as jest.Mock).mockReturnValue({
        winner: "player",
        damageCalculated: 50,
        isDoubleKO: false,
      });
      const { onPlayerMove } = initializeAndCaptureHandlers();
      onPlayerMove(MOVES.ROCK);
      expect(mockViews.statusView.handleEvent).toHaveBeenCalledWith({
        type: "LOCK_IN",
      });
      expect(mockViews.controlsView.flipAll).toHaveBeenCalledWith(false);

      await jest.advanceTimersByTimeAsync(250);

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
      const { onResetGame } = initializeAndCaptureHandlers();
      mockViews.statsView.update.mockClear();
      mockViews.arenaView.clear.mockClear();

      onResetGame();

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
      expect(mockViews.controlsView.render).toHaveBeenCalledWith(
        expect.objectContaining({
          isMatchOver: false,
          isGameOver: false,
        }),
      );
    });
  });
});
