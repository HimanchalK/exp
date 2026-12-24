/** Pseudo-random but stable, so the mountains don't reshuffle on every render. */
const rough = (k: number) => ((k * 7919 + 31) % 97) / 97;

export interface Ridge { line: string; rock: string; snow: string; shade: string; heights: number[] }

/**
 * Draws a month of daily spending as a mountain range in a 100 x 100 box.
 * Two points per day; a costly day is a high, wide peak. Square root keeps small days visible next to rent.
 */
export function buildRidge(totals: number[]): Ridge {
  const max = Math.max(...totals, 1);
  const peaks = totals.map((t) => (t > 0 ? 20 + 66 * Math.sqrt(t / max) : 0));
  const heights = Array.from({ length: totals.length * 2 + 1 }, (_, k) => {
    let h = 0;
    peaks.forEach((p, i) => { h = Math.max(h, p * (1 - Math.abs(k - (2 * i + 1)) / (2 + p / 12))); });
    const own = k % 2 ? peaks[(k - 1) / 2] * 0.12 : 0;
    return Math.min(100, 3 + 6 * rough(k) + h + own);
  });
  const step = 100 / (heights.length - 1);
  const pt = (k: number, h: number) => `${(k * step).toFixed(2)} ${(100 - h).toFixed(2)}`;
  const top = heights.map((h, k) => pt(k, h));
  const snowline = heights.map((h, k) => pt(k, h - Math.max(0, h - 34) * (0.25 + 0.4 * rough(k + 5)))).reverse();
  const shade = heights.flatMap((h, k) =>
    k > 0 && k < heights.length - 2 && h > 30 && h >= heights[k - 1] && h > heights[k + 1]
      ? [`M${pt(k, h)}L${pt(k + 1, heights[k + 1])} ${pt(k + 2, heights[k + 2])} ${pt(k + 1.5, heights[k + 2] * 0.5)} ${pt(k + 0.7, h * 0.25)} ${pt(k + 0.3, h * 0.6)}Z`]
      : []);
  return {
    line: `M${top.join('L')}`,
    rock: `M${top.join('L')}L100 100L0 100Z`,
    snow: `M${top.join('L')}L${snowline.join('L')}Z`,
    shade: shade.join(''),
    heights,
  };
}
