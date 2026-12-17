import { useTranslation } from "react-i18next";

import { useMyReservations } from "@/data/reservations";
import { MyReservations } from "@/features/account/MyReservations";
import { LiveGiftMark } from "@/ui/LiveGiftMark";
import { OfflineBanner } from "@/ui/OfflineBanner";
import { PageTitle } from "@/ui/PageTitle";
import { Screen } from "@/ui/Screen";
import { Text } from "@/ui/Text";
import { tokens } from "@/theme/tokens";

/** « Mes réservations » on every list, opened from the sidebar on a tablet (029, US6, FR-027). */
export default function Reservations() {
  const { t } = useTranslation("auth");
  const { rows, fetchedAt, loaded, error, refreshing, refresh } = useMyReservations();
  if (!loaded && rows === null) return <LiveGiftMark />;
  return (
    <Screen
      testID="reservations.screen"
      width="content"
      header={<OfflineBanner fetchedAt={fetchedAt} pendingCount={0} />}
      onRefresh={() => void refresh()}
      refreshing={refreshing}
    >
      <PageTitle title={t("account.offers")} />
      <Text color={tokens.colors.mutedForeground}>{t("account.offersHint")}</Text>
      <MyReservations rows={rows} loaded={loaded} error={error} />
    </Screen>
  );
}
