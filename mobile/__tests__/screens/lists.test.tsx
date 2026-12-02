import { render, screen, waitFor } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import MyLists from "../../app/(app)/index";
import { signIn, signOut } from "@/auth/session";
import { resetStore } from "@/data/store";
import { i18n } from "@/i18n";
import { getMeta, setMeta } from "@/offline/snapshot";

import { fakeFetch, json, me } from "../helpers/fetch";
import { freshDb } from "../helpers/memory-db";
import { setWindow } from "../helpers/window";

jest.mock("expo-router", () => {
  const { View } = require("react-native");
  return {
    router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
    Redirect: ({ href }: { href: string }) => <View testID="redirect" accessibilityLabel={href} />,
  };
});
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);

jest.mock("@/layout/useLayout", () => require("../helpers/window").layoutMock);


async function signedInAs(user: typeof me) {
  await freshDb();
  resetStore();
  await i18n.changeLanguage("fr");
  fakeFetch({});
  await signIn({ token: "secret-token", expiresAt: "2099-01-01T00:00:00.000Z", user });
  fakeFetch({ "GET /lists": () => json(200, { lists: [] }) });
}

test("address not confirmed: the reminder shows and « Créer une liste » is disabled (010, FR-005)", async () => {
  await signedInAs({ ...me, emailVerified: false });
  await render(<MyLists />);
  expect(await screen.findByTestId("verify.banner")).toBeOnTheScreen();
  expect(screen.getByText(/Confirmez votre adresse e-mail pour créer une liste/)).toBeOnTheScreen();
  expect(screen.getByTestId("lists.new")).toBeDisabled();
  expect(screen.getByTestId("lists.new-locked")).toHaveTextContent(/Confirmez d'abord votre adresse e-mail/);
});

test("address confirmed: no reminder, « Créer une liste » works", async () => {
  await signedInAs(me);
  await render(<MyLists />);
  expect(await screen.findByTestId("lists.new")).toBeEnabled();
  expect(screen.queryByTestId("verify.banner")).toBeNull();
  expect(screen.queryByTestId("lists.new-locked")).toBeNull();
});

describe("on a tablet (029)", () => {
  afterEach(() => setWindow({ width: 390, height: 844 }));

  const lists = ["a", "b"].map((id) => ({ id, title: `Liste ${id}`, subtitle: null, coverImageUrl: null, theme: {}, role: "owner" }));
  const subscriptions = [
    {
      id: "s1",
      readToken: "rt-s1",
      title: "Liste suivie",
      subtitle: null,
      coverImageUrl: null,
      theme: {},
      itemCount: 1,
      readUrl: "https://ohyoushouldnt.example.test/l/rt-s1",
      subscribedAt: "2026-11-02T10:00:00.000Z",
      locked: false,
      customTitle: null,
      customOwnerName: null,
      ownerName: "Camille",
    },
  ];

  /** Where the home screen sent the person, or `null` if it stayed. */
  async function homeOn(body: object, lastRoute?: string): Promise<string | null> {
    setWindow({ width: 1194, height: 834 });
    await signedInAs(me);
    if (lastRoute) await setMeta("lastListRoute", lastRoute);
    fakeFetch({ "GET /lists": () => json(200, body) });
    await render(<MyLists />);
    await waitFor(() => expect(screen.queryByTestId("redirect") ?? screen.queryByTestId("lists.screen")).not.toBeNull());
    return screen.queryByTestId("redirect")?.props.accessibilityLabel ?? null;
  }

  test("the home screen opens the last list read, while it still exists (FR-024)", async () => {
    expect(await homeOn({ lists, subscriptions }, "/lists/b")).toBe("/lists/b");
  });

  test("a last list deleted since: the first list instead", async () => {
    expect(await homeOn({ lists, subscriptions }, "/lists/gone")).toBe("/lists/a");
  });

  test("no list of one's own: the first followed list", async () => {
    expect(await homeOn({ lists: [], subscriptions })).toBe("/guest/rt-s1");
  });

  test("on a phone the home screen stays, with its lists", async () => {
    await signedInAs(me);
    await setMeta("lastListRoute", "/lists/b");
    fakeFetch({ "GET /lists": () => json(200, { lists }) });
    await render(<MyLists />);
    expect(await screen.findByTestId("lists.card-a")).toBeOnTheScreen();
    expect(screen.queryByTestId("redirect")).toBeNull();
  });

  test("signing out forgets the last list", async () => {
    await signedInAs(me);
    await setMeta("lastListRoute", "/lists/b");
    fakeFetch({ "POST /auth/logout": () => new Response(null, { status: 204 }) });
    await signOut();
    expect(await getMeta("lastListRoute")).toBeNull();
  });

  test("with no list, the empty state keeps a reading width instead of spanning the screen", async () => {
    setWindow({ width: 1194, height: 834 });
    await signedInAs(me);
    await render(<MyLists />);
    const empty = await screen.findByTestId("lists.empty");
    // The nearest ancestor with a maximum width is the reading column, not the wide screen (1280).
    let node = empty.parent;
    while (node && StyleSheet.flatten(node.props.style)?.maxWidth === undefined) node = node.parent;
    expect(StyleSheet.flatten(node?.props.style)).toMatchObject({ maxWidth: 768 });
    expect(screen.queryByTestId("home.grid-mine")).toBeNull();
  });
});
