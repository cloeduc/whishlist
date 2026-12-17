import "server-only";
import {
  deleteAccount,
  exportAccount,
  previewAccountDeletion,
  type AccountDeletionPreview,
  type AccountExport,
} from "../../domain/account";
import { listMyOffers, type MyOfferRow } from "../../domain/offrir";
import { verifyPassword } from "../../domain/passwords";
import { intlLocale } from "../../i18n/config";
import { readDocument, updateDocument } from "../../store/db";
import { rateLimitForIp } from "../rate-limit";
import { activeUser, type CommandContext, type CommandResult } from "./context";

/** What deleting the signed-in account would delete. Changes nothing. */
export async function previewOwnDeletion(
  ctx: CommandContext,
): Promise<CommandResult<{ preview: AccountDeletionPreview }>> {
  const active = activeUser(ctx);
  if (!active.ok) return active;
  return { ok: true, preview: previewAccountDeletion(await readDocument(), active.user.id) };
}

/**
 * Deletes the signed-in account after checking the password, in a single write.
 * Site cookies and API tokens no longer find the account afterwards.
 */
export async function deleteOwnAccount(ctx: CommandContext, input: { password: string }): Promise<CommandResult> {
  const active = activeUser(ctx);
  if (!active.ok) return active;
  const userId = active.user.id;
  rateLimitForIp(`delete-account:${userId}`, ctx.ip, 10, 15 * 60 * 1000);
  return updateDocument<CommandResult>(async (doc) => {
    const user = doc.users.find((entry) => entry.id === userId);
    if (!user) return { doc, result: { ok: false, error: "accountMissing" } };
    if (!(await verifyPassword(input.password, user.passwordHash))) {
      return { doc, result: { ok: false, error: "wrongCurrentPassword" } };
    }
    const removed = deleteAccount(doc, { userId });
    if (!removed.ok) return { doc, result: removed };
    return { doc: removed.doc, result: { ok: true } };
  });
}

export async function exportOwnAccount(ctx: CommandContext): Promise<CommandResult<{ data: AccountExport }>> {
  const active = activeUser(ctx);
  if (!active.ok) return active;
  rateLimitForIp(`export:${active.user.id}`, ctx.ip, 5, 60 * 60 * 1000);
  const data = exportAccount(await readDocument(), active.user.id, { origin: ctx.origin, locale: ctx.locale });
  if (!data) return { ok: false, error: "accountMissing" };
  return { ok: true, data };
}

/**
 * « Mes réservations » for the app (029, US6): the rows of the site's account page, same order, prices in
 * the request's language. Only the account's own reservations, so surprise mode (020) hides nothing more.
 */
export async function listMyReservations(ctx: CommandContext): Promise<CommandResult<{ reservations: MyOfferRow[] }>> {
  const active = activeUser(ctx);
  if (!active.ok) return active;
  return { ok: true, reservations: listMyOffers(await readDocument(), active.user.id, intlLocale(ctx.locale)) };
}
