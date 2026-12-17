import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import type { ComponentType } from "react";

import { signIn, signOut } from "@/auth/session";
import { clearGuestAccess } from "@/features/guest/storage";
import { i18n } from "@/i18n";
import { putSnapshot } from "@/offline/snapshot";

import { fakeFetch, json, me } from "../helpers/fetch";
import { freshDb } from "../helpers/memory-db";
import { setOnline } from "../helpers/network";
import { publicItem as item, publicList } from "../helpers/public-list";
import { LANDSCAPE, PORTRAIT, setWindow } from "../helpers/window";

/** The route shown by the guest layout's `Stack`, moved by `router.replace` / `router.push` (029). */
const mockRoute: { segments: string[]; params: Record<string, string | undefined>; screen: () => ComponentType } = {
  segments: ["guest", "[readToken]"],
  params: { readToken: "rt" },
  screen: () => require("../../app/guest/[readToken]/index").default,
};

/** Address of the guest view → segments, params and screen, like Expo Router. */
function go(href: string) {
  const url = new URL(href, "https://app.example.test");
  const query = Object.fromEntries(url.searchParams);
  const [, , readToken, ...rest] = url.pathname.split("/");
  if (rest[0] === "reserve") {
    mockRoute.segments = ["guest", "[readToken]", "reserve"];
    mockRoute.params = { readToken, ...query };
    mockRoute.screen = () => require("../../app/guest/[readToken]/reserve").default;
  } else if (rest[0] === "gift") {
    mockRoute.segments = ["guest", "[readToken]", "gift", "[token]"];
    mockRoute.params = { readToken, token: rest[1], ...query };
    mockRoute.screen = () => require("../../app/guest/[readToken]/gift/[token]").default;
  } else if (rest[0] === "names") {
    mockRoute.segments = ["guest", "[readToken]", "names"];
    mockRoute.params = { readToken, ...query };
    mockRoute.screen = () => require("../../app/guest/[readToken]/names").default;
  } else {
    mockRoute.segments = ["guest", "[readToken]"];
    mockRoute.params = { readToken, ...query };
    mockRoute.screen = () => require("../../app/guest/[readToken]/index").default;
  }
}

jest.mock("expo-router", () => {
  const React = require("react");
  return {
    router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => false },
    useLocalSearchParams: () => mockRoute.params,
    useGlobalSearchParams: () => mockRoute.params,
    useSegments: () => mockRoute.segments,
    useFocusEffect: jest.fn(),
    Stack: function MockStack() {
      return React.createElement(mockRoute.screen());
    },
  };
});
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);

jest.mock("@/layout/useLayout", () => require("../helpers/window").layoutMock);

function GuestLayout() {
  const Layout = require("../../app/guest/[readToken]/_layout").default;
  return <Layout />;
}

/** Follows the navigation asked by the screens, then draws the layout again. */
async function navigate() {
  // The last navigation asked, push or replace, in the order of the calls.
  const calls = [jest.mocked(router.replace).mock, jest.mocked(router.push).mock].flatMap((mock) =>
    mock.calls.map((args, index) => ({ href: String(args[0]), order: mock.invocationCallOrder[index] })),
  );
  const last = calls.sort((a, b) => a.order - b.order).at(-1);
  if (last) go(last.href);
  await screen.rerender(<GuestLayout />);
}

/** The group gift of the first idea, open, seen by someone who has not joined it. */
const openGift = {
  token: "gift-tok",
  status: "open",
  listTitle: "Liste d'Alex",
  item: { name: "Vélo", typeLabel: "Sport", url: null, imageUrl: null, priceCents: 2000, priceLabel: "€20.00", description: null, secondHandOk: false },
  participantCount: 1,
  totalCents: 500,
  remainingCents: 1500,
  goalReached: false,
  participantNames: ["Sam"],
  me: null,
  participations: null,
  thread: null,
  claimKey: "ck-rt",
};

const giftSummary = { token: "gift-tok", status: "open", participantCount: 1, totalCents: 500, remainingCents: 1490, goalReached: false, mine: false };

beforeEach(async () => {
  await freshDb();
  await signOut();
  await clearGuestAccess();
  await i18n.changeLanguage("en");
  await setOnline(true);
  setWindow(LANDSCAPE);
  go("/guest/rt");
  jest.mocked(router.replace).mockClear();
  jest.mocked(router.push).mockClear();
});

