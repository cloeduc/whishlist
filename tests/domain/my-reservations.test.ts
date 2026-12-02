import assert from "node:assert/strict";
import { test } from "node:test";

import type { Database } from "../../src/domain/types";
import { listMyOffers } from "../../src/domain/offrir";
import { listMyReservations } from "../../src/server/commands/account";
import { readDocument } from "../../src/store/db";
import { apiDocWithSecondList, ctx, withStore } from "./helpers/api-fixtures";

/**
 * Alex reserved Camille's book, and chipped in to a group gift on Camille's list; Camille reserved an idea
 * of Alex's list; a guest without an account reserved one too.
 */
function doc(): Database {
  const data = apiDocWithSecondList();
  let day = 0;
  const reservation = (id: string, wishlistId: string, itemId: string, userId: string | null, extra = {}) => ({
    id,
    wishlistId,
    itemId,
    fromName: userId === "alex" ? "Alex" : "Sam",
    note: null,
    userId,
    createdAt: `2026-02-0${++day}T10:00:00.000Z`,
    groupGiftId: null,
    amountCents: null,
    ...extra,
  });
  data.items.push({ ...data.items.find((item) => item.id === "camille-book")!, id: "camille-bike", name: "Vélo", priceCents: 10000, sortOrder: 9 });
  data.groupGifts.push({ id: "g", wishlistId: "w-camille", itemId: "camille-bike", token: "gift-tok", status: "open", createdAt: "2026-02-01T00:00:00.000Z", completedAt: null });
  data.reservations.push(
    reservation("r-book", "w-camille", "camille-book", "alex"),
    reservation("r-bike-alex", "w-camille", "camille-bike", "alex", { groupGiftId: "g", amountCents: 3000 }),
    reservation("r-bike-sam", "w-camille", "camille-bike", null, { groupGiftId: "g", amountCents: 2000 }),
    reservation("r-camille", "w", "gift", "camille"),
  );
  return data;
}

async function user(id: string) {
  return (await readDocument()).users.find((entry) => entry.id === id)!;
}

test("« Mes réservations » needs an active account", async () => {
  await withStore(doc(), async () => {
    assert.deepEqual(await listMyReservations(ctx()), { ok: false, error: "unauthorized" });
    const forced = { ...(await user("alex")), mustChangePassword: true };
    assert.deepEqual(await listMyReservations(ctx(forced)), { ok: false, error: "mustChangePassword" });
  });
});

test("only the account's own reservations, newest first as on the site, with the idea to open", async () => {
  await withStore(doc(), async () => {
    const result = await listMyReservations(ctx(await user("alex")));
    assert.ok(result.ok);
    if (!result.ok) return;
    assert.deepEqual(
      result.reservations.map((row) => row.reservationId),
      listMyOffers(await readDocument(), "alex", "fr-FR").map((row) => row.reservationId),
    );
    assert.deepEqual(
      result.reservations.map((row) => [row.reservationId, row.itemId, row.listReadToken]),
      [
        ["r-bike-alex", "camille-bike", "rt-camille-1234"],
        ["r-book", "camille-book", "rt-camille-1234"],
      ],
    );
  });
});

test("a group gift gives its link, its state, one's share and what is left", async () => {
  await withStore(doc(), async () => {
    const result = await listMyReservations(ctx(await user("alex")));
    assert.ok(result.ok);
    if (!result.ok) return;
    assert.deepEqual(result.reservations.find((row) => row.reservationId === "r-bike-alex")?.groupGift, {
      token: "gift-tok",
      status: "open",
      amountCents: 3000,
      remainingCents: 5000,
    });
    assert.equal(result.reservations.find((row) => row.reservationId === "r-book")?.groupGift, null);
  });
});

test("prices follow the language of the request", async () => {
  await withStore(doc(), async () => {
    const alex = await user("alex");
    const fr = await listMyReservations(ctx(alex));
    const en = await listMyReservations({ ...ctx(alex), locale: "en" });
    assert.ok(fr.ok && en.ok);
    if (!fr.ok || !en.ok) return;
    const bike = (rows: typeof fr.reservations) => rows.find((row) => row.reservationId === "r-bike-alex")?.priceLabel ?? "";
    assert.match(bike(fr.reservations), /100,00\s€/);
    assert.match(bike(en.reservations), /€100\.00/);
  });
});

test("a row whose list is gone gives an empty read token: the app opens nothing", () => {
  // The store deletes a list's reservations with it; the pure function stays safe anyway.
  const data = doc();
  data.wishlists = data.wishlists.filter((list) => list.id !== "w-camille");
  assert.ok(listMyOffers(data, "alex").every((row) => row.listReadToken === ""));
});

test("surprise mode changes nothing to one's own reservations; those made on one's list never show (020)", async () => {
  const data = doc();
  data.memberships.find((entry) => entry.wishlistId === "w" && entry.userId === "alex")!.surpriseMode = true;
  // Alex reserved an idea of a list where Alex is in surprise mode: it is still Alex's reservation.
  data.reservations.push({ ...data.reservations.find((row) => row.id === "r-book")!, id: "r-own", wishlistId: "w", itemId: "gift2", createdAt: "2026-02-09T10:00:00.000Z" });
  await withStore(data, async () => {
    const result = await listMyReservations(ctx(await user("alex")));
    assert.ok(result.ok);
    if (!result.ok) return;
    const ids = result.reservations.map((row) => row.reservationId);
    assert.deepEqual(ids, ["r-own", "r-bike-alex", "r-book"]);
    // Camille's and a guest's reservations on Alex's list are not Alex's.
    assert.equal(ids.includes("r-camille") || ids.includes("r-taken"), false);
  });
});
