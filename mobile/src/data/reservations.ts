import { useCallback, useEffect, useState } from "react";

import { api, ApiError, NetworkError, ok, type Schemas } from "@/api/client";
import { getSnapshot, putSnapshot } from "@/offline/snapshot";

export type MyReservation = Schemas["MyReservation"];

const MY_RESERVATIONS = "me/reservations";

/**
 * « Mes réservations » of the account, on every list (029, US6): read from the server, kept on the device
 * and shown from that copy offline. `rows` is `null` until something is known (nothing kept, no network);
 * `error` is the server's refusal while online (session ended, server error), never a lost network.
 */
export function useMyReservations(): {
  rows: MyReservation[] | null;
  fetchedAt: string | null;
  loaded: boolean;
  error: ApiError | null;
  refreshing: boolean;
  refresh: () => Promise<void>;
} {
  const [rows, setRows] = useState<MyReservation[] | null>(null);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchRows = useCallback(async () => {
    try {
      const body = await ok(api.GET("/me/reservations"));
      const at = new Date().toISOString();
      await putSnapshot(MY_RESERVATIONS, body.reservations, at);
      setRows(body.reservations);
      setFetchedAt(at);
      setError(null);
    } catch (failure) {
      if (failure instanceof ApiError) setError(failure);
      else if (!(failure instanceof NetworkError)) throw failure;
    }
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      const kept = await getSnapshot<MyReservation[]>(MY_RESERVATIONS);
      if (active && kept) {
        setRows(kept.body);
        setFetchedAt(kept.fetchedAt);
      }
      await fetchRows();
      if (active) setLoaded(true);
    })();
    return () => {
      active = false;
    };
  }, [fetchRows]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchRows();
    } finally {
      setRefreshing(false);
    }
  }, [fetchRows]);

  return { rows, fetchedAt, loaded, error, refreshing, refresh };
}
