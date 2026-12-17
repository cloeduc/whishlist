import { createContext, useContext, useMemo } from "react";
import { useWindowDimensions } from "react-native";

import { layoutFor, mainAreaLayout, type Layout } from "./layout";

/** Width of the main area when the sidebar takes part of the window (029, US5); `undefined`: the window. */
export const MainWidth = createContext<number | undefined>(undefined);

/** Layout of the whole window, whatever the sidebar takes: for the sidebar itself. */
export function useWindowLayout(): Layout {
  const { width, height, fontScale } = useWindowDimensions();
  return useMemo(() => layoutFor({ width, height, fontScale }), [width, height, fontScale]);
}

/**
 * Layout of the area the screens draw in (follows rotation, iPad multitasking and the docked sidebar):
 * the only way screens read its size.
 */
export function useLayout(): Layout {
  const { width, height, fontScale } = useWindowDimensions();
  const main = useContext(MainWidth);
  return useMemo(() => mainAreaLayout({ width, height, fontScale }, main), [main, width, height, fontScale]);
}
