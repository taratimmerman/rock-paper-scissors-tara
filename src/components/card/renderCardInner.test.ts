import { renderCardInner, CardTheme } from "./renderCardInner";

describe("renderCardInner", () => {
  test.each([
    ["player", false],
    ["player", true],
    ["computer", false],
    ["computer", true],
  ] as Array<[CardTheme, boolean]>)(
    "renders the %s theme with flipped=%s",
    (theme, flipped) => {
      const markup = renderCardInner({
        theme,
        backImage: "/card-back.png",
        iconMarkup: "🪨",
        label: "Rock",
        flipped,
      });
      const container = document.createElement("div");
      container.innerHTML = markup;

      const inner = container.querySelector(".card-inner");
      expect(inner?.classList.contains("is-flipped")).toBe(flipped);
      expect(
        container.querySelector(`.card-back.${theme}-theme`),
      ).not.toBeNull();
      expect(
        container.querySelector(`.card-front.${theme}-theme`),
      ).not.toBeNull();
      expect(
        container.querySelector(".card-back-image")?.getAttribute("src"),
      ).toBe("/card-back.png");
      expect(
        container.querySelector(".icon")?.getAttribute("aria-hidden"),
      ).toBe("true");
      expect(container.querySelector(".label")?.textContent).toBe("Rock");
    },
  );

  test("renders the waiting fallback when content is empty", () => {
    const container = document.createElement("div");
    container.innerHTML = renderCardInner({
      theme: "player",
      backImage: "/card-back.png",
    });

    expect(container.querySelector(".icon")?.textContent).toBe("❓");
    expect(container.querySelector(".label")?.textContent).toBe("Waiting...");
  });
});
