/**
 * Layout of the app from the size of its window (029, data-model.md): `phone` below 600 wide, as before;
 * `tablet` from 600 (reading widths, grids); `split` from 960 in landscape (list and detail side by side).
 * Pure: no React Native import, so it is tested without rendering.
 */

import { tokens } from "@/theme/tokens";

export type LayoutKind = "phone" | "tablet";

/** Named reading widths, taken from the site (`max-w-md`, `max-w-lg`, `max-w-3xl`); `wide` for grids. */
export type ReadingWidth = "form" | "account" | "content" | "wide";

export const TABLET_MIN_WIDTH = 600;
export const SPLIT_MIN_WIDTH = 960;
export const CARD_MIN_WIDTH = 300;
export const MAX_COLUMNS = 4;
export const WIDE_MAX = 1280;
export const SPLIT_PANE_WIDTH = 400;
export const GRID_GAP = tokens.space[4];

const PHONE_MARGIN = tokens.space[4];
const TABLET_MARGIN = tokens.space[6];

export const READING_WIDTHS: Record<ReadingWidth, number> = { form: 448, account: 512, content: 768, wide: WIDE_MAX };

export type Layout = {
  kind: LayoutKind;
  split: boolean;
  margin: number;
  columns: number;
  fontScale: number;
  /** Width left for the content of the side-by-side pane, inside its margins. */
  paneContentWidth: number;
  /** Maximum width of a screen's content; `undefined` on a phone (full width). */
  readingWidth: (width: ReadingWidth) => number | undefined;
};

export type WindowSize = { width: number; height: number; fontScale?: number };

/** Number of grid columns that fit in `contentWidth`: fewer when the text is larger (FR-013), 1 to 4. */
export function columnsFor(contentWidth: number, fontScale = 1): number {
  const cardWidth = CARD_MIN_WIDTH * Math.max(1, fontScale);
  const fit = Math.floor((contentWidth + GRID_GAP) / (cardWidth + GRID_GAP));
  return Math.min(MAX_COLUMNS, Math.max(1, fit));
}

export function layoutFor({ width, height, fontScale = 1 }: WindowSize): Layout {
  const kind: LayoutKind = width >= TABLET_MIN_WIDTH ? "tablet" : "phone";
  const tablet = kind === "tablet";
  const margin = tablet ? TABLET_MARGIN : PHONE_MARGIN;
  const usable = Math.min(width, WIDE_MAX) - 2 * margin;
  return {
    kind,
    split: tablet && width >= SPLIT_MIN_WIDTH && width > height,
    margin,
    columns: tablet ? columnsFor(usable, fontScale) : 1,
    fontScale,
    paneContentWidth: SPLIT_PANE_WIDTH - 2 * margin,
    readingWidth: (reading) => (tablet ? READING_WIDTHS[reading] : undefined),
  };
}

/**
 * Layout of the area left to the screens. `mainWidth` is set when the sidebar is docked: no idea is open then
 * (FR-018b), so there is nothing to show side by side, however wide the area is (13" iPad, SC-008).
 */
export function mainAreaLayout(window: WindowSize, mainWidth?: number): Layout {
  if (mainWidth === undefined) return layoutFor(window);
  return { ...layoutFor({ ...window, width: mainWidth }), split: false };
}
