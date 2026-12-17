import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { router, useFocusEffect } from "expo-router";

import GuestList from "../../app/guest/[readToken]/index";
import { signIn, signOut } from "@/auth/session";
import { resetStore } from "@/data/store";
import { claimsFor, clearGuestAccess, saveClaim, saveUnlock, unlockTokenFor } from "@/features/guest/storage";
import { i18n } from "@/i18n";
import { getSnapshot, putSnapshot } from "@/offline/snapshot";

import { fakeFetch, json, me } from "../helpers/fetch";
import { publicItem as item, publicList } from "../helpers/public-list";
import { freshDb } from "../helpers/memory-db";
import { cellWidths, setWindow } from "../helpers/window";

const params: { readToken: string; typeId?: string; preview?: string; item?: string } = { readToken: "rt" };
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => params,
  useGlobalSearchParams: () => params,
  useFocusEffect: jest.fn(),
}));
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);

jest.mock("@/layout/useLayout", () => require("../helpers/window").layoutMock);


beforeEach(async () => {
  await freshDb();
  resetStore();
  await signOut();
  await clearGuestAccess();
  await i18n.changeLanguage("fr");
  params.readToken = "rt";
  delete params.typeId;
  delete params.preview;
  jest.mocked(router.replace).mockClear();
  jest.mocked(router.push).mockClear();
});

test("without an account: the list, its categories, and « Réserver ce cadeau » leads to the form", async () => {
  const { calls } = fakeFetch({ "GET /public/lists/rt": () => json(200, publicList()) });
  await render(<GuestList />);
  expect(await screen.findByTestId("guest.title")).toHaveTextContent("Liste d'Alex");
  expect(screen.getByText("Idée i1")).toBeOnTheScreen();
  // Not followed (024): no person's name.
  expect(screen.queryByTestId("guest.person")).toBeNull();
  expect(screen.queryByText(/Modifier|Archiver/)).toBeNull();
  await fireEvent.press(screen.getByTestId("guest.offer-0"));
  expect(router.push).toHaveBeenCalledWith("/guest/rt/reserve?itemId=i1");
  expect(calls).toEqual(["GET /public/lists/rt"]);
});

test("filters by category, also from the /l/<t>/types?typeId= link", async () => {
  params.typeId = "t2";
  fakeFetch({ "GET /public/lists/rt": () => json(200, publicList()) });
  await render(<GuestList />);
  await screen.findByTestId("guest.title");
  expect(screen.queryByText("Idée i1")).toBeNull();
  expect(screen.getByText("Idée i2")).toBeOnTheScreen();
  await fireEvent.press(screen.getByText("Toutes les idées"));
  expect(screen.getByText("Idée i1")).toBeOnTheScreen();
});

test("list member: their member view, without reading the public list, except from « Voir comme un invité »", async () => {
  await signIn({ token: "t", expiresAt: "2099-01-01T00:00:00.000Z", user: me });
  await putSnapshot("lists", [{ id: "w", readUrl: "https://api.example.test/l/rt" }]);
  const { calls } = fakeFetch({ "GET /public/lists/rt": () => json(200, publicList()) });
  await render(<GuestList />);
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/lists/w"));
  expect(calls).toEqual([]);

  jest.mocked(router.replace).mockClear();
  params.preview = "1";
  await render(<GuestList />);
  await screen.findByTestId("guest.title");
  expect(router.replace).not.toHaveBeenCalled();
});

