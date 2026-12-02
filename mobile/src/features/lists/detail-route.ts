/** Segments of the route below a dynamic segment (`[listId]`, `[readToken]`), without the `index` segment. */
export function routeAfter(segments: readonly string[], param: string): string[] {
  const at = segments.indexOf(param);
  if (at === -1) return [];
  return segments.slice(at + 1).filter((segment) => segment !== "index");
}

/**
 * Screen of the list open on the right, from the route below `[listId]`: the Ideas tab and an idea's
 * screens get the ideas pane side by side (029); the other tabs keep the whole width.
 */
export function detailRoute(
  segments: readonly string[],
  itemId: string | undefined,
): { showPane: boolean; onIndex: boolean; activeId: string | null } {
  const rest = routeAfter(segments, "[listId]");
  if (rest.length === 0) return { showPane: true, onIndex: true, activeId: null };
  if (rest[0] !== "items") return { showPane: false, onIndex: false, activeId: null };
  if (rest[1] === "new") return { showPane: true, onIndex: false, activeId: "new" };
  return { showPane: true, onIndex: false, activeId: itemId ?? null };
}

/** Screen of the guest view below `[readToken]`: `index`, `reserve`, `gift`, `names`. */
export function guestRoute(segments: readonly string[]): string {
  return routeAfter(segments, "[readToken]")[0] ?? "index";
}
