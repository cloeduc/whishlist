import { router, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { formatPrice } from "../../../../src/domain/price";
import type { MyReservation } from "@/data/reservations";
import { currentLocale, intlLocale } from "@/i18n";
import { tokens } from "@/theme/tokens";
import { Badge } from "@/ui/Badge";
import { Card } from "@/ui/Card";
import { Empty } from "@/ui/Empty";
import { Text } from "@/ui/Text";

/** Where a reservation opens (FR-029): its group gift, else its idea in the list; nothing if the list is gone. */
export function reservationTarget(row: MyReservation): Href | null {
  if (!row.listReadToken) return null;
  if (row.groupGift) return `/guest/${row.listReadToken}/gift/${row.groupGift.token}` as Href;
  return `/guest/${row.listReadToken}?item=${encodeURIComponent(row.itemId)}` as Href;
}

/**
 * « Mes réservations » of the site's account page (029, US6): one card per reservation, with the same
 * information and texts. `rows` is `null` when nothing is known yet and the device is offline.
 */
export function MyReservations({ rows }: { rows: MyReservation[] | null }) {
  const { t } = useTranslation(["auth", "mobile"]);
  if (rows === null) {
    return (
      <Text testID="reservations.offline" color={tokens.colors.mutedForeground}>
        {t("mobile:reservations.offline")}
      </Text>
    );
  }
  if (rows.length === 0) {
    return <Empty testID="reservations.empty" title={t("auth:account.offersEmpty")} description={t("auth:account.offersEmptyHint")} />;
  }
  return (
    <View style={{ gap: tokens.space[3] }}>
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
  const giftLine = gift
    ? [
        gift.amountCents !== null ? t("account.offersAmount", { amount: formatPrice(gift.amountCents, locale) }) : null,
        gift.remainingCents === null
          ? null
          : gift.remainingCents > 0
            ? t("account.offersRemaining", { amount: formatPrice(gift.remainingCents, locale) })
            : t("account.offersGoalReached"),
      ]
        .filter(Boolean)
        .join(" · ")
    : "";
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
