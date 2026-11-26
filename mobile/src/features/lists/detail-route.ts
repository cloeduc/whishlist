/**
 * Screen of the list open on the right, from the route below `[listId]`: the Ideas tab and an idea's
 * screens get the ideas pane side by side (029); the other tabs keep the whole width.
 */
export function detailRoute(segments: string[], itemId: string | undefined): { showPane: boolean; activeId: string | null } {
  const rest = segments.slice(segments.indexOf("[listId]") + 1).filter((segment) => segment !== "index");
  if (rest.length === 0) return { showPane: true, activeId: null };
  if (rest[0] !== "items") return { showPane: false, activeId: null };
  if (rest[1] === "new") return { showPane: true, activeId: "new" };
  return { showPane: true, activeId: itemId ?? null };
}
