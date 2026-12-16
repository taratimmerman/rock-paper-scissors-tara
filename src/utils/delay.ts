export const NEXT_ROUND_DELAY_MS = 250;
export const CHECKMATE_DELAY_MS = 1500;

export function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}
