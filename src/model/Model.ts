import {
  GameOutcome,
  Health,
  Match,
  Move,
  Participant,
  RoundResult,
  StandardMove,
} from "../utils/dataObjectUtils";
import { MOVES, PARTICIPANTS } from "../utils/dataUtils";
import {
  ComputerContext,
  IComputerBrain,
} from "../utils/computer/IComputerBrain";
import { AdaptiveComputer } from "../utils/computer/AdaptiveComputer";
import { IGameStorage, ThemePreference } from "../storage/IGameStorage";
import { LocalStorageGameStorage } from "../storage/LocalStorageGameStorage";
import {
  determineWinner,
  doesMoveBeat,
  getDamageAmount,
  getWinnerByHealth,
  isStandardMove,
} from "../utils/gameRules";
import { ThemeSettings } from "./ThemeSettings";
import { IModel } from "./IModel";
import { MatchState } from "./MatchState";
import { MoveTracker } from "./MoveTracker";
import { ScoreKeeper } from "./ScoreKeeper";
import { TaraTracker } from "./TaraTracker";

type ResettableModule = {
  reset(): void;
  hasData(): boolean;
};

export class Model implements IModel {
  private readonly computer: IComputerBrain;
  private readonly themeSettings: ThemeSettings;
  private readonly matchState: MatchState;
  private readonly scoreKeeper: ScoreKeeper;
  private readonly taraTracker: TaraTracker;
  private readonly moveTracker: MoveTracker;
  private readonly resettableModules: readonly ResettableModule[];

  constructor(
    gameStorage: IGameStorage = new LocalStorageGameStorage(),
    computer: IComputerBrain = new AdaptiveComputer(),
  ) {
    this.computer = computer;
    this.matchState = new MatchState(gameStorage);
    this.themeSettings = new ThemeSettings(gameStorage);
    this.scoreKeeper = new ScoreKeeper(gameStorage);
    this.taraTracker = new TaraTracker(gameStorage);
    this.moveTracker = new MoveTracker(gameStorage);
    this.resettableModules = [
      this.scoreKeeper,
      this.taraTracker,
      this.moveTracker,
      this.matchState,
    ];
  }

  getThemePreference(): ThemePreference { return this.themeSettings.get(); }
  setThemePreference(theme: ThemePreference): void { this.themeSettings.set(theme); }
  doesMoveBeat(a: Move, b: Move): boolean { return doesMoveBeat(a, b); }

  evaluateRound(): RoundResult {
    // Validate intended moves, including Tara consumption and fallback.
    const rawPlayerMove = this.getPlayerMove();
    const rawComputerMove = this.getComputerMove();
    if (!rawPlayerMove || !rawComputerMove) {
      throw new Error("Cannot evaluate round with missing moves.");
    }
    const playerMove = this.getEffectiveMove(PARTICIPANTS.PLAYER, rawPlayerMove);
    const computerMove = this.getEffectiveMove(PARTICIPANTS.COMPUTER, rawComputerMove);

    // Calculate the outcome.
    const winner = determineWinner(playerMove, computerMove);
    const taraInPlay = playerMove === MOVES.TARA || computerMove === MOVES.TARA;
    const damage = getDamageAmount(winner === "tie", taraInPlay);

    // Apply the outcome.
    this.applyRoundResults(winner, playerMove, computerMove, damage);

    // Return data for the Controller and View.
    return { winner, damageCalculated: damage, isDoubleKO: this.isDoubleKO() };
  }

  private applyRoundResults(
    winner: Participant | "tie",
    playerMove: Move,
    computerMove: Move,
    damage: number,
  ): void {
    if (winner === "tie") {
      this.matchState.decrementHealth(PARTICIPANTS.PLAYER, damage);
      this.matchState.decrementHealth(PARTICIPANTS.COMPUTER, damage);
      return;
    }

    const winningMove = winner === PARTICIPANTS.PLAYER ? playerMove : computerMove;
    if (isStandardMove(winningMove)) this.taraTracker.grant(winner);
    const loser = winner === PARTICIPANTS.PLAYER
      ? PARTICIPANTS.COMPUTER
      : PARTICIPANTS.PLAYER;
    this.matchState.decrementHealth(loser, damage);
  }

  private getEffectiveMove(participant: Participant, intendedMove: Move): Move {
    if (intendedMove !== MOVES.TARA) return intendedMove;
    if (this.taraTracker.consume(participant)) return MOVES.TARA;
    this.moveTracker.setMove(participant, MOVES.ROCK);
    return MOVES.ROCK;
  }

  isMatchActive(): boolean { return this.matchState.isMatchActive(); }
  hasDataToReset(): boolean {
    return this.resettableModules.some((module) => module.hasData());
  }
  resetGame(): void {
    for (const module of this.resettableModules) module.reset();
  }

