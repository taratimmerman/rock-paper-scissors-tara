import { IModel } from "../model/IModel";
import { IArenaView } from "../views/arena/IArenaView";
import { IControlsView } from "../views/controls/IControlsView";
import { IGameView } from "../views/game/IGameView";
import { IMenuView } from "../views/menu/IMenuView";
import { IStatsView, StatsViewData } from "../views/stats/IStatsView";
import { IStatusView } from "../views/status/IStatusView";
import type { Move, Participant } from "../utils/dataObjectUtils";
import { IThemeService } from "../theme/IThemeService";
import {
  MAX_ROUNDS,
  MOVE_DISPLAY_NAMES,
  PARTICIPANTS,
  PLAYER_MOVES_DATA,
} from "../utils/dataUtils";
import { CHECKMATE_DELAY_MS, delay, NEXT_ROUND_DELAY_MS } from "../utils/delay";

export interface ControllerViews {
  arenaView: IArenaView;
  controlsView: IControlsView;
  gameView: IGameView;
  menuView: IMenuView;
  statsView: IStatsView;
  statusView: IStatusView;
}

export class Controller {
  private model: IModel;
  private arenaView: IArenaView;
  private controlsView: IControlsView;
  private gameView: IGameView;
  private menuView: IMenuView;
  private statsView: IStatsView;
  private statusView: IStatusView;

  constructor(
    model: IModel,
    private readonly themeService: IThemeService,
    views: ControllerViews,
  ) {
    this.model = model;
    this.arenaView = views.arenaView;
    this.controlsView = views.controlsView;
    this.gameView = views.gameView;
    this.menuView = views.menuView;
    this.statsView = views.statsView;
    this.statusView = views.statusView;
  }

  initialize(): void {
    const isMatchActive = this.model.isMatchActive();
    this.themeService.initialize();
    const themePreference = this.themeService.getPreference();
    this.menuView.render({
      isMatchActive,
      hasDataToReset: this.model.hasDataToReset(),
      themePreference,
      matchLimit: this.model.getMatchLimit(),
    });

    this.arenaView.render({ phase: "waiting" });
    this.statusView.render({ message: "" });

    this.updateControlsView();
    this.updateStatsView();

    this.statsView.toggleGameStatsVisibility(false);
    this.controlsView.toggleVisibility(false);
    this.menuView.toggleMenuVisibility(true);

    this.bindMenuActions();
    this.controlsView.bindPlayerMove(
      this.bindAsyncHandler((move) => this.handlePlayerMove(move)),
    );
    this.controlsView.bindStartNewMatch(
      this.bindAsyncHandler(() => this.startGame()),
    );
    this.controlsView.bindGoHome(() => window.location.reload());
  }

  private updateControlsView(
    isMatchOver = this.model.isMatchOver(),
    isGameOver = false,
  ): void {
    this.controlsView.render({
      playerMove: this.model.getPlayerMove(),
      isMatchOver,
      isGameOver,
      taraIsEnabled: this.model.taraIsEnabled(),
      moves: PLAYER_MOVES_DATA,
    });
  }

  private updateStatsView(): void {
    const data: StatsViewData = {
      playerHealth: this.model.getHealth(PARTICIPANTS.PLAYER),
      computerHealth: this.model.getHealth(PARTICIPANTS.COMPUTER),
      playerScore: this.model.getPlayerScore(),
      computerScore: this.model.getComputerScore(),
      playerTara: this.model.getPlayerTaraCount(),
      computerTara: this.model.getComputerTaraCount(),
      playerMostCommonMove: this.model.getPlayerMostCommonMove(),
      computerMostCommonMove: this.model.getComputerMostCommonMove(),
      glow: this.model.getGlowState(),
      matchNumber: this.model.getMatchNumber(),
      matchLimit: this.model.getMatchLimit(),
      roundNumber: this.model.getRoundNumber(),
    };

    this.statsView.update(data);
  }

  private async startGame(): Promise<void> {
    this.model.setDefaultMatchData();

    this.menuView.toggleMenuVisibility(false);
    this.gameView.toggleVisibility(true);
    this.statsView.toggleGameStatsVisibility(true);
    this.controlsView.toggleVisibility(true);

    if (this.model.isMatchOver()) {
      await this.endRound();
    } else {
      await this.handleNextRound();
    }
  }

  private handleGameOver(): void {
    const gameOutcome = this.model.determineGameOutcome();
    this.arenaView.setAnnouncement({
      type: "GAME_OVER",
      outcome: gameOutcome,
    });
    this.model.resetGame();
  }