test("in landscape the list is in the pane and the right waits for an idea", async () => {
  const { calls } = fakeFetch({ "GET /public/lists/rt": () => json(200, publicList()) });
  await render(<GuestLayout />);
  expect(await screen.findByTestId("guest.detail-empty")).toHaveTextContent(/Pick an idea/);
  expect(screen.getByTestId("split.pane")).toBeOnTheScreen();
  expect(screen.getByTestId("guest.offer-0")).toBeOnTheScreen();
  // One load for the pane and the screen on the right.
  expect(calls).toEqual(["GET /public/lists/rt"]);
});

test("« I'm giving this » opens the form on the right; once sent, the pane shows « Reserved by you »", async () => {
  let reserved = false;
  const { calls } = fakeFetch({
    "GET /public/lists/rt": () =>
      json(200, publicList([item("i1", "t1", reserved ? { mine: true, reservationId: "r1" } : {}), item("i2", "t2")])),
    "POST /public/lists/rt/reservations": () => {
      reserved = true;
      return json(201, { reservationId: "r1", claim: "claim-r1", claimKey: "ck-rt", groupGiftToken: null });
    },
  });
  await render(<GuestLayout />);
  await fireEvent.press(await screen.findByTestId("guest.offer-0"));
  // Pushed from the empty right side: going back, or rotating to portrait, returns to the list (review).
  expect(router.push).toHaveBeenCalledWith("/guest/rt/reserve?itemId=i1");
  expect(router.replace).not.toHaveBeenCalled();
  await navigate();
  expect(await screen.findByTestId("guest-reserve.screen")).toBeOnTheScreen();
  expect(screen.getByTestId("split.pane")).toBeOnTheScreen();
  expect(screen.getByTestId("guest.item-0-active")).toBeOnTheScreen();
  await fireEvent.changeText(screen.getByTestId("guest-reserve.from-name"), "Sam");
  await fireEvent.press(screen.getByTestId("guest-reserve.submit"));
  await waitFor(() => expect(router.replace).toHaveBeenLastCalledWith("/guest/rt"));
  await navigate();
  expect(await screen.findByTestId("guest.cancel-0")).toBeOnTheScreen();
  expect(screen.getByTestId("guest.detail-empty")).toBeOnTheScreen();
  expect(calls.filter((call) => call === "GET /public/lists/rt").length).toBeGreaterThanOrEqual(2);
});

test("with something typed in the form, another idea of the pane asks first", async () => {
  fakeFetch({ "GET /public/lists/rt": () => json(200, publicList()) });
  go("/guest/rt/reserve?itemId=i1");
  await render(<GuestLayout />);
  await fireEvent.changeText(await screen.findByTestId("guest-reserve.from-name"), "Sam");
  await fireEvent.press(screen.getByTestId("guest.offer-1"));
  expect(router.replace).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByTestId("split.discard-confirm-keep"));
  expect(screen.getByTestId("guest-reserve.from-name").props.value).toBe("Sam");
  await fireEvent.press(screen.getByTestId("guest.offer-1"));
  await fireEvent.press(screen.getByTestId("split.discard-confirm"));
  expect(router.replace).toHaveBeenCalledWith("/guest/rt/reserve?itemId=i2");
});

test("a group gift opens on the right, through the guest view, and its calls never carry the list's token", async () => {
  const { calls } = fakeFetch({
    "GET /public/lists/rt": () => json(200, publicList([item("i1", "t1", { groupGift: giftSummary }), item("i2", "t2")])),
    "GET /public/group-gifts/gift-tok": () => json(200, openGift),
  });
  await render(<GuestLayout />);
  await fireEvent.press(await screen.findByTestId("guest.group-gift-open-0"));
  expect(router.push).toHaveBeenCalledWith("/guest/rt/gift/gift-tok");
  await navigate();
  expect(await screen.findByTestId("gift.summary")).toBeOnTheScreen();
  expect(screen.getByTestId("split.pane")).toBeOnTheScreen();
  expect(screen.getByTestId("guest.item-0-active")).toBeOnTheScreen();
  expect(calls.filter((call) => call.includes("group-gifts")).every((call) => !call.includes("rt"))).toBe(true);
});

test("in portrait the screens are full width and the cards push, as on a phone", async () => {
  setWindow(PORTRAIT);
  fakeFetch({ "GET /public/lists/rt": () => json(200, publicList()) });
  await render(<GuestLayout />);
  await fireEvent.press(await screen.findByTestId("guest.offer-0"));
  expect(router.push).toHaveBeenCalledWith("/guest/rt/reserve?itemId=i1");
  expect(screen.queryByTestId("split.pane")).toBeNull();
  expect(screen.queryByTestId("guest.detail-empty")).toBeNull();
});

