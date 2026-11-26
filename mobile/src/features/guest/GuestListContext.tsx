import { router, type Href } from "expo-router";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { useSession } from "@/auth/session";

import { memberListIdFor, useGuestList, type GuestState } from "./useGuestList";

/** « Toute la liste », « Tout le monde », « Tous les prix ». */
export const ALL = "all";

/** Selection key of a group gift opened next to the list (the list's ideas use their own id). */
export function giftKey(token: string): string {
  return `gift:${token}`;
}

export type GuestFilters = {
  type: string;
  setType: (type: string) => void;
  who: string;
  setWho: (who: string) => void;
  budgetKey: string;
  setBudgetKey: (budget: string) => void;
};

/** A guest list, its loading state and its filters: shared by the pane and the screens of the guest view (029). */
export type GuestListModel = {
  readToken: string;
  state: GuestState;
  reload: () => void;
  filters: GuestFilters;
};

type ModelOptions = {
  /** Signed in: first check whether the account is a member (local copy), before any server call (R9). */
  checkMember: boolean;
  initialType?: string;
};

function useGuestListModel(readToken: string, { checkMember, initialType }: ModelOptions, active: boolean): GuestListModel {
  const session = useSession();
  const mustCheck = active && checkMember && session.status === "signedIn";
  const [checked, setChecked] = useState(false);
  const { state, reload } = useGuestList(readToken, active && (!mustCheck || checked));
  const [type, setType] = useState(initialType ?? ALL);
  const [who, setWho] = useState(ALL);
  const [budgetKey, setBudgetKey] = useState(ALL);

  // A member lands on their member view, except from « Voir comme un invité » (`preview=1`).
  useEffect(() => {
    if (!mustCheck) return;
    let alive = true;
    void memberListIdFor(readToken).then((listId) => {
      if (!alive) return;
      if (listId) router.replace(`/lists/${listId}` as Href);
      else setChecked(true);
    });
    return () => {
      alive = false;
    };
  }, [mustCheck, readToken]);

  return useMemo(
    () => ({ readToken, state, reload, filters: { type, setType, who, setWho, budgetKey, setBudgetKey } }),
    [readToken, state, reload, type, who, budgetKey],
  );
}

const GuestListContext = createContext<GuestListModel | null>(null);

/** Held by the guest layout: one load and one set of filters for the pane and the screen on the right. */
export function GuestListProvider({ readToken, children, ...options }: ModelOptions & { readToken: string; children: ReactNode }) {
  const model = useGuestListModel(readToken, options, true);
  return <GuestListContext.Provider value={model}>{children}</GuestListContext.Provider>;
}

/** The layout's shared list, or `null` outside the guest layout. */
export function useSharedGuestList(): GuestListModel | null {
  return useContext(GuestListContext);
}

/** The shared list inside the guest layout; a screen rendered alone loads its own. */
export function useGuestListFor(readToken: string, options: ModelOptions): GuestListModel {
  const shared = useContext(GuestListContext);
  const own = useGuestListModel(readToken, options, shared === null);
  return shared ?? own;
}
