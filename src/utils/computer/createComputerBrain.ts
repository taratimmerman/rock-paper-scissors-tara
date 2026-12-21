import { AdaptiveComputer } from "./AdaptiveComputer";
import { E2EComputerBrain } from "./E2EComputerBrain";
import { IComputerBrain } from "./IComputerBrain";

export function createComputerBrain(): IComputerBrain {
  const brain = new AdaptiveComputer();

  if (process.env.NODE_ENV !== "production") {
    return new E2EComputerBrain(brain);
  }

  return brain;
}
