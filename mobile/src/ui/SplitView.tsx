import type { ReactNode } from "react";
import { View } from "react-native";

import { SPLIT_PANE_WIDTH } from "@/layout/layout";
import { useLayout } from "@/layout/useLayout";
import { tokens } from "@/theme/tokens";

/**
 * List and detail side by side on a tablet in landscape (029, R5): `pane` on the left, `children` on the right.
 * `children` (a route's `Stack`) always stays in the same place of the tree, so showing or hiding the pane
 * (rotation, window resized) never remounts the screen on the right nor loses what is being typed.
 */
export function SplitView({ pane, showPane, children }: { pane: ReactNode; showPane: boolean; children: ReactNode }) {
  const layout = useLayout();
  const visible = layout.split && showPane;
  return (
    <View style={{ flex: 1, flexDirection: "row" }}>
      {visible ? (
        <View testID="split.pane" style={{ width: SPLIT_PANE_WIDTH }}>
          {pane}
        </View>
      ) : null}
      {visible ? (
        <View
          style={{ width: tokens.borderWidth, backgroundColor: tokens.colors.black }}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        />
      ) : null}
      <View testID={visible ? "split.detail" : undefined} style={{ flex: 1 }}>
        {children}
      </View>
    </View>
  );
}
