import { layoutFor, mainAreaLayout } from "@/layout/layout";
import { detailOpen, entryRoute, homeTarget, mainWidth, sidebarMode, sidebarRoot, sidebarSelection, SIDEBAR_WIDTH } from "@/layout/sidebar";

const PHONE = { width: 390, height: 844 };
const PORTRAIT = { width: 834, height: 1194 };
const LANDSCAPE = { width: 1194, height: 834 };
const LIST = ["(app)", "lists", "[listId]"];

function mode(window: { width: number; height: number }, segments: string[], signedIn = true) {
  return sidebarMode(layoutFor(window), { signedIn, segments });
}

describe("sidebarMode (029, research R14)", () => {
  test("a phone never has the sidebar", () => {
    expect(mode(PHONE, LIST)).toBe("none");
  });

  test("signed out, or on screens outside the app, there is no sidebar", () => {
    expect(mode(LANDSCAPE, ["guest", "[readToken]"], false)).toBe("none");
    for (const segments of [["(auth)", "login"], ["links", "verify-email"], ["legal", "privacy"], ["change-password"]]) {
      expect(mode(LANDSCAPE, segments)).toBe("none");
    }
  });

  test("portrait folds it, landscape docks it", () => {
    expect(mode(PORTRAIT, LIST)).toBe("collapsed");
    expect(mode(LANDSCAPE, LIST)).toBe("docked");
    expect(mode(LANDSCAPE, ["(app)"])).toBe("docked");
    expect(mode(LANDSCAPE, ["guest", "[readToken]"])).toBe("docked");
    expect(mode(LANDSCAPE, ["gift", "[token]"])).toBe("docked");
  });

  test("an open idea, reservation or gift folds it in landscape (FR-018b)", () => {
    for (const segments of [
      [...LIST, "items", "[itemId]"],
      [...LIST, "items", "new"],
      [...LIST, "items", "transfer"],
      ["guest", "[readToken]", "reserve"],
      ["guest", "[readToken]", "gift", "[token]"],
    ]) {
      expect(detailOpen(segments)).toBe(true);
      expect(mode(LANDSCAPE, segments)).toBe("collapsed");
    }
    expect(detailOpen([...LIST, "settings"])).toBe(false);
    expect(detailOpen(["guest", "[readToken]", "names"])).toBe(false);
  });
});

describe("mainWidth", () => {
  test("docked, the screens get the window minus the sidebar, and lay out on it", () => {
    expect(SIDEBAR_WIDTH).toBe(320);
    const width = mainWidth(LANDSCAPE, "docked");
    expect(width).toBe(874);
    const main = layoutFor({ ...LANDSCAPE, width });
    expect(main).toMatchObject({ kind: "tablet", split: false, columns: 2 });
    const large = mainWidth({ width: 1376, height: 1032 }, "docked");
    expect(large).toBe(1056);
    expect(layoutFor({ width: large, height: 1032 }).columns).toBe(3);
  });

  test.each([
    ["iPad 13\"", { width: 1376, height: 1032 }, 3],
    ["Pixel Tablet", { width: 1280, height: 800 }, 2],
  ])("docked on a large tablet (%s), the list keeps the whole area: no empty pane (SC-008)", (_name, window, columns) => {
    const main = mainWidth(window, "docked");
    expect(layoutFor({ ...window, width: main }).split).toBe(true);
    expect(mainAreaLayout(window, main)).toMatchObject({ split: false, columns });
    expect(mainAreaLayout(window).split).toBe(true);
  });

  test("folded or absent, the whole window", () => {
    expect(mainWidth(LANDSCAPE, "collapsed")).toBe(1194);
    expect(mainWidth(PORTRAIT, "none")).toBe(834);
  });
});

describe("homeTarget (FR-024)", () => {
  const lists = [{ id: "a" }, { id: "b" }];
  const subscriptions = [{ readToken: "rt" }];

  test("the last list opened while it still exists", () => {
    expect(homeTarget({ lastRoute: "/lists/b", lists, subscriptions })).toBe("/lists/b");
    expect(homeTarget({ lastRoute: "/guest/rt", lists, subscriptions })).toBe("/guest/rt");
  });

  test("a deleted or unfollowed last list is ignored: first list, then first followed list, then nothing", () => {
    expect(homeTarget({ lastRoute: "/lists/gone", lists, subscriptions })).toBe("/lists/a");
    expect(homeTarget({ lastRoute: "/guest/gone", lists: [], subscriptions })).toBe("/guest/rt");
    expect(homeTarget({ lastRoute: null, lists: [], subscriptions: [] })).toBeNull();
  });
});

describe("sidebarSelection", () => {
  const subscriptions = [{ readToken: "rt" }];

  test("the entry comes from the route", () => {
    expect(sidebarSelection([...LIST, "settings"], { listId: "w" }, subscriptions)).toBe("list:w");
    expect(sidebarSelection(["guest", "[readToken]", "reserve"], { readToken: "rt" }, subscriptions)).toBe("shared:rt");
    expect(sidebarSelection(["(app)", "reservations"], {}, subscriptions)).toBe("reservations");
    expect(sidebarSelection(["(app)", "account"], {}, subscriptions)).toBe("account");
  });

  test("a guest view of a list not followed highlights nothing", () => {
    expect(sidebarSelection(["guest", "[readToken]"], { readToken: "other" }, subscriptions)).toBeNull();
    expect(sidebarSelection(["(app)"], {}, subscriptions)).toBeNull();
  });

  test("entryRoute gives back the address of a list entry only", () => {
    expect(entryRoute("list:w")).toBe("/lists/w");
    expect(entryRoute("shared:rt")).toBe("/guest/rt");
    expect(entryRoute("account")).toBeNull();
    expect(entryRoute(null)).toBeNull();
  });
});

describe("sidebarRoot", () => {
  test("a list and its tabs, a followed list, « Mes réservations » and the account are reached from the sidebar", () => {
    for (const segments of [LIST, [...LIST, "archives"], [...LIST, "share"], ["guest", "[readToken]"], ["(app)", "account"], ["(app)", "reservations"]]) {
      expect(sidebarRoot(segments)).toBe(true);
    }
  });

  test("an idea, a reservation form, a gift or a page opened from a screen is not", () => {
    for (const segments of [[...LIST, "items", "[itemId]"], ["guest", "[readToken]", "reserve"], ["gift", "[token]"], ["(app)", "lists", "new"], ["(app)", "shared", "follow"]]) {
      expect(sidebarRoot(segments)).toBe(false);
    }
  });
});
