import { Stack, useGlobalSearchParams, useLocalSearchParams, useSegments } from "expo-router";
import type { ReactNode } from "react";

import { IdeasPane } from "@/features/lists/IdeasPane";
import { ListProvider, useList } from "@/features/lists/ListContext";
import { ListScreen } from "@/features/lists/ListScreen";
import { detailRoute } from "@/features/lists/detail-route";
import { SplitSelectionProvider } from "@/features/lists/SplitSelection";
import { useLayout } from "@/layout/useLayout";
import { ListThemeProvider } from "@/theme/ListTheme";
import { SplitView } from "@/ui/SplitView";

function Themed({ children }: { children: ReactNode }) {
  const { list } = useList();
  return <ListThemeProvider theme={list?.theme}>{children}</ListThemeProvider>;
}

/** The Ideas tab, always drawn here (029): full width on its own, one column next to an idea. */
function Pane({ sideBySide }: { sideBySide: boolean }) {
  const layout = useLayout();
  const contentWidth = layout.split && sideBySide ? layout.paneContentWidth : undefined;
  return <ListScreen tab="idees">{(list) => <IdeasPane list={list} contentWidth={contentWidth} />}</ListScreen>;
}

function ListSplit({ showPane, onIndex }: { showPane: boolean; onIndex: boolean }) {
  const { list, missing } = useList();
  // A list that is not (or no longer) readable gets no pane: its screen says so on the whole width.
  const sideBySide = showPane && list !== null && list !== undefined && !missing;
  return (
    <SplitView pane={<Pane sideBySide={sideBySide} />} sideBySide={sideBySide} onIndex={onIndex}>
      <Stack screenOptions={{ headerShown: false, animation: "none" }}>
        <Stack.Screen name="items/new" options={{ animation: "slide_from_bottom" }} />
        <Stack.Screen name="items/[itemId]" options={{ animation: "slide_from_bottom" }} />
      </Stack>
    </SplitView>
  );
}

/** A list's screens share its data and take the colors of its theme (FR-031). */
export default function ListLayout() {
  const { listId } = useLocalSearchParams<{ listId: string }>();
  const segments = useSegments();
  const { itemId } = useGlobalSearchParams<{ itemId?: string }>();
  const { showPane, onIndex, activeId } = detailRoute(segments, itemId);
  return (
    <ListProvider listId={listId}>
      <Themed>
        <SplitSelectionProvider activeId={activeId}>
          <ListSplit showPane={showPane} onIndex={onIndex} />
        </SplitSelectionProvider>
      </Themed>
    </ListProvider>
  );
}
