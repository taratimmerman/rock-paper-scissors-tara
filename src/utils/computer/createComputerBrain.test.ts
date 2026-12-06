import { AdaptiveComputer } from "./AdaptiveComputer";
import { E2EComputerBrain } from "./E2EComputerBrain";
import { createComputerBrain } from "./createComputerBrain";

describe("createComputerBrain", () => {
  const originalNodeEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
  });

  test("wraps the adaptive brain outside production", () => {
    process.env.NODE_ENV = "test";

    expect(createComputerBrain()).toBeInstanceOf(E2EComputerBrain);
  });

  test("uses the adaptive brain in production", () => {
    process.env.NODE_ENV = "production";

    expect(createComputerBrain()).toBeInstanceOf(AdaptiveComputer);
  });
});
