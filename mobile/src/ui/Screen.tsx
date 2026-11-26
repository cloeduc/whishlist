import type { ReactNode } from "react";
import { FlatList, RefreshControl, ScrollView, View, type ListRenderItem } from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";

import type { Layout, ReadingWidth } from "@/layout/layout";
import { useLayout } from "@/layout/useLayout";
import { useTheme } from "@/theme/ListTheme";
import { tokens } from "@/theme/tokens";

function contentStyle(layout: Layout) {
  return {
    padding: layout.margin,
    // Room for the offset shadow of the last blocks.
    paddingBottom: tokens.space[6] + tokens.shadowOffset,
  };
}

/**
 * Column of a screen's content. On a tablet it keeps a reading width and is centered (029, FR-006);
 * on a phone it spans the width. Always rendered, so a rotation never changes the tree around a form.
 */
function Column({ layout, width, children }: { layout: Layout; width: ReadingWidth; children: ReactNode }) {
  return (
    <View style={{ width: "100%", maxWidth: layout.readingWidth(width), alignSelf: "center", gap: tokens.space[6] }}>
      {children}
    </View>
  );
}

/**
 * Site background (or the list theme), side margins, scrolling.
 * `onRefresh` enables pull to refresh (FR-017). `width` is the reading width on a tablet (029).
 */
export function Screen({
  children,
  header,
  onRefresh,
  refreshing = false,
  edges = ["top", "left", "right"],
  width = "content",
  testID,
}: {
  children: ReactNode;
  /** Fixed block above the content (offline banner). */
  header?: ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
  edges?: Edge[];
  width?: ReadingWidth;
  /** `<écran>.screen`: e2e flows wait for it to know the screen is ready. */
  testID?: string;
}) {
  const palette = useTheme();
  const layout = useLayout();
  return (
    <SafeAreaView testID={testID} edges={edges} style={{ flex: 1, backgroundColor: palette.background }}>
      {header ? (
        <View style={{ paddingHorizontal: layout.margin, paddingTop: tokens.space[2] }}>
          <Column layout={layout} width={width}>
            {header}
          </Column>
        </View>
      ) : null}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        // The number pad (price) has no « OK » key on iOS: scrolling dismisses it.
        keyboardDismissMode="on-drag"
        // The content scrolls above the keyboard: the submit button stays reachable.
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={contentStyle(layout)}
        refreshControl={
          onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={palette.main} colors={[palette.main]} /> : undefined
        }
      >
        <Column layout={layout} width={width}>
          {children}
        </Column>
      </ScrollView>
    </SafeAreaView>
  );
}

/** Same screen as `Screen`, for a long list: only the visible rows are drawn. */
export function ScreenList<T>({
  header,
  data,
  renderItem,
  keyExtractor,
  width = "content",
  testID,
}: {
  /** Above the rows, and scrolls with them. */
  header: ReactNode;
  data: readonly T[];
  renderItem: ListRenderItem<T>;
  keyExtractor: (item: T) => string;
  width?: ReadingWidth;
  testID?: string;
}) {
  const palette = useTheme();
  const layout = useLayout();
  const maxWidth = layout.readingWidth(width);
  return (
    <SafeAreaView testID={testID} edges={["top", "left", "right"]} style={{ flex: 1, backgroundColor: palette.background }}>
      <FlatList
        data={data}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListHeaderComponent={<View style={{ gap: tokens.space[6] }}>{header}</View>}
        // The rows keep the reading width too: the whole list is a centered column.
        style={{ width: "100%", maxWidth, alignSelf: "center" }}
        contentContainerStyle={{ ...contentStyle(layout), gap: tokens.space[6] }}
      />
    </SafeAreaView>
  );
}
