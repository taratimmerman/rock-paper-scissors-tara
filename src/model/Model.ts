import {
  GameEndReason,
  GameOutcome,
  GlowState,
  Health,
  Match,
  Move,
  Participant,
  RoundResult,
  StandardMove,
} from "../utils/dataObjectUtils";
import { MOVES, PARTICIPANTS } from "../utils/dataUtils";
import type { MatchLimit } from "../utils/dataUtils";
import {
  ComputerContext,
  IComputerBrain,
} from "../utils/computer/IComputerBrain";
import { AdaptiveComputer } from "../utils/computer/AdaptiveComputer";
import { IGameStorage } from "../storage/IGameStorage";
import { LocalStorageGameStorage } from "../storage/LocalStorageGameStorage";
import {
  determineWinner,
  getDamageAmount,
  getCheckmateWinner,
  getGlowState,
  getWinnerByHealth,
  isStandardMove,
} from "../utils/gameRules";
import { IModel } from "./IModel";
import { MatchState } from "./MatchState";
import { MatchSettings } from "./MatchSettings";
import { MoveTracker } from "./MoveTracker";
import { ScoreKeeper } from "./ScoreKeeper";
import { TaraTracker } from "./TaraTracker";

type ResettableModule = {
  reset(): void;
  hasData(): boolean;
};

export class Model implements IModel {
  private readonly computer: IComputerBrain;
  private readonly matchState: MatchState;
  private readonly matchSettings: MatchSettings;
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
    this.matchSettings = new MatchSettings(gameStorage);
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

  evaluateRound(): RoundResult {
    // Validate intended moves, including Tara consumption and fallback.
    const rawPlayerMove = this.getPlayerMove();
    const rawComputerMove = this.getComputerMove();
    if (!rawPlayerMove || !rawComputerMove) {
      throw new Error("Cannot evaluate round with missing moves.");
    }
    const playerMove = this.getEffectiveMove(
      PARTICIPANTS.PLAYER,
      rawPlayerMove,
    );
    const computerMove = this.getEffectiveMove(
      PARTICIPANTS.COMPUTER,
      rawComputerMove,
    );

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

    const winningMove =
      winner === PARTICIPANTS.PLAYER ? playerMove : computerMove;
    if (isStandardMove(winningMove)) this.taraTracker.grant(winner);
    const loser =
      winner === PARTICIPANTS.PLAYER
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

  isMatchActive(): boolean {
    return this.matchState.isMatchActive();
  }
  hasDataToReset(): boolean {
    return this.resettableModules.some((module) => module.hasData());
  }
  resetGame(): void {
    for (const module of this.resettableModules) module.reset();
  }

  getPlayerScore(): number {
    return this.scoreKeeper.get(PARTICIPANTS.PLAYER);
  }
  getComputerScore(): number {
    return this.scoreKeeper.get(PARTICIPANTS.COMPUTER);
  }

  getPlayerMove(): Move | null {
    return this.moveTracker.getMove(PARTICIPANTS.PLAYER);
  }
  getComputerMove(): Move | null {
    return this.moveTracker.getMove(PARTICIPANTS.COMPUTER);
  }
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
  resetMoves(): void {
    this.moveTracker.resetMoves();
  }
  registerPlayerMove(move: Move): void {
    this.moveTracker.register(PARTICIPANTS.PLAYER, move);
  }
  registerComputerMove(move: Move): void {
    this.moveTracker.register(PARTICIPANTS.COMPUTER, move);
  }
  getPlayerMostCommonMove(): StandardMove | null {
    return this.moveTracker.getMostCommonMove(PARTICIPANTS.PLAYER);
  }
  getComputerMostCommonMove(): StandardMove | null {
    return this.moveTracker.getMostCommonMove(PARTICIPANTS.COMPUTER);
  }
  getRoundNumber(): number {
    return this.matchState.getRoundNumber();
  }
  increaseRoundNumber(): void {
    this.matchState.increaseRoundNumber();
  }

  getPlayerTaraCount(): number {
    return this.taraTracker.get(PARTICIPANTS.PLAYER);
  }
  getComputerTaraCount(): number {
    return this.taraTracker.get(PARTICIPANTS.COMPUTER);
  }
  taraIsEnabled(): boolean {
    return this.getPlayerTaraCount() > 0;
  }

  forceMatchWinner(): Participant | "draw" {
    const playerHealth = this.matchState.getHealth(PARTICIPANTS.PLAYER);
    const computerHealth = this.matchState.getHealth(PARTICIPANTS.COMPUTER);
    return getWinnerByHealth(playerHealth, computerHealth);
  }
  incrementWinnerScore(winner: Participant): void {
    this.scoreKeeper.increment(winner);
  }
  isDoubleKO(): boolean {
    return this.matchState.isDoubleKO();
  }
  setMatch(match: Match | null): void {
    this.matchState.setMatch(match);
  }
  setDefaultMatchData(): void {
    this.matchState.setDefaultMatchData();
  }
  getMatchNumber(): number {
    return this.matchState.getMatchNumber();
  }
  getGlowState(): GlowState {
    return getGlowState(
      this.getPlayerScore(),
      this.getComputerScore(),
      this.getMatchLimit() - this.getMatchNumber() + 1,
    );
  }
  isMatchOver(): boolean {
    return this.matchState.isMatchOver();
  }
  getMatchWinner(): Participant | "draw" {
    return this.matchState.getMatchWinner();
  }
  determineGameOutcome(): GameOutcome {
    return this.scoreKeeper.determineGameOutcome();
  }
  getGameEndReason(): GameEndReason | null {
    const matchNumber = this.getMatchNumber();
    const matchLimit = this.getMatchLimit();
    if (matchNumber >= matchLimit) return { reason: "matchLimit" };

    const winner = getCheckmateWinner(
      this.getPlayerScore(),
      this.getComputerScore(),
      matchLimit - matchNumber,
    );
    return winner ? { reason: "checkmate", winner } : null;
  }
  getMatchLimit(): MatchLimit {
    return this.matchSettings.getMatchLimit();
  }
  setMatchLimit(matchLimit: MatchLimit): void {
    if (this.isMatchLimitLocked()) return;
    this.matchSettings.setMatchLimit(matchLimit);
  }
  isMatchLimitLocked(): boolean {
    return this.hasDataToReset();
  }
  incrementMatchNumber(): void {
    this.matchState.incrementMatchNumber();
  }
  getHealth(participant: Participant): Health {
    return this.matchState.getHealth(participant);
  }
}