test("protected list: a wrong password is refused, the right one unlocks and stays stored", async () => {
  let unlocked = false;
  fakeFetch({
    "GET /public/lists/rt": (request) =>
      unlocked && request.headers.get("X-Read-Unlock") === "unlock-1"
        ? json(200, publicList())
        : json(423, { error: { code: "readPasswordRequired", message: "x" }, title: "Liste d'Alex" }),
    "POST /public/lists/rt/unlock": async (request) => {
      const { password } = await request.json();
      if (password !== "bon-mot-de-passe") return json(400, { error: { code: "badPassword", message: "x" } });
      unlocked = true;
      return json(200, { unlockToken: "unlock-1", expiresAt: "2099-01-01T00:00:00.000Z" });
    },
  });
  await render(<GuestList />);
  await fireEvent.changeText(await screen.findByTestId("guest.password"), "faux");
  await fireEvent.press(screen.getByTestId("guest.unlock"));
  expect(await screen.findByText("Le mot de passe est incorrect.")).toBeOnTheScreen();
  await fireEvent.changeText(screen.getByTestId("guest.password"), "bon-mot-de-passe");
  await fireEvent.press(screen.getByTestId("guest.unlock"));
  expect(await screen.findByTestId("guest.title")).toBeOnTheScreen();
  expect(await unlockTokenFor("rt")).toBe("unlock-1");
});

test("lien inconnu : « liste introuvable » ; serveur injoignable : « Réessayer »", async () => {
  fakeFetch({ "GET /public/lists/rt": () => json(404, { error: { code: "listMissing", message: "x" } }) });
  await render(<GuestList />);
  expect(await screen.findByTestId("guest.missing")).toBeOnTheScreen();

  let attempts = 0;
  fakeFetch({
    "GET /public/lists/rt": () => {
      attempts += 1;
      if (attempts === 1) throw new TypeError("Network request failed");
      return json(200, publicList());
    },
  });
  await render(<GuestList />);
  await fireEvent.press(await screen.findByTestId("guest.retry"));
  expect(await screen.findByTestId("guest.title")).toBeOnTheScreen();
});

test("own reservation: cancelled with its claim, then the idea can be reserved again", async () => {
  await saveClaim("rt", "r1", "claim-1");
  let reserved = true;
  let claimsHeader: string | null = null;
  fakeFetch({
    "GET /public/lists/rt": () =>
      json(200, publicList([item("i1", "t1", reserved ? { mine: true, reservationId: "r1" } : {})])),
    "DELETE /public/lists/rt/reservations/r1": (request) => {
      claimsHeader = request.headers.get("X-Reservation-Claims");
      reserved = false;
      return new Response(null, { status: 204 });
    },
  });
  await render(<GuestList />);
  expect(await screen.findByText("Réservé par vous")).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId("guest.cancel-0"));
  await fireEvent.press(screen.getByTestId("guest.cancel-confirm-0"));
  expect(await screen.findByTestId("guest.offer-0")).toBeOnTheScreen();
  expect(claimsHeader).toBe("claim-1");
  expect(await claimsFor("rt")).toEqual([]);
});

test("unlock token refused (password changed): forgotten, and the password is asked again", async () => {
  await saveUnlock("rt", "ancien-jeton", "2099-01-01T00:00:00.000Z");
  let sent: string | null = null;
  fakeFetch({
    "GET /public/lists/rt": (request) => {
      sent = request.headers.get("X-Read-Unlock");
      return json(423, { error: { code: "readPasswordRequired", message: "x" }, title: "Liste d'Alex" });
    },
  });
  await render(<GuestList />);
  expect(await screen.findByTestId("guest.password")).toBeOnTheScreen();
  expect(sent).toBe("ancien-jeton");
  expect(await unlockTokenFor("rt")).toBeNull();
});

test("idea link: only a web link opens (011)", async () => {
  fakeFetch({
    "GET /public/lists/rt": () =>
      json(200, publicList([item("i1", "t1", { url: "https://exemple.test/jeu" }), item("i2", "t1", { url: "tel:0600000000" })])),
  });
  await render(<GuestList />);
  await screen.findByTestId("guest.title");
  expect(screen.getByTestId("guest.link-0")).toBeOnTheScreen();
  expect(screen.queryByTestId("guest.link-1")).toBeNull();
});

// 012: follow a list from its view, read it again offline, leave it even when locked.

const signedIn = () => signIn({ token: "t", expiresAt: "2099-01-01T00:00:00.000Z", user: me });

const summary = {
  id: "w",
  readToken: "rt",
  title: "Liste d'Alex",
  subtitle: null,
  coverImageUrl: null,
  theme: {},
  itemCount: 2,
  readUrl: "https://api.example.test/l/rt",
  subscribedAt: "2026-11-02T10:00:00.000Z",
  locked: false,
  customTitle: null,
  customOwnerName: null,
  ownerName: "Alex",
};

