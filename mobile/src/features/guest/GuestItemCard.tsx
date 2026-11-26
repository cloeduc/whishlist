import { router, type Href } from "expo-router";
import { useCallback, useState } from "react";
import { Linking, View } from "react-native";
import { useTranslation } from "react-i18next";

import { groupGiftSummaryText } from "../../../../src/site/group-gift-text";

import type { Schemas } from "@/api/client";
import { currentLocale, intlLocale } from "@/i18n";
import { useServerAction } from "@/features/errors";
import { useSplitSelection } from "@/features/lists/SplitSelection";
import { useOnline } from "@/network";
import { tokens } from "@/theme/tokens";
import { Alert } from "@/ui/Alert";
import { Badge } from "@/ui/Badge";
import { Button } from "@/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/Card";
import { ConfirmDialog } from "@/ui/ConfirmDialog";
import { Stars } from "@/ui/Stars";
import { Text } from "@/ui/Text";

import { cancelGuestReservation } from "./api";
import { giftKey } from "./GuestListContext";

/** Only web links open: an idea's address comes from the list, not from this phone (011). */
export function webUrl(url: string | null): string | null {
  return url && /^https?:\/\//i.test(url) ? url : null;
}

/**
 * An idea of the guest view, like the site `PublicItemCard`: name, priority, price, « pour qui », link,
 * then « Réserver ce cadeau », or the cancellation of one's own reservation. A group gift (028) shows
 * its participants and what is left, and opens its own screen (« Participer », « Voir le cadeau commun »).
 */
export function GuestItemCard({
  index,
  readToken,
  list,
  item,
  onCancelled,
}: {
  index: number;
  readToken: string;
  list: Schemas["PublicList"];
  item: Schemas["PublicItem"];
  onCancelled: () => void;
}) {
  const { t } = useTranslation("public");
  const online = useOnline();
  const [confirming, setConfirming] = useState(false);
  const person = list.people.find((entry) => entry.id === item.personId)?.label ?? "";
  const link = webUrl(item.url);
  const gift = item.groupGift ?? null;
  const selection = useSplitSelection();
  // Side by side on a tablet (029): the idea opens on the right, in place of the one shown there.
  const open = (id: string, href: Href) => (selection.split ? selection.select(id, () => router.replace(href)) : router.push(href));
  const active = selection.split && (selection.activeId === item.id || (gift !== null && selection.activeId === giftKey(gift.token)));
  const cancel = useServerAction(
    useCallback(async () => {
      if (!item.reservationId) return;
      await cancelGuestReservation(readToken, item.reservationId);
      onCancelled();
    }, [readToken, item.reservationId, onCancelled]),
  );

  return (
    <Card testID={`guest.item-${index}`} style={active ? { borderWidth: tokens.borderWidth * 2 } : undefined}>
      {active ? <View testID={`guest.item-${index}-active`} style={{ position: "absolute" }} /> : null}
      <CardHeader
        action={
          item.priceLabel ? (
            <Text size="title" weight="heading">
              {item.priceLabel}
            </Text>
          ) : undefined
        }
      >
        <CardTitle>{item.name}</CardTitle>
        <Stars value={item.priority} />
      </CardHeader>
      <CardContent>
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: tokens.space[1] }}>
          {person ? <Badge variant="neutral">{person}</Badge> : null}
          {gift ? <Badge variant="neutral">{t("groupGift.badge")}</Badge> : null}
          {gift?.mine ? <Badge>{t("groupGift.mine")}</Badge> : null}
          {gift?.mine && gift.status === "complete" ? <Badge>{t("groupGift.complete")}</Badge> : null}
          {item.mine && !gift ? <Badge>{t("reservation.mine")}</Badge> : null}
        </View>
        {gift ? (
          <Text testID={`guest.group-gift-${index}`} weight="heading">
            {groupGiftSummaryText(t, gift, intlLocale(currentLocale()))}
          </Text>
        ) : null}
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: tokens.space[2] }}>
          {gift ? (
            <Button
              testID={`guest.group-gift-open-${index}`}
              title={gift.mine ? t("groupGift.open") : t("groupGift.join")}
              accessibilityLabel={
                gift.mine ? t("groupGift.openAria", { name: item.name }) : t("groupGift.joinAria", { name: item.name })
              }
              variant={gift.mine ? "neutral" : "default"}
              size="sm"
              onPress={() => open(giftKey(gift.token), `/guest/${readToken}/gift/${gift.token}` as Href)}
            />
          ) : item.mine && item.reservationId ? (
            <Button
              testID={`guest.cancel-${index}`}
              title={t("reservation.cancel")}
              variant="neutral"
              size="sm"
              disabled={!online || cancel.busy}
              onPress={() => setConfirming(true)}
            />
          ) : (
            <Button
              testID={`guest.offer-${index}`}
              title={t("iOffer")}
              accessibilityLabel={t("iOfferAria", { name: item.name })}
              size="sm"
              onPress={() => open(item.id, `/guest/${readToken}/reserve?itemId=${encodeURIComponent(item.id)}` as Href)}
            />
          )}
          {link ? (
            <Button
              testID={`guest.link-${index}`}
              title={t("buyLink")}
              accessibilityLabel={t("buyLinkAria", { name: item.name })}
              variant="link"
              size="sm"
              onPress={() => void Linking.openURL(link)}
            />
          ) : null}
        </View>
        {cancel.error ? <Alert variant="destructive">{cancel.error}</Alert> : null}
      </CardContent>
      <ConfirmDialog
        visible={confirming}
        title={t("reservation.cancelTitle")}
        body={t("reservation.cancelBody")}
        confirmLabel={t("reservation.cancelConfirm")}
        keepLabel={t("reservation.cancelKeep")}
        destructive
        onConfirm={() => {
          setConfirming(false);
          void cancel.run();
        }}
        onKeep={() => setConfirming(false)}
        testID={`guest.cancel-confirm-${index}`}
      />
    </Card>
  );
}
