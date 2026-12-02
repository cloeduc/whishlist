import { createContext, useContext, type ReactNode } from "react";
import { View } from "react-native";

import { SPLIT_PANE_WIDTH } from "@/layout/layout";
import { useLayout } from "@/layout/useLayout";
import { tokens } from "@/theme/tokens";

const PaneHostContext = createContext(false);

/**
 * True inside a `SplitView` that hosts the list: the list's index screen then draws nothing of its own,
 * the list lives in the pane (029, review). Outside one (tests of a screen alone), the screen draws the list.
 */
export function usePaneHost(): boolean {
  return useContext(PaneHostContext);
}

/**
 * List and detail side by side on a tablet in landscape (029, R5): `pane` (the list) on the left,
 * `children` (a route's `Stack`) on the right. Both always stay in the same place of the tree, and the list
 * is always drawn in the pane: full width on the list's index screen when not side by side, hidden under
 * another screen. A rotation or a resized window therefore never remounts the list (scroll, open
 * categories, open dialogs) nor the screen on the right (what is being typed).
 *
 * - `sideBySide`: the route opens next to the list and the list is ready;
 * - `onIndex`: the route is the list itself, so the pane takes the whole width when not side by side.
 */
export function SplitView({
  pane,
  sideBySide,
  onIndex,
  children,
}: {
  pane: ReactNode;
  sideBySide: boolean;
  onIndex: boolean;
  children: ReactNode;
}) {
  const layout = useLayout();
  const side = layout.split && sideBySide;
  const paneFull = !side && onIndex && pane !== null;
  return (
    <PaneHostContext.Provider value={pane !== null}>
      <View style={{ flex: 1, flexDirection: "row" }}>
        <View style={side ? { width: SPLIT_PANE_WIDTH } : paneFull ? { flex: 1 } : { display: "none" }}>
          {pane}
          {side ? <SideMarker testID="split.pane" /> : null}
        </View>
        {side ? (
          <View
            style={{ width: tokens.borderWidth, backgroundColor: tokens.colors.black }}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          />
        ) : null}
        <View style={paneFull ? { display: "none" } : { flex: 1 }}>
          {children}
          {side ? <SideMarker testID="split.detail" /> : null}
        </View>
      </View>
    </PaneHostContext.Provider>
  );
}

/** Marker of a side for the e2e flows and tests, over the whole side; it never takes a touch. */
function SideMarker({ testID }: { testID: string }) {
  return <View testID={testID} pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />;
}
