import { Children, isValidElement, type ReactNode } from "react";
import { View } from "react-native";

import { columnsFor, GRID_GAP } from "@/layout/layout";
import { useLayout } from "@/layout/useLayout";

/**
 * Cards on several columns on a tablet, one on a phone (029, research R4). Each card keeps its key and its
 * parent whatever the number of columns: a rotation changes widths, never the tree, so a card's open dialog
 * or state survives it. `contentWidth` replaces the window's width (the pane of the side-by-side view).
 */
export function Grid({
  children,
  gap = GRID_GAP,
  contentWidth,
  testID,
}: {
  children: ReactNode;
  gap?: number;
  contentWidth?: number;
  testID?: string;
}) {
  const layout = useLayout();
  const columns = contentWidth === undefined ? layout.columns : columnsFor(contentWidth, layout.fontScale);
  const cells = Children.toArray(children);
  return (
    <View testID={testID} style={{ flexDirection: "row", flexWrap: "wrap", rowGap: gap, marginHorizontal: -gap / 2 }}>
      {cells.map((cell, index) => (
        <View
          key={isValidElement(cell) && cell.key !== null ? cell.key : index}
          testID={testID ? `${testID}-cell` : undefined}
          style={{ width: `${100 / columns}%`, paddingHorizontal: gap / 2 }}
        >
          {cell}
        </View>
      ))}
    </View>
  );
}

/** A block next to a grid that must not span a wide screen (empty state): the site's reading width, centered. */
export function ReadingColumn({ children }: { children: ReactNode }) {
  const layout = useLayout();
  return <View style={{ width: "100%", maxWidth: layout.readingWidth("content"), alignSelf: "center" }}>{children}</View>;
}