test("a followed list shows the subscriber's name in its header (024), and offers « Renommer »", async () => {
  await signedIn();
  fakeFetch({
    "GET /public/lists/rt": () =>
      json(200, {
        ...publicList(),
        subscribed: true,
        follow: { customTitle: "Noël d'Alex", customOwnerName: null, ownerName: "Alex" },
      }),
    "GET /lists": () => json(200, { lists: [], subscriptions: [{ ...summary, customTitle: "Noël d'Alex" }] }),
  });
  await render(<GuestList />);
  expect(await screen.findByTestId("guest.title")).toHaveTextContent("Noël d'Alex");
  expect(screen.getByTestId("guest.person")).toHaveTextContent("Alex");
  await fireEvent.press(screen.getByTestId("guest.rename"));
  expect(router.push).toHaveBeenCalledWith("/guest/rt/names");
});

test("with an account: follow the list, then unfollow it after confirmation", async () => {
  await signedIn();
  let subscribed = false;
  let body: unknown = null;
  fakeFetch({
    "GET /public/lists/rt": () => json(200, { ...publicList(), subscribed }),
    "POST /subscriptions": async (request) => {
      body = await request.json();
      subscribed = true;
      return json(201, summary);
    },
    "DELETE /subscriptions/rt": () => {
      subscribed = false;
      return new Response(null, { status: 204 });
    },
    "GET /lists": () => json(200, { lists: [], subscriptions: subscribed ? [summary] : [] }),
  });
  await render(<GuestList />);
  await fireEvent.press(await screen.findByTestId("guest.follow"));
  expect(body).toEqual({ urlOrToken: "rt" });
  await fireEvent.press(await screen.findByTestId("guest.unfollow"));
  await fireEvent.press(await screen.findByTestId("guest.unfollow-confirm"));
  expect(await screen.findByTestId("guest.follow")).toBeOnTheScreen();
  expect(subscribed).toBe(false);
});

test("following a list unlocked on this phone sends its unlock proof", async () => {
  await signedIn();
  await saveUnlock("rt", "unlock-1", "2099-01-01T00:00:00.000Z");
  let proof: string | null = null;
  fakeFetch({
    "GET /public/lists/rt": () => json(200, publicList()),
    "POST /subscriptions": (request) => {
      proof = request.headers.get("X-Read-Unlock");
      return json(201, summary);
    },
    "GET /lists": () => json(200, { lists: [], subscriptions: [summary] }),
  });
  await render(<GuestList />);
  await fireEvent.press(await screen.findByTestId("guest.follow"));
  await waitFor(() => expect(proof).toBe("unlock-1"));
});

test("no « Suivre » button without an account, nor for a member viewing as a guest", async () => {
  fakeFetch({ "GET /public/lists/rt": () => json(200, publicList()) });
  await render(<GuestList />);
  await screen.findByTestId("guest.title");
  expect(screen.queryByTestId("guest.follow")).toBeNull();

  await signedIn();
  params.preview = "1";
  fakeFetch({ "GET /public/lists/rt": () => json(200, { ...publicList(), isMember: true }) });
  await render(<GuestList />);
  await screen.findByTestId("guest.title");
  expect(screen.queryByTestId("guest.follow")).toBeNull();
  expect(screen.queryByTestId("guest.unfollow")).toBeNull();
});

