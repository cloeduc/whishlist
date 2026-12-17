import type { ReactNode } from "react";
import { View } from "react-native";

import type { ReadingWidth } from "@/layout/layout";
import { useLayout } from "@/layout/useLayout";

/**
 * A centered column that keeps a reading width on a tablet (029: the site's `max-w-md`, `max-w-lg`,
 * `max-w-3xl`) and spans the width on a phone. Always rendered, so a rotation never changes the tree.
 */
export function ReadingColumn({ width = "content", gap, children }: { width?: ReadingWidth; gap?: number; children: ReactNode }) {
  const layout = useLayout();
  return <View style={{ width: "100%", maxWidth: layout.readingWidth(width), alignSelf: "center", gap }}>{children}</View>;
}
