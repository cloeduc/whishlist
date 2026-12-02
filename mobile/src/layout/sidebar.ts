/**
 * Sidebar of the app on tablets (029, US5): when it shows, how wide the main area is, where the home
 * screen goes and which entry is highlighted. Pure, tested without rendering. See research R13–R16 of
 * `specs/029-tablet-layout/research.md`.
 */

import type { Layout, WindowSize } from "./layout";

export const SIDEBAR_WIDTH = 320;
export const SIDEBAR_BAR_HEIGHT = 44;

/** `none`: as on a phone; `docked`: sidebar on the left; `collapsed`: top bar whose button opens it over. */
export type SidebarMode = "none" | "docked" | "collapsed";

/** Route groups that keep the sidebar: the signed-in screens, a list seen as a guest, a group gift. */
const SIDEBAR_ROOTS = new Set(["(app)", "guest", "gift"]);

/** An idea, a reservation or a gift is open: the sidebar folds so the list and the detail fit (FR-018b). */
export function detailOpen(segments: readonly string[]): boolean {
  const list = segments.indexOf("[listId]");
  if (segments[0] === "(app)" && list !== -1) return segments[list + 1] === "items";
  if (segments[0] === "guest") return segments[2] === "reserve" || segments[2] === "gift";
  return false;
}

export function sidebarMode(window: Layout, { signedIn, segments }: { signedIn: boolean; segments: readonly string[] }): SidebarMode {
  if (window.kind === "phone" || !signedIn || !SIDEBAR_ROOTS.has(segments[0] ?? "")) return "none";
  return window.split && !detailOpen(segments) ? "docked" : "collapsed";
}

/** Tabs of a list: each one is reached from the sidebar's entry, never pushed over another. */
const LIST_TABS = new Set(["archives", "reservations", "settings", "share"]);

/**
 * A screen the sidebar leads to (a list and its tabs, a followed list, « Mes réservations », the account):
 * with the sidebar, it has no « Retour », the sidebar being the way to every other screen.
 */
export function sidebarRoot(segments: readonly string[]): boolean {
  if (segments[0] === "(app)" && segments[1] === "lists" && segments[2] === "[listId]") {
    return segments.length === 3 || (segments.length === 4 && LIST_TABS.has(segments[3]!));
  }
  if (segments[0] === "guest") return segments.length === 2;
  return segments[0] === "(app)" && (segments[1] === "account" || segments[1] === "reservations");
}

/** Width left to the screens: the window minus the docked sidebar. */
export function mainWidth(window: WindowSize, mode: SidebarMode): number {
  return mode === "docked" ? window.width - SIDEBAR_WIDTH : window.width;
}

/**
 * Where the home screen goes on a tablet (FR-024): the last list opened if it is still there, else the
 * first of one's lists, else the first followed list; `null` keeps the home screen (empty state).
 */
export function homeTarget({
  lastRoute,
  lists,
  subscriptions,
}: {
  lastRoute: string | null;
  lists: readonly { id: string }[];
  subscriptions: readonly { readToken: string }[];
}): string | null {
  const [, root, id] = lastRoute?.split("/") ?? [];
  if (root === "lists" && lists.some((list) => list.id === id)) return lastRoute;
  if (root === "guest" && subscriptions.some((sub) => sub.readToken === id)) return lastRoute;
  if (lists[0]) return `/lists/${lists[0].id}`;
  if (subscriptions[0]) return `/guest/${subscriptions[0].readToken}`;
  return null;
}

/** Entry of the sidebar shown by the route: `list:<id>`, `shared:<readToken>`, `reservations`, `account`. */
export type SidebarEntry = `list:${string}` | `shared:${string}` | "reservations" | "account";

export function sidebarSelection(
  segments: readonly string[],
  params: { listId?: string; readToken?: string },
  subscriptions: readonly { readToken: string }[],
): SidebarEntry | null {
  if (segments[0] === "(app)" && segments[1] === "lists" && segments[2] === "[listId]" && params.listId) return `list:${params.listId}`;
  if (segments[0] === "guest" && params.readToken && subscriptions.some((sub) => sub.readToken === params.readToken)) {
    return `shared:${params.readToken}`;
  }
  if (segments[0] === "(app)" && (segments[1] === "reservations" || segments[1] === "account")) return segments[1];
  return null;
}

/** Route of a list or followed list entry, kept as the home screen's next target (FR-024); else `null`. */
export function entryRoute(entry: SidebarEntry | null): string | null {
  if (entry?.startsWith("list:")) return `/lists/${entry.slice(5)}`;
  if (entry?.startsWith("shared:")) return `/guest/${entry.slice(7)}`;
  return null;
}
