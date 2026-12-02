import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import MyLists from "../../app/(app)/index";
import { signIn } from "@/auth/session";
import { resetStore } from "@/data/store";
import { i18n } from "@/i18n";

import { fakeFetch, json, me } from "../helpers/fetch";
import { freshDb } from "../helpers/memory-db";
import { cellWidths, setWindow } from "../helpers/window";

jest.mock("expo-router", () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true } }));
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

  test("my lists are a grid: two columns in portrait, three in landscape", async () => {
    setWindow({ width: 834, height: 1194 });
    await signedInAs(me);
    const lists = ["a", "b", "c"].map((id) => ({ id, title: `Liste ${id}`, subtitle: null, coverImageUrl: null, theme: {}, role: "owner" }));
    fakeFetch({ "GET /lists": () => json(200, { lists }) });
    const view = await render(<MyLists />);
    expect(await screen.findByTestId("home.grid-mine")).toBeOnTheScreen();
    expect(cellWidths("home.grid-mine")).toEqual(["50%", "50%", "50%"]);
    setWindow({ width: 1194, height: 834 });
    await view.rerender(<MyLists />);
    expect(cellWidths("home.grid-mine")).toEqual(Array(3).fill(`${100 / 3}%`));
  });

  test("the followed lists are a grid too, under their own title (FR-011, US2-5)", async () => {
    setWindow({ width: 834, height: 1194 });
    await signedInAs(me);
    const subscriptions = ["s1", "s2"].map((id) => ({
      id,
      readToken: `rt-${id}`,
      title: `Liste ${id}`,
      subtitle: null,
      coverImageUrl: null,
      theme: {},
      itemCount: 1,
      readUrl: `https://ohyoushouldnt.example.test/l/rt-${id}`,
      subscribedAt: "2026-11-02T10:00:00.000Z",
      locked: false,
      customTitle: null,
      customOwnerName: null,
      ownerName: "Camille",
    }));
    fakeFetch({ "GET /lists": () => json(200, { lists: [], subscriptions }) });
    await render(<MyLists />);
    expect(await screen.findByTestId("home.grid-followed")).toBeOnTheScreen();
    expect(cellWidths("home.grid-followed")).toEqual(["50%", "50%"]);
  });

  test("with a much larger text, fewer columns instead of cut titles (FR-013)", async () => {
    setWindow({ width: 1194, height: 834, fontScale: 2 });
    try {
      await signedInAs(me);
      const lists = ["a", "b"].map((id) => ({ id, title: `Liste ${id}`, subtitle: null, coverImageUrl: null, theme: {}, role: "owner" }));
      fakeFetch({ "GET /lists": () => json(200, { lists }) });
      await render(<MyLists />);
      expect(await screen.findByTestId("home.grid-mine")).toBeOnTheScreen();
      expect(cellWidths("home.grid-mine")).toEqual(["100%", "100%"]);
    } finally {
      setWindow({ fontScale: 1 });
    }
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
