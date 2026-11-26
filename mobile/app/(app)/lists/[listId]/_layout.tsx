import { Stack, useGlobalSearchParams, useLocalSearchParams, useSegments } from "expo-router";
import type { ReactNode } from "react";

import { IdeasPane } from "@/features/lists/IdeasPane";
import { ListProvider, useList } from "@/features/lists/ListContext";
import { ListScreen } from "@/features/lists/ListScreen";
import { detailRoute } from "@/features/lists/detail-route";
import { SplitSelectionProvider } from "@/features/lists/SplitSelection";
import { SPLIT_PANE_WIDTH } from "@/layout/layout";
import { useLayout } from "@/layout/useLayout";
import { ListThemeProvider } from "@/theme/ListTheme";
import { SplitView } from "@/ui/SplitView";

function Themed({ children }: { children: ReactNode }) {
  const { list } = useList();
  return <ListThemeProvider theme={list?.theme}>{children}</ListThemeProvider>;
}

function Pane() {
  const { margin } = useLayout();
  return <ListScreen tab="idees">{(list) => <IdeasPane list={list} contentWidth={SPLIT_PANE_WIDTH - 2 * margin} />}</ListScreen>;
}

/** A list's screens share its data and take the colors of its theme (FR-031). */
export default function ListLayout() {
  const { listId } = useLocalSearchParams<{ listId: string }>();
  const segments = useSegments();
  const { itemId } = useGlobalSearchParams<{ itemId?: string }>();
  const { showPane, activeId } = detailRoute(segments, itemId);
  return (
    <ListProvider listId={listId}>
      <Themed>
        <SplitSelectionProvider activeId={activeId}>
          <SplitView pane={<Pane />} showPane={showPane}>
            <Stack screenOptions={{ headerShown: false, animation: "none" }}>
              <Stack.Screen name="items/new" options={{ animation: "slide_from_bottom" }} />
              <Stack.Screen name="items/[itemId]" options={{ animation: "slide_from_bottom" }} />
            </Stack>
          </SplitView>
        </SplitSelectionProvider>
      </Themed>
    </ListProvider>
  );
}
