import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import MyLists from "../../app/(app)/index";
import { signIn } from "@/auth/session";
import { resetStore } from "@/data/store";
import { i18n } from "@/i18n";

import { fakeFetch, json, me } from "../helpers/fetch";
import { freshDb } from "../helpers/memory-db";

jest.mock("expo-router", () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true } }));
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);

const mockWindow = { width: 390, height: 844, fontScale: 1 };
jest.mock("@/layout/useLayout", () => ({
  useLayout: () => jest.requireActual("@/layout/layout").layoutFor(mockWindow),
}));

/** Width given to each card of a grid (029). */
function cellWidths(gridId: string): unknown[] {
  return screen.getAllByTestId(`${gridId}-cell`).map((cell) => StyleSheet.flatten(cell.props.style).width);
}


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
  afterEach(() => Object.assign(mockWindow, { width: 390, height: 844 }));

  test("my lists are a grid: two columns in portrait, three in landscape", async () => {
    Object.assign(mockWindow, { width: 834, height: 1194 });
    await signedInAs(me);
    const lists = ["a", "b", "c"].map((id) => ({ id, title: `Liste ${id}`, subtitle: null, coverImageUrl: null, theme: {}, role: "owner" }));
    fakeFetch({ "GET /lists": () => json(200, { lists }) });
    const view = await render(<MyLists />);
    expect(await screen.findByTestId("home.grid-mine")).toBeOnTheScreen();
    expect(cellWidths("home.grid-mine")).toEqual(["50%", "50%", "50%"]);
    Object.assign(mockWindow, { width: 1194, height: 834 });
    await view.rerender(<MyLists />);
    expect(cellWidths("home.grid-mine")).toEqual(Array(3).fill(`${100 / 3}%`));
  });

  test("with no list, the empty state keeps a reading width instead of spanning the screen", async () => {
    Object.assign(mockWindow, { width: 1194, height: 834 });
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
