import { AdaptiveComputer } from "./AdaptiveComputer";
import { E2EComputerBrain } from "./E2EComputerBrain";
import { IComputerBrain } from "./IComputerBrain";

export function createComputerBrain(): IComputerBrain {
  const brain = new AdaptiveComputer();

  const nodeProcess =
    typeof globalThis === "object" && "process" in globalThis
      ? (
          globalThis as typeof globalThis & {
            process?: { env?: { NODE_ENV?: string } };
          }
        ).process
      : undefined;

  if (nodeProcess?.env?.NODE_ENV !== "production") {
    return new E2EComputerBrain(brain);
  }

  return brain;
}
