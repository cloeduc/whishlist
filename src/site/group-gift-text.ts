import type { GroupGiftTotals } from "../domain/group-gift-view";
import { formatPrice } from "../domain/price";

type Translate = (key: string, options?: Record<string, unknown>) => string;

/**
 * « 2 participants · il reste 20 € » (028): the line every page shows for a group gift.
 * `t` is the `public` namespace; `priceLocale` an Intl locale.
 */
export function groupGiftSummaryText(t: Translate, totals: GroupGiftTotals, priceLocale: string): string {
  const parts = [t("groupGift.participants", { count: totals.participantCount })];
  if (totals.goalReached) parts.push(t("groupGift.goalReached"));
  else if (totals.remainingCents !== null) {
    parts.push(t("groupGift.remaining", { amount: formatPrice(totals.remainingCents, priceLocale) }));
  } else if (totals.totalCents > 0) {
    parts.push(t("groupGift.total", { amount: formatPrice(totals.totalCents, priceLocale) }));
  }
  return parts.join(" · ");
}

/**
 * « Votre part : 30 € · il reste 20 € » under a group gift of « Mes réservations » (account page, app 029).
 * `t` is the `auth` namespace; `priceLocale` an Intl locale.
 */
export function myGiftShareText(
  t: Translate,
  gift: { amountCents: number | null; remainingCents: number | null },
  priceLocale: string,
): string {
  const parts: string[] = [];
  if (gift.amountCents !== null) parts.push(t("account.offersAmount", { amount: formatPrice(gift.amountCents, priceLocale) }));
  if (gift.remainingCents !== null) {
    parts.push(
      gift.remainingCents > 0
        ? t("account.offersRemaining", { amount: formatPrice(gift.remainingCents, priceLocale) })
        : t("account.offersGoalReached"),
    );
  }
  return parts.join(" · ");
}
