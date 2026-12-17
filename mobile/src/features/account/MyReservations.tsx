import { router, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { myGiftShareText } from "../../../../src/site/group-gift-text";
import type { ApiError } from "@/api/client";
import type { MyReservation } from "@/data/reservations";
import { errorText } from "@/features/errors";
import { currentLocale, intlLocale } from "@/i18n";
import { tokens } from "@/theme/tokens";
import { Alert } from "@/ui/Alert";
import { Badge } from "@/ui/Badge";
import { Card } from "@/ui/Card";
import { Empty } from "@/ui/Empty";
import { LiveGiftMark } from "@/ui/LiveGiftMark";
import { Text } from "@/ui/Text";

/** Where a reservation opens (FR-029): its group gift, else its idea in the list; nothing if the list is gone. */
export function reservationTarget(row: MyReservation): Href | null {
  if (!row.listReadToken) return null;
  if (row.groupGift) return `/guest/${row.listReadToken}/gift/${row.groupGift.token}` as Href;
  return `/guest/${row.listReadToken}?item=${encodeURIComponent(row.itemId)}` as Href;
}

/**
 * « Mes réservations » of the site's account page (029, US6): one card per reservation, with the same
 * information and texts. `rows` is `null` while loading, or when nothing is kept and the server cannot be
 * read: then the server's refusal (`error`), or the offline message when the network is lost.
 */
export function MyReservations({ rows, loaded, error }: { rows: MyReservation[] | null; loaded: boolean; error: ApiError | null }) {
  const { t } = useTranslation(["auth", "mobile"]);
  const refused = error ? (
    <Alert testID="reservations.error" variant="destructive">
      {errorText(error)}
    </Alert>
  ) : null;
  if (rows === null) {
    if (!loaded) return <LiveGiftMark size={40} />;
    if (refused) return refused;
    return (
      <Text testID="reservations.offline" color={tokens.colors.mutedForeground}>
        {t("mobile:reservations.offline")}
      </Text>
    );
  }
  return (
    <View style={{ gap: tokens.space[3] }}>
      {refused}
      {rows.length === 0 ? (
        <Empty testID="reservations.empty" title={t("auth:account.offersEmpty")} description={t("auth:account.offersEmptyHint")} />
      ) : null}
      {rows.map((row) => (
        <ReservationCard key={row.reservationId} row={row} />
      ))}
    </View>
  );
}

function ReservationCard({ row }: { row: MyReservation }) {
  const { t } = useTranslation("auth");
  const locale = intlLocale(currentLocale());
  const target = reservationTarget(row);
  const gift = row.groupGift;
  const giftLine = gift ? myGiftShareText(t, gift, locale) : "";
  return (
    <Card
      testID={`reservations.item-${row.reservationId}`}
      accessibilityLabel={row.itemName}
      onPress={target ? () => router.push(target) : undefined}
      style={{ paddingHorizontal: tokens.space[4] }}
    >
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: tokens.space[2] }}>
        <View style={{ flexShrink: 1, gap: tokens.space[1] }}>
          <Text weight="heading">{row.itemName}</Text>
          <Text size="sm" color={tokens.colors.mutedForeground}>
            {row.listTitle}
          </Text>
        </View>
        {row.priceLabel ? (
          <Text size="lg" weight="heading">
            {row.priceLabel}
          </Text>
        ) : null}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: tokens.space[2] }}>
        {row.typeLabel ? <Badge>{row.typeLabel}</Badge> : null}
        {row.fromName ? <Badge variant="highlight">{t("account.offeredAs", { name: row.fromName })}</Badge> : null}
        {gift ? <Badge>{t("account.offersGroupGift")}</Badge> : null}
        {gift?.status === "complete" ? <Badge variant="highlight">{t("account.offersComplete")}</Badge> : null}
      </View>
      {giftLine ? <Text size="sm">{giftLine}</Text> : null}
      {row.note ? <Text size="sm">{row.note}</Text> : null}
    </Card>
  );
}