test("a followed list can be read again offline; a list only opened from its link cannot", async () => {
  await signedIn();
  fakeFetch({ "GET /public/lists/rt": () => json(200, { ...publicList(), subscribed: true }) });
  await render(<GuestList />);
  await screen.findByTestId("guest.title");
  await waitFor(async () => expect(await getSnapshot("publicList:rt")).not.toBeNull());

  globalThis.fetch = jest.fn(async () => {
    throw new TypeError("Network request failed");
  });
  await render(<GuestList />);
  expect(await screen.findByText("Idée i1")).toBeOnTheScreen();

  // No longer following it (here, reading it again unfollowed) clears the copy: offline, nothing left to show.
  fakeFetch({ "GET /public/lists/rt": () => json(200, publicList()) });
  await render(<GuestList />);
  await screen.findByTestId("guest.title");
  await waitFor(async () => expect(await getSnapshot("publicList:rt")).toBeNull());
  globalThis.fetch = jest.fn(async () => {
    throw new TypeError("Network request failed");
  });
  await render(<GuestList />);
  expect(await screen.findByTestId("guest.retry")).toBeOnTheScreen();
});

test("« Pour qui ? » and budget filters, ideas sorted by priority then in the owner's order", async () => {
  const list = {
    ...publicList([
      item("i1", "t1", { priority: "2", personId: "p" }),
      item("i2", "t1", { priority: "5", personId: "q", priceCents: 4500, priceLabel: "45,00 €" }),
      item("i3", "t1", { priority: "2", personId: "q" }),
    ]),
    people: [
      { id: "p", label: "Alex" },
      { id: "q", label: "Sacha" },
    ],
  };
  fakeFetch({ "GET /public/lists/rt": () => json(200, list) });
  await render(<GuestList />);
  await screen.findByTestId("guest.title");
  expect(screen.getByTestId("guest.item-0")).toHaveTextContent(/Idée i2/);
  expect(screen.getByTestId("guest.item-1")).toHaveTextContent(/Idée i1/);
  expect(screen.getByTestId("guest.item-2")).toHaveTextContent(/Idée i3/);

  await fireEvent.press(screen.getByRole("tab", { name: "Sacha" }));
  expect(screen.queryByText("Idée i1")).toBeNull();
  expect(screen.getByText("Idée i3")).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole("tab", { name: i18n.t("public:budgets.under-20") }));
  expect(screen.queryByText("Idée i2")).toBeNull();
  expect(screen.getByText("Idée i3")).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole("tab", { name: i18n.t("public:budgets.over-100") }));
  expect(screen.getByTestId("guest.empty")).toHaveTextContent(/Aucune idée ne correspond à ces filtres/);
});

test("followed list whose password changed: it can be unfollowed without unlocking it", async () => {
  await signedIn();
  await putSnapshot("subscriptions", [{ ...summary, locked: true }]);
  let deleted = false;
  fakeFetch({
    "GET /public/lists/rt": () =>
      json(423, { error: { code: "readPasswordRequired", message: "x" }, title: "Liste d'Alex" }),
    "DELETE /subscriptions/rt": () => {
      deleted = true;
      return new Response(null, { status: 204 });
    },
    "GET /lists": () => json(200, { lists: [], subscriptions: [] }),
  });
  await render(<GuestList />);
  expect(await screen.findByTestId("guest.password")).toBeOnTheScreen();
  await fireEvent.press(await screen.findByTestId("guest.unfollow"));
  await fireEvent.press(await screen.findByTestId("guest.unfollow-confirm"));
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/"));
  expect(deleted).toBe(true);
});

test("back on the list (after a reservation): it is reloaded", async () => {
  const { calls } = fakeFetch({ "GET /public/lists/rt": () => json(200, publicList()) });
  await render(<GuestList />);
  await screen.findByTestId("guest.title");
  expect(calls).toEqual(["GET /public/lists/rt"]);
  const onFocus = jest.mocked(useFocusEffect).mock.lastCall![0];
  onFocus(); // first focus, on opening: already read
  onFocus(); // back on the screen
  await waitFor(() => expect(calls).toEqual(["GET /public/lists/rt", "GET /public/lists/rt"]));
});