  private async handleMatchOver(result: Participant | "draw"): Promise<void> {
    const matchNumber = this.model.getMatchNumber();
    const isDoubleKO = this.model.isDoubleKO();

    this.arenaView.playMatchResult(result, isDoubleKO);

    if (result !== "draw") {
      this.model.incrementWinnerScore(result);
    }

    this.updateStatsView();
    const gameEndReason = this.model.getGameEndReason();
    this.updateControlsView(true, gameEndReason != null);

    if (gameEndReason?.reason === "matchLimit") {
      this.statusView.handleEvent({ type: "MATCH_LIMIT_REACHED" });
      this.handleGameOver();
      return;
    }

    if (gameEndReason?.reason === "checkmate") {
      this.arenaView.setAnnouncement({
        type: "CHECKMATE",
        payload: { winner: gameEndReason.winner },
      });
      this.statusView.handleEvent({
        type: "CHECKMATE_REACHED",
        payload: { matchNumber, totalMatches: this.model.getMatchLimit() },
      });
      await delay(CHECKMATE_DELAY_MS);
      this.handleGameOver();
      return;
    }

    this.model.incrementMatchNumber();
    this.model.setMatch(null);
  }

  private async endRound(): Promise<void> {
    const matchOver = this.model.isMatchOver();

    // --- MATCH END ---
    if (matchOver) {
      const result = this.model.getMatchWinner();
      await this.handleMatchOver(result);
      return;
    }

    // --- MAYBE FORCE MATCH END ---
    const roundNumber = this.model.getRoundNumber();
    if (roundNumber >= MAX_ROUNDS) {
      this.statusView.handleEvent({ type: "ROUND_LIMIT_REACHED" });
      const result = this.model.forceMatchWinner();
      await this.handleMatchOver(result);
      return;
    }

    // --- NEXT ROUND ---
    this.model.increaseRoundNumber();
    this.updateStatsView();

    await delay(NEXT_ROUND_DELAY_MS);
    await this.handleNextRound();
  }

  private async handleNextRound(): Promise<void> {
    this.statusView.handleEvent({ type: "PREPARE" });

    this.model.resetMoves();

    this.arenaView.clear();
    this.updateControlsView();
    this.updateStatsView();

    await this.controlsView.flipAll(true);
    this.statusView.handleEvent({ type: "CHOOSE" });
  }

  private resetGameState(): void {
    this.model.resetGame();

    this.menuView.updateMenu({
      isMatchActive: false,
      hasDataToReset: this.model.hasDataToReset(),
    });

    this.arenaView.clear();
    this.updateStatsView();
    this.controlsView.toggleVisibility(false);
  }

  private bindMenuActions(): void {
    this.menuView.bindStartMatch(this.bindAsyncHandler(() => this.startGame()));
    this.menuView.bindResetGame(() => this.resetGameState());
    this.menuView.bindSettings(() => this.menuView.openSettings());
    this.menuView.bindThemePreference((theme) => {
      this.themeService.setPreference(theme);
      this.menuView.updateThemePreference(theme);
    });
    this.menuView.bindMatchLimit((matchLimit) => {
      this.model.setMatchLimit(matchLimit);
      this.menuView.updateMatchLimit(matchLimit);
    });
  }

  private bindAsyncHandler<Args extends unknown[]>(
    handler: (...args: Args) => Promise<void>,
  ): (...args: Args) => void {
    return (...args) => {
      void handler(...args).catch((error: unknown) => console.error(error));
    };
  }

  private async handlePlayerMove(move: Move): Promise<void> {
    this.statusView.handleEvent({ type: "LOCK_IN" });
    await this.controlsView.flipAll(false);

    const computerMove = this.model.getCalculatedComputerMove();
    this.model.registerPlayerMove(move);
    this.model.registerComputerMove(computerMove);

    const roundResult = this.model.evaluateRound();

    // 1. Status bar updates: "You played X. Computer played Y."
    this.statusView.announceRound(
      MOVE_DISPLAY_NAMES[move],
      MOVE_DISPLAY_NAMES[computerMove],
    );

    // 2. Play the visual sequence
    await this.arenaView.playRoundSequence(
      {
        phase: "waiting",
        playerMoveId: move,
        computerMoveId: computerMove,
        winner: roundResult.winner,
        isDoubleKO: roundResult.isDoubleKO,
        damage: roundResult.damageCalculated,
      },
      () => {
        // 💥 IMPACT FRAME 💥

        // Smoothly drop health bars
        this.statsView.updateHealth(
          this.model.getHealth(PARTICIPANTS.PLAYER),
          this.model.getHealth(PARTICIPANTS.COMPUTER),
        );

        // Flash the round outcome text (e.g., "PLAYER LANDS A BLOW!")
        this.arenaView.playRoundResult(roundResult);
      },
    );

    // 3. Resolve the round once all drama and delays are finished
    await this.endRound();
  }
}