  setPlayerScore(score: number): void { this.scoreKeeper.set(PARTICIPANTS.PLAYER, score); }
  setComputerScore(score: number): void { this.scoreKeeper.set(PARTICIPANTS.COMPUTER, score); }
  getPlayerScore(): number { return this.scoreKeeper.get(PARTICIPANTS.PLAYER); }
  getComputerScore(): number { return this.scoreKeeper.get(PARTICIPANTS.COMPUTER); }

  setPlayerMove(move: Move | null): void { this.moveTracker.setMove(PARTICIPANTS.PLAYER, move); }
  getPlayerMove(): Move | null { return this.moveTracker.getMove(PARTICIPANTS.PLAYER); }
  setComputerMove(move: Move | null): void { this.moveTracker.setMove(PARTICIPANTS.COMPUTER, move); }
  getComputerMove(): Move | null { return this.moveTracker.getMove(PARTICIPANTS.COMPUTER); }
  getCalculatedComputerMove(): Move {
    const context: ComputerContext = {
      scores: {
        player: this.getPlayerScore(),
        computer: this.getComputerScore(),
      },
      taras: {
        player: this.getPlayerTaraCount(),
        computer: this.getComputerTaraCount(),
      },
      mostCommonMove: {
        player: this.getPlayerMostCommonMove(),
        computer: this.getComputerMostCommonMove(),
      },
    };
    return this.computer.calculateNextMove(context);
  }
  resetMoves(): void { this.moveTracker.resetMoves(); }
  registerPlayerMove(move: Move): void { this.moveTracker.register(PARTICIPANTS.PLAYER, move); }
  registerComputerMove(move: Move): void { this.moveTracker.register(PARTICIPANTS.COMPUTER, move); }
  setPlayerMostCommonMove(): void { this.moveTracker.setMostCommonMove(PARTICIPANTS.PLAYER); }
  setComputerMostCommonMove(): void { this.moveTracker.setMostCommonMove(PARTICIPANTS.COMPUTER); }
  getPlayerMostCommonMove(): StandardMove | null { return this.moveTracker.getMostCommonMove(PARTICIPANTS.PLAYER); }
  getComputerMostCommonMove(): StandardMove | null { return this.moveTracker.getMostCommonMove(PARTICIPANTS.COMPUTER); }
  showMostCommonMove(): boolean { return this.moveTracker.showMostCommonMove(); }

  getRoundNumber(): number { return this.matchState.getRoundNumber(); }
  setRoundNumber(value: number): void { this.matchState.setRoundNumber(value); }
  increaseRoundNumber(): void { this.matchState.increaseRoundNumber(); }
  isTie(): boolean | "tara-tie" { return this.moveTracker.isTie(); }

  setPlayerTaraCount(count: number): void { this.taraTracker.set(PARTICIPANTS.PLAYER, count); }
  setComputerTaraCount(count: number): void { this.taraTracker.set(PARTICIPANTS.COMPUTER, count); }
  getPlayerTaraCount(): number { return this.taraTracker.get(PARTICIPANTS.PLAYER); }
  getComputerTaraCount(): number { return this.taraTracker.get(PARTICIPANTS.COMPUTER); }
  taraIsEnabled(): boolean { return this.getPlayerTaraCount() > 0; }

  forceMatchWinner(): Participant | "draw" {
    const playerHealth = this.matchState.getHealth(PARTICIPANTS.PLAYER);
    const computerHealth = this.matchState.getHealth(PARTICIPANTS.COMPUTER);
    if (playerHealth === null || computerHealth === null) {
      throw new Error("Cannot force match win without valid health values.");
    }
    return getWinnerByHealth(playerHealth, computerHealth);
  }
  incrementWinnerScore(winner: Participant): void { this.scoreKeeper.increment(winner); }
  isDoubleKO(): boolean { return this.matchState.isDoubleKO(); }
  setMatch(match: Match | null): void { this.matchState.setMatch(match); }
  setMatchNumber(matchNumber: number | null): void { this.matchState.setMatchNumber(matchNumber); }
  setDefaultMatchData(): void { this.matchState.setDefaultMatchData(); }
  getMatchNumber(): number { return this.matchState.getMatchNumber(); }
  isMatchOver(): boolean { return this.matchState.isMatchOver(); }
  getMatchWinner(): Participant | "draw" { return this.matchState.getMatchWinner(); }
  determineGameOutcome(): GameOutcome {
    return this.scoreKeeper.determineGameOutcome();
  }
  incrementMatchNumber(): void { this.matchState.incrementMatchNumber(); }
  getHealth(participant: Participant): Health { return this.matchState.getHealth(participant); }
}