test("group gift (028): asked for, its summary shown, « Participer » opens its screen", async () => {
  let query = "";
  const gift = { token: "gift-tok", status: "open", participantCount: 2, totalCents: 1500, remainingCents: 490, goalReached: false, mine: false };
  fakeFetch({
    "GET /public/lists/rt": (request) => {
      query = new URL(request.url).search;
      return json(200, publicList([item("i1", "t1", { groupGift: gift }), item("i2", "t2", { groupGift: null })]));
    },
  });
  await render(<GuestList />);
  expect(await screen.findByTestId("guest.group-gift-0")).toHaveTextContent("2 participants · il reste 4,90 €");
  expect(query).toBe("?groupGifts=true");
  expect(screen.queryByTestId("guest.offer-0")).toBeNull();
  await fireEvent.press(screen.getByTestId("guest.group-gift-open-0"));
  expect(router.push).toHaveBeenCalledWith("/guest/rt/gift/gift-tok");
});

test("group gift joined through its link: the list sends that claim once it knows the list's claim key", async () => {
  await saveClaim({ giftToken: "gift-tok", claimKey: "ck-rt" }, "p1", "claim-gift");
  const sent: (string | null)[] = [];
  const mine = { token: "gift-tok", status: "open", participantCount: 1, totalCents: 0, remainingCents: 1990, goalReached: false, mine: true };
  fakeFetch({
    "GET /public/lists/rt": (request) => {
      const claims = request.headers.get("X-Reservation-Claims");
      sent.push(claims);
      return json(200, publicList([item("i1", "t1", claims ? { mine: true, reservationId: "p1", groupGift: mine } : { groupGift: { ...mine, mine: false } })]));
    },
  });
  await render(<GuestList />);
  expect(await screen.findByText("Vous participez")).toBeOnTheScreen();
  expect(sent).toEqual([null, "claim-gift"]);
});

describe("on a tablet (029)", () => {
  afterEach(() => setWindow({ width: 390, height: 844 }));

  test("the ideas are a grid in the same order, and the filters still filter", async () => {
    setWindow({ width: 1194, height: 834 });
    fakeFetch({ "GET /public/lists/rt": () => json(200, publicList()) });
    await render(<GuestList />);
    await screen.findByTestId("guest.title");
    const grid = screen.getByTestId("guest.grid");
    const before = screen.getAllByTestId(/^guest\.offer-/).map((button) => button.props.testID);
    expect(cellWidths("guest.grid").every((width) => width === `${100 / 3}%`)).toBe(true);
    expect(grid).toHaveTextContent(/Idée i1/);
    await fireEvent.press(screen.getByText("Toutes les idées"));
    expect(screen.getAllByTestId(/^guest\.offer-/).map((button) => button.props.testID)).toEqual(before);
    // A category filters the grid: the idea of the other category leaves it (review, US2-4).
    await fireEvent.press(screen.getByText("Livres"));
    expect(screen.getByTestId("guest.grid")).not.toHaveTextContent(/Idée i1/);
    expect(screen.getByTestId("guest.grid")).toHaveTextContent(/Idée i2/);
  });

  test("« Réserver ce cadeau » works from a card of the grid", async () => {
    setWindow({ width: 834, height: 1194 });
    fakeFetch({ "GET /public/lists/rt": () => json(200, publicList()) });
    await render(<GuestList />);
    await screen.findByTestId("guest.grid");
    await fireEvent.press(screen.getByTestId("guest.offer-0"));
    expect(router.push).toHaveBeenCalledWith("/guest/rt/reserve?itemId=i1");
  });
});

test("opened from « Mes réservations » (?item=), the idea's card is framed; nothing without it (029, FR-029)", async () => {
  fakeFetch({ "GET /public/lists/rt": () => json(200, publicList()) });
  params.item = "i2";
  try {
    await render(<GuestList />);
    await screen.findByTestId("guest.title");
    expect(screen.getByTestId("guest.item-1-active")).toBeOnTheScreen();
    expect(screen.queryByTestId("guest.item-0-active")).toBeNull();
  } finally {
    delete params.item;
  }
});

test("an idea no longer in the list: nothing is framed", async () => {
  fakeFetch({ "GET /public/lists/rt": () => json(200, publicList()) });
  params.item = "gone";
  try {
    await render(<GuestList />);
    await screen.findByTestId("guest.title");
    expect(screen.queryByTestId(/^guest\.item-\d+-active$/)).toBeNull();
  } finally {
    delete params.item;
  }
});
