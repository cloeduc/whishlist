import { Stack, useGlobalSearchParams, useLocalSearchParams, useSegments } from "expo-router";
import { useState } from "react";

import { giftKey, GuestListProvider, useSharedGuestList } from "@/features/guest/GuestListContext";
import { GuestListView } from "@/features/guest/GuestListView";
import { SplitSelectionProvider } from "@/features/lists/SplitSelection";
import { SPLIT_PANE_WIDTH } from "@/layout/layout";
import { useLayout } from "@/layout/useLayout";
import { ListThemeProvider } from "@/theme/ListTheme";
import { tokens } from "@/theme/tokens";
import { SplitView } from "@/ui/SplitView";

/** Screens of the guest view that open next to the list on a tablet in landscape (029, contracts/layout.md). */
const PANE_ROUTES = new Set(["index", "reserve", "gift"]);

/** Screen of the guest view shown on the right: the segment after `[readToken]`. */
function currentRoute(segments: string[]): string {
  const at = segments.indexOf("[readToken]");
  return (at === -1 ? undefined : segments[at + 1]) ?? "index";
}

/**
 * Guest view of a list (011): one load and one set of filters shared by its screens, and on a tablet in
 * landscape the list in a pane next to the idea, the reservation or the group gift (029, research R5).
 * The addresses do not change; the `Stack` always stays in the same place, so a rotation keeps its screen.
 */
export default function GuestLayout() {
  const { readToken } = useLocalSearchParams<{ readToken: string }>();
  const params = useGlobalSearchParams<{ itemId?: string; token?: string; typeId?: string; preview?: string }>();
  const route = currentRoute(useSegments() as string[]);
  // Decided on arrival: a member opening their own list's link lands on their member view (except a preview).
  const [checkMember] = useState(() => route === "index" && params.preview !== "1");
  const [initialType] = useState(params.typeId);
  const activeId =
    route === "reserve" ? (params.itemId ?? null) : route === "gift" && params.token ? giftKey(params.token) : null;

  return (
    <GuestListProvider readToken={readToken} checkMember={checkMember} initialType={initialType}>
      <SplitSelectionProvider activeId={activeId}>
        <GuestSplit route={route} />
      </SplitSelectionProvider>
    </GuestListProvider>
  );
}

function GuestSplit({ route }: { route: string }) {
  const model = useSharedGuestList();
  const layout = useLayout();
  const ready = model?.state.status === "ready" ? model.state : null;
  return (
    <SplitView
      showPane={ready !== null && PANE_ROUTES.has(route)}
      pane={
        model && ready ? (
          <ListThemeProvider theme={ready.list.theme}>
            <GuestListView model={model} list={ready.list} fetchedAt={ready.fetchedAt} gridWidth={SPLIT_PANE_WIDTH - 2 * layout.margin} />
          </ListThemeProvider>
        ) : null
      }
    >
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: tokens.colors.background } }} />
    </SplitView>
  );
}
