import { createContext, useContext, useRef, type ReactNode, type RefObject } from "react";
import { FlatList, RefreshControl, ScrollView, View, type HostInstance, type ListRenderItem, type ScrollViewInstance } from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";

import type { Layout, ReadingWidth } from "@/layout/layout";
import { useLayout } from "@/layout/useLayout";
import { useTheme } from "@/theme/ListTheme";
import { tokens } from "@/theme/tokens";

import { ReadingColumn } from "./ReadingColumn";
import { useSidebar } from "./SidebarShell";

function contentStyle(layout: Layout) {
  return {
    padding: layout.margin,
    // Room for the offset shadow of the last blocks.
    paddingBottom: tokens.space[6] + tokens.shadowOffset,
  };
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
  const { coveredEdges } = useSidebar();
  const scroll = useRef<ScrollViewInstance>(null);
  return (
    <SafeAreaView testID={testID} edges={edges.filter((edge) => !coveredEdges.includes(edge))} style={{ flex: 1, backgroundColor: palette.background }}>
      {header ? (
        <View style={{ paddingHorizontal: layout.margin, paddingTop: tokens.space[2] }}>
          <ReadingColumn width={width} gap={tokens.space[6]}>
            {header}
          </ReadingColumn>
        </View>
      ) : null}
      <ScrollView
        ref={scroll}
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
        <ScreenScroll.Provider value={scroll}>
          <ReadingColumn width={width} gap={tokens.space[6]}>
            {children}
          </ReadingColumn>
        </ScreenScroll.Provider>
      </ScrollView>
    </SafeAreaView>
  );
}

/** Scroll view of the `Screen` around, for `ScrollAnchor`. */
const ScreenScroll = createContext<RefObject<ScrollViewInstance | null> | null>(null);

/**
 * Scrolls the `Screen` around once, on arrival, so that its content shows at the top (an idea opened from
 * « Mes réservations », 029). Later layouts (rotation, filters) leave the scrolling to the person.
 */
export function ScrollAnchor({ children }: { children: ReactNode }) {
  const scroll = useContext(ScreenScroll);
  const anchor = useRef<HostInstance>(null);
  const done = useRef(false);
  return (
    <View
      ref={anchor}
      collapsable={false}
      onLayout={() => {
        const content = scroll?.current?.getInnerViewRef();
        if (done.current || !content || !anchor.current) return;
        done.current = true;
        anchor.current.measureLayout(content, (_x, y) => scroll?.current?.scrollTo({ y: Math.max(0, y - tokens.space[4]), animated: true }));
      }}
    >
      {children}
    </View>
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
  const { coveredEdges } = useSidebar();
  const edges: Edge[] = ["top", "left", "right"];
  return (
    <SafeAreaView testID={testID} edges={edges.filter((edge) => !coveredEdges.includes(edge))} style={{ flex: 1, backgroundColor: palette.background }}>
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
