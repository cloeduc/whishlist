import { screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { layoutFor, type WindowSize } from "@/layout/layout";

/**
 * Window of the app in the tests (029), shared by the files that mock `useLayout`:
 *
 *   jest.mock("@/layout/useLayout", () => require("../helpers/window").layoutMock);
 *
 * then `setWindow(LANDSCAPE)` (or any size) before drawing. A phone until a test says otherwise.
 */
export const PHONE = { width: 390, height: 844, fontScale: 1 };
export const PORTRAIT = { width: 834, height: 1194, fontScale: 1 };
export const LANDSCAPE = { width: 1194, height: 834, fontScale: 1 };

const current: Required<WindowSize> = { ...PHONE };

/** Changes the window; what is not given keeps its value (a font scale alone, for example). */
export function setWindow(size: Partial<WindowSize>): void {
  Object.assign(current, size);
}

/** Main area set by the sidebar (`MainWidth`) is ignored: the tests that need it use the real hook. */
export const layoutMock = {
  MainWidth: jest.requireActual("@/layout/useLayout").MainWidth,
  useLayout: () => layoutFor(current),
  useWindowLayout: () => layoutFor(current),
};

/** Width given to each card of a grid (the cells' testID is `<grid testID>-cell`). */
export function cellWidths(gridId: string): unknown[] {
  return screen.getAllByTestId(`${gridId}-cell`).map((cell) => StyleSheet.flatten(cell.props.style).width);
}
