import { commandContext } from "@/src/server/api/context";
import { apiError, apiJson, apiPreflight, withApi } from "@/src/server/api/http";
import { listMyReservations } from "@/src/server/commands/account";

export const runtime = "nodejs";

/** « Mes réservations » of the account, on every list (029, US6). */
export const GET = withApi(async (api) => {
  const result = await listMyReservations(await commandContext(api));
  if (!result.ok) return apiError(result.error, api.locale, api.cors);
  return apiJson({ reservations: result.reservations }, 200, api.cors);
});

export const OPTIONS = apiPreflight;
