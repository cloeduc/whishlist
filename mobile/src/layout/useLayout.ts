import { useMemo } from "react";
import { useWindowDimensions } from "react-native";

import { layoutFor, type Layout } from "./layout";

/** Layout of the app's window (follows rotation and iPad multitasking); the only way screens read its size. */
export function useLayout(): Layout {
  const { width, height, fontScale } = useWindowDimensions();
  return useMemo(() => layoutFor({ width, height, fontScale }), [width, height, fontScale]);
}
