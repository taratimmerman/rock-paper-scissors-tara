import { Model } from "./model/Model";
import { Controller, ControllerViews } from "./controller/Controller";
import Modal from "./components/modal/Modal";
import { createComputerBrain } from "./utils/computer/createComputerBrain";
import { LocalStorageGameStorage } from "./storage/LocalStorageGameStorage";
import { ThemeSettings } from "./theme/ThemeSettings";
import { ThemeService } from "./theme/ThemeService";

import ArenaView from "./views/arena/ArenaView";
import ControlsView from "./views/controls/ControlsView";
import GameView from "./views/game/GameView";
import MenuView from "./views/menu/MenuView";
import StatsView from "./views/stats/StatsView";
import StatusView from "./views/status/StatusView";

document.addEventListener("DOMContentLoaded", () => {
  const gameStorage = new LocalStorageGameStorage();
  const model = new Model(gameStorage, createComputerBrain());
  const themeService = new ThemeService(new ThemeSettings(gameStorage));

  const views: ControllerViews = {
    arenaView: new ArenaView(),
    controlsView: new ControlsView(),
    gameView: new GameView(),
    menuView: new MenuView(new Modal()),
    statsView: new StatsView(),
    statusView: new StatusView(),
  };
  const controller = new Controller(model, themeService, views);

  controller.initialize();
});
