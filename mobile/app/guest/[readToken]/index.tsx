import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useRef } from "react";
import { useTranslation } from "react-i18next";

import { useIsFollowed } from "@/data/store";
import { unlockGuestList } from "@/features/guest/api";
import { GuestFollow } from "@/features/guest/GuestFollow";
import { useGuestListFor } from "@/features/guest/GuestListContext";
import { GuestListView } from "@/features/guest/GuestListView";
import { UnlockCard } from "@/features/guest/UnlockCard";
import { DetailEmpty } from "@/features/lists/DetailEmpty";
import { useSplitSelection } from "@/features/lists/SplitSelection";
import { ListThemeProvider } from "@/theme/ListTheme";
import { Alert } from "@/ui/Alert";
import { BackLink } from "@/ui/BackLink";
import { Button } from "@/ui/Button";
import { Empty } from "@/ui/Empty";
import { Screen } from "@/ui/Screen";
import { usePaneHost } from "@/ui/SplitView";
import { Text } from "@/ui/Text";


/**
 * Public view of a list, opened by its link (011, US4) or from « Listes suivies » (012), like the site's
 * `/l/{readToken}` page: free ideas and those reserved by this phone (or this account), filters by
 * category, « Pour qui ? » and budget, sort by wish level, « Réserver ce cadeau », and with an account « Suivre cette
 * liste » / « Ne plus suivre ». No member action (FR-010b). A member lands on their member view, except
 * from « Voir comme un invité » (`preview=1`). A followed list can be read again offline (local copy).
 */
export default function GuestList() {
  const { t } = useTranslation(["public", "mobile"]);
  const { readToken, typeId, preview } = useLocalSearchParams<{ readToken: string; typeId?: string; preview?: string }>();
  const model = useGuestListFor(readToken, { checkMember: preview !== "1", initialType: typeId });
  const { state, reload } = model;
  const { split } = useSplitSelection();
  const hosted = usePaneHost();
  // Back on the list (after a reservation, for example): reloaded, to show « Réservé par vous ».
  const focusedOnce = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (focusedOnce.current) reload();
      focusedOnce.current = true;
    }, [reload]),
  );

  if (state.status === "loading") {
    return (
      <Screen testID="guest.screen">
        <BackLink />
        <Text>{t("mobile:loading")}</Text>
      </Screen>
    );
  }
  if (state.status === "missing") {
    return (
      <Screen testID="guest.screen">
        <BackLink />
        <Empty testID="guest.missing" title={t("public:missingList")} />
      </Screen>
    );
  }
  if (state.status === "failed") {
    return (
      <Screen testID="guest.screen">
        <BackLink />
        <Alert testID="guest.error" variant="destructive">
          {state.message}
        </Alert>
        <Button testID="guest.retry" title={t("mobile:retry")} variant="neutral" onPress={reload} />
      </Screen>
    );
  }
  if (state.status === "locked") return <Unlock readToken={readToken} onUnlocked={reload} />;
  // Inside the guest layout the list is drawn by its pane (029), so a rotation never remounts it: this
  // screen only fills the right side while no idea is open.
  if (split) return <DetailEmpty testID="guest.detail-empty" description={t("mobile:split.emptyGuestBody")} />;
  if (hosted) return null;
  return (
    <ListThemeProvider theme={state.list.theme}>
      <GuestListView model={model} list={state.list} fetchedAt={state.fetchedAt} />
    </ListThemeProvider>
  );
}

/**
 * Protected list: the password sent with the link, like the site's `ReadUnlockForm`. A followed list
 * whose password changed can also be left from here, without unlocking it.
 */
function Unlock({ readToken, onUnlocked }: { readToken: string; onUnlocked: () => void }) {
  const followed = useIsFollowed(readToken);
  const unlock = useCallback((password: string) => unlockGuestList(readToken, password), [readToken]);
  return (
    <Screen testID="guest.screen">
      <BackLink />
      <UnlockCard
        unlock={unlock}
        onUnlocked={onUnlocked}
        passwordTestID="guest.password"
        errorTestID="guest.unlock-error"
        submitTestID="guest.unlock"
      />
      {followed ? <GuestFollow readToken={readToken} subscribed onChanged={() => router.replace("/")} /> : null}
    </Screen>
  );
}
