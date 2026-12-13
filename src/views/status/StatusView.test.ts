/**
 * @jest-environment jsdom
 */
import StatusView from "./StatusView";

describe("StatusView", () => {
  let status: string;
  let view: StatusView;

  beforeEach(() => {
    document.body.innerHTML = `
      <div id="status-container"></div>
    `;

    status = "Choose your attack!";
    view = new StatusView();
  });

  it("should render the initial message correctly", () => {
    view.render({ message: status });

    const statusElement = document.querySelector("#status");
    expect(statusElement).not.toBeNull();
    expect(statusElement?.textContent).toBe(status);
    expect(statusElement?.classList.contains("dot-matrix-display")).toBe(true);
  });

  it("should update only the textContent when setMessage is called", () => {
    const newStatus = "New Status";

    view.render({ message: status });

    const elementBefore = document.querySelector("#status");
    expect(elementBefore?.textContent).toBe(status);

    view.setMessage(newStatus);

    const elementAfter = document.querySelector("#status");
    expect(elementAfter?.textContent).toBe(newStatus);

    // Check that we didn't destroy and recreate the element (DOM stability)
    expect(elementBefore).toBe(elementAfter);
  });

  it("should maintain the message in internal state", () => {
    view.setMessage(status);

    expect(
      (view as unknown as { _data: { message: string } })._data.message,
    ).toBe(status);
  });

  it("updates the status element when setMessage is called before render", () => {
    document.body.innerHTML = `
      <div id="status-container">
        <p id="status">Previous status</p>
      </div>
    `;

    view.setMessage(status);

    expect(document.querySelector("#status")?.textContent).toBe(status);
  });

  it.each([
    ["LOCK_IN", "Locking in move..."],
    ["PREPARE", "Prepare your next move..."],
    ["CHOOSE", "Choose your attack!"],
    [
      "ROUND_LIMIT_REACHED",
      "Round limit reached. Match resolved by remaining health.",
    ],
    ["MATCH_LIMIT_REACHED", "Match limit reached. Game over."],
  ] as const)("displays the message for %s", (type, message) => {
    view.render({ message: "" });

    view.handleEvent({ type });

    expect(document.querySelector("#status")?.textContent).toBe(message);
  });

  it("displays a CUSTOM event message without translation", () => {
    view.render({ message: "" });

    view.handleEvent({ type: "CUSTOM", message: "Custom status" });

    expect(document.querySelector("#status")?.textContent).toBe(
      "Custom status",
    );
  });

  it("announces round moves in the status element", () => {
    view.render({ message: "" });

    view.announceRound("Rock", "Paper");

    expect(document.querySelector("#status")?.textContent).toBe(
      "You played Rock. Computer played Paper.",
    );
  });
});
