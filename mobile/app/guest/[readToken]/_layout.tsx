import { Stack, useGlobalSearchParams, useLocalSearchParams, useSegments } from "expo-router";
import { useState } from "react";

import { giftKey, GuestListProvider, useSharedGuestList } from "@/features/guest/GuestListContext";
import { GuestListView } from "@/features/guest/GuestListView";
import { guestRoute } from "@/features/lists/detail-route";
import { SplitSelectionProvider } from "@/features/lists/SplitSelection";
import { useLayout } from "@/layout/useLayout";
import { ListThemeProvider } from "@/theme/ListTheme";
import { tokens } from "@/theme/tokens";
import { SplitView } from "@/ui/SplitView";

/** Screens of the guest view that open next to the list on a tablet in landscape (029, contracts/layout.md). */
const PANE_ROUTES = new Set(["index", "reserve", "gift"]);

/**
 * Guest view of a list (011): one load and one set of filters shared by its screens, and on a tablet in
 * landscape the list in a pane next to the idea, the reservation or the group gift (029, research R5).
 * The addresses do not change; the `Stack` always stays in the same place, so a rotation keeps its screen.
 */
export default function GuestLayout() {
  const { readToken } = useLocalSearchParams<{ readToken: string }>();
  // Another list opened over this one (a link to `/guest/B` on `/guest/A`) starts from scratch: no model,
  // filter, unlock or member check of the previous list survives (principle II).
  return <GuestLayoutFor key={readToken} readToken={readToken} />;
}

function GuestLayoutFor({ readToken }: { readToken: string }) {
  const params = useGlobalSearchParams<{ itemId?: string; token?: string; typeId?: string; preview?: string }>();
  const route = guestRoute(useSegments());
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
  const sideBySide = ready !== null && PANE_ROUTES.has(route);
  return (
    <SplitView
      sideBySide={sideBySide}
      onIndex={route === "index"}
      pane={
        model && ready ? (
          <ListThemeProvider theme={ready.list.theme}>
            <GuestListView
              model={model}
              list={ready.list}
              fetchedAt={ready.fetchedAt}
              gridWidth={layout.split && sideBySide ? layout.paneContentWidth : undefined}
            />
          </ListThemeProvider>
        ) : null
      }
    >
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: tokens.colors.background } }} />
    </SplitView>
  );
}
