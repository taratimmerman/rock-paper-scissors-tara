export type CardTheme = "player" | "computer";

interface RenderCardInnerOptions {
  theme: CardTheme;
  backImage: string;
  iconMarkup?: string;
  label?: string;
  flipped?: boolean;
}

export function renderCardInner({
  theme,
  backImage,
  iconMarkup = "❓",
  label = "Waiting...",
  flipped = false,
}: RenderCardInnerOptions): string {
  return `
    <div class="card-inner${flipped ? " is-flipped" : ""}">
      <div class="card-back ${theme}-theme">
        <img
          src="${backImage}"
          alt=""
          class="card-back-image"
          aria-hidden="true"
        />
      </div>
      <div class="card-front ${theme}-theme">
        <span class="icon" aria-hidden="true">${iconMarkup}</span>
        <span class="label">${label}</span>
      </div>
    </div>
  `;
}