test("turning to portrait on the form keeps what was typed, without the pane", async () => {
  fakeFetch({ "GET /public/lists/rt": () => json(200, publicList()) });
  go("/guest/rt/reserve?itemId=i1");
  await render(<GuestLayout />);
  await fireEvent.changeText(await screen.findByTestId("guest-reserve.from-name"), "Sam");
  const input = screen.getByTestId("guest-reserve.from-name");
  setWindow(PORTRAIT);
  await screen.rerender(<GuestLayout />);
  expect(screen.queryByTestId("split.pane")).toBeNull();
  expect(screen.getByTestId("guest-reserve.from-name")).toBe(input);
  expect(screen.getByTestId("guest-reserve.from-name").props.value).toBe("Sam");
});

test("« Names » has no pane", async () => {
  fakeFetch({ "GET /public/lists/rt": () => json(200, publicList()) });
  go("/guest/rt/names");
  await render(<GuestLayout />);
  await waitFor(() => expect(screen.queryByTestId("split.pane")).toBeNull());
});

test("the filters are shared: a category chosen in the pane stays when turning to portrait", async () => {
  fakeFetch({ "GET /public/lists/rt": () => json(200, publicList()) });
  await render(<GuestLayout />);
  await fireEvent.press(await screen.findByText("Livres"));
  expect(screen.queryByText("Idée i1")).toBeNull();
  setWindow(PORTRAIT);
  await screen.rerender(<GuestLayout />);
  expect(await screen.findByText("Idée i2")).toBeOnTheScreen();
  expect(screen.queryByText("Idée i1")).toBeNull();
});

test("a member opening their own list's link lands on their member view, without reading the public list", async () => {
  await signIn({ token: "t", expiresAt: "2099-01-01T00:00:00.000Z", user: me });
  await putSnapshot("lists", [{ id: "w", readUrl: "https://api.example.test/l/rt" }]);
  const { calls } = fakeFetch({ "GET /public/lists/rt": () => json(200, publicList()) });
  await render(<GuestLayout />);
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/lists/w"));
  expect(calls).toEqual([]);
});

test("from « View as a guest » (preview), a member sees the guest view", async () => {
  await signIn({ token: "t", expiresAt: "2099-01-01T00:00:00.000Z", user: me });
  await putSnapshot("lists", [{ id: "w", readUrl: "https://api.example.test/l/rt" }]);
  fakeFetch({ "GET /public/lists/rt": () => json(200, publicList()) });
  go("/guest/rt?preview=1");
  await render(<GuestLayout />);
  expect(await screen.findByTestId("guest.title")).toBeOnTheScreen();
  expect(router.replace).not.toHaveBeenCalledWith("/lists/w");
});

test("with an amount typed in the group gift, another idea of the pane asks first (FR-016)", async () => {
  fakeFetch({
    "GET /public/lists/rt": () => json(200, publicList([item("i1", "t1", { groupGift: giftSummary }), item("i2", "t2")])),
    "GET /public/group-gifts/gift-tok": () => json(200, openGift),
  });
  go("/guest/rt/gift/gift-tok");
  await render(<GuestLayout />);
  await fireEvent.changeText(await screen.findByTestId("gift.amount"), "10");
  await fireEvent.press(screen.getByTestId("guest.offer-1"));
  expect(router.replace).not.toHaveBeenCalled();
  expect(screen.getByTestId("split.discard-confirm")).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId("split.discard-confirm-keep"));
  expect(screen.getByTestId("gift.amount").props.value).toBe("10");
});

test("a group gift opened by its link has no pane and never reads the list's token (T042)", async () => {
  const { calls } = fakeFetch({ "GET /public/group-gifts/gift-tok": () => json(200, openGift) });
  mockRoute.segments = ["gift", "[token]"];
  mockRoute.params = { token: "gift-tok" };
  const GiftLink = require("../../app/gift/[token]").default;
  await render(<GiftLink />);
  expect(await screen.findByTestId("gift.summary")).toBeOnTheScreen();
  expect(screen.queryByTestId("split.pane")).toBeNull();
  expect(calls.some((call) => call.includes("/public/lists/"))).toBe(false);
});

test("another list opened over this one starts from scratch: nothing of the first list stays (principle II)", async () => {
  fakeFetch({
    "GET /public/lists/rt": () => json(200, publicList()),
    "GET /public/lists/rt2": () => new Promise<Response>(() => undefined),
  });
  await render(<GuestLayout />);
  await fireEvent.press(await screen.findByText("Livres"));
  expect(screen.getByTestId("guest.offer-0")).toBeOnTheScreen();
  go("/guest/rt2");
  await screen.rerender(<GuestLayout />);
  // List B still loading: list A is gone, not shown with B's links.
  expect(screen.queryByTestId("guest.offer-0")).toBeNull();
  expect(screen.queryByTestId("split.pane")).toBeNull();
});
