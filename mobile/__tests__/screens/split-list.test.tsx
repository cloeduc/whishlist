import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";

import ListLayout from "../../app/(app)/lists/[listId]/_layout";
import type { Schemas } from "@/api/client";
import { apiTransport, resetStore } from "@/data/store";
import { detailRoute } from "@/features/lists/detail-route";
import { i18n } from "@/i18n";
import { putSnapshot } from "@/offline/snapshot";
import { setTransport, stopSync } from "@/offline/sync";

import { fakeFetch, json } from "../helpers/fetch";
import { freshDb } from "../helpers/memory-db";
import { LANDSCAPE, PORTRAIT, setWindow } from "../helpers/window";

// Side by side on a tablet in landscape (029, US3): the list's layout with a fake router whose Stack
// draws the screen of `mockRoute`.
let mockRoute: { segments: string[]; itemId?: string } = { segments: ["(app)", "lists", "[listId]"] };
jest.mock("@/layout/useLayout", () => require("../helpers/window").layoutMock);
jest.mock("expo-router", () => {
  const Stack = () => {
    const rest = mockRoute.segments.slice(mockRoute.segments.indexOf("[listId]") + 1);
    if (rest[0] === "items" && rest[1] === "new") return require("../../app/(app)/lists/[listId]/items/new").default();
    if (rest[0] === "items") return require("../../app/(app)/lists/[listId]/items/[itemId]").default();
    if (rest[0] === "archives") return require("../../app/(app)/lists/[listId]/archives").default();
    return require("../../app/(app)/lists/[listId]/index").default();
  };
  Stack.Screen = function StackScreen() {
    return null;
  };
  return {
    Stack,
    router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true), dismissTo: jest.fn() },
    useSegments: () => mockRoute.segments,
    useGlobalSearchParams: () => ({ itemId: mockRoute.itemId }),
    useLocalSearchParams: () => ({ listId: "w", itemId: mockRoute.itemId }),
  };
});
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);

function item(id: string): Schemas["MemberItem"] {
  return {
    id,
    name: `Idée ${id}`,
    typeId: "t",
    personId: "p",
    url: null,
    imageUrl: null,
    priceCents: null,
    priceLabel: null,
    priority: null,
    secondHandOk: false,
    description: null,
    archived: false,
    sortOrder: 0,
  };
}

const list: Schemas["MemberList"] = {
  id: "w",
  title: "Nos envies",
  subtitle: null,
  coverImageUrl: null,
  theme: {},
  role: "owner",
  readUrl: "https://ohyoushouldnt.example.test/l/rt",
  inviteUrl: "https://ohyoushouldnt.example.test/i/it",
  hasReadPassword: false,
  surpriseMode: false,
  categories: [{ id: "t", label: "Jeux", sortOrder: 0 }],
  people: [{ id: "p", label: "Alex" }],
  items: [item("a"), item("b")],
  reservations: [],
  members: [],
};

const ROUTES = {
  "GET /lists/w": () => json(200, list),
  "GET /lists": () => json(200, { lists: [] }),
  "GET /capabilities": () => json(200, { apiVersion: "1.1.0", enrich: false, mail: false }),
};

const INDEX = { segments: ["(app)", "lists", "[listId]"] };
const ITEM_A = { segments: ["(app)", "lists", "[listId]", "items", "[itemId]"], itemId: "a" };

beforeEach(async () => {
  setWindow(LANDSCAPE);
  mockRoute = INDEX;
  for (const fn of [router.push, router.replace, router.back]) jest.mocked(fn).mockClear();
  await freshDb();
  resetStore();
  setTransport(apiTransport);
  await i18n.changeLanguage("fr");
  await putSnapshot("list:w", list);
  fakeFetch(ROUTES);
});

afterEach(() => stopSync());

/** Opens the category so its ideas are drawn, if the accordion starts closed. */
async function showIdeas() {
  await screen.findByTestId("split.pane");
  if (!screen.queryByTestId("list.item-a")) await fireEvent.press(screen.getByTestId("list.category-t"));
  await screen.findByTestId("list.item-a");
}

/** « Modifier » of an idea, in the pane. */
function editButton(id: string) {
  const card = screen.getByTestId(`list.item-${id}`);
  const buttons = screen.getAllByTestId("item-card.edit");
  return buttons.find((button) => {
    for (let node = button.parent; node; node = node.parent) if (node === card) return true;
    return false;
  })!;
}

describe("detailRoute", () => {
  test("the Ideas tab and an idea's screens get the pane, the other tabs do not", () => {
    expect(detailRoute(["(app)", "lists", "[listId]"], undefined)).toEqual({ showPane: true, onIndex: true, activeId: null });
    expect(detailRoute(["(app)", "lists", "[listId]", "index"], undefined)).toEqual({ showPane: true, onIndex: true, activeId: null });
    expect(detailRoute(["(app)", "lists", "[listId]", "items", "[itemId]"], "a")).toEqual({ showPane: true, onIndex: false, activeId: "a" });
    expect(detailRoute(["(app)", "lists", "[listId]", "items", "transfer"], "a")).toEqual({ showPane: true, onIndex: false, activeId: "a" });
    expect(detailRoute(["(app)", "lists", "[listId]", "items", "new"], undefined)).toEqual({ showPane: true, onIndex: false, activeId: "new" });
    for (const tab of ["archives", "reservations", "share", "settings"]) {
      expect(detailRoute(["(app)", "lists", "[listId]", tab], undefined).showPane).toBe(false);
    }
  });
});

test("in landscape the ideas are in the pane and the right side waits for one", async () => {
  await render(<ListLayout />);
  await showIdeas();
  expect(screen.getByTestId("list.detail-empty")).toHaveTextContent(/Choisissez une idée/);
  await fireEvent.press(screen.getByTestId("list.detail-empty-add"));
  expect(router.push).toHaveBeenCalledWith("/lists/w/items/new");
});

test("tapping an idea opens it on the right; another one replaces it", async () => {
  await render(<ListLayout />);
  await showIdeas();
  await fireEvent.press(editButton("a"));
  expect(router.push).toHaveBeenCalledWith("/lists/w/items/a");

  mockRoute = ITEM_A;
  await screen.rerender(<ListLayout />);
  expect(await screen.findByTestId("item-form.screen")).toBeOnTheScreen();
  expect(screen.getByTestId("list.item-a-active")).toBeOnTheScreen();
  expect(screen.queryByTestId("list.item-b-active")).toBeNull();
  await fireEvent.press(editButton("b"));
  expect(router.replace).toHaveBeenCalledWith("/lists/w/items/b");
});

test("with unsaved input, another idea asks first; « Continuer la saisie » keeps the text", async () => {
  mockRoute = ITEM_A;
  await render(<ListLayout />);
  await showIdeas();
  const name = await screen.findByLabelText("Nom du cadeau");
  await fireEvent.changeText(name, "Idée a, en rouge");
  await fireEvent.press(editButton("b"));
  expect(router.replace).not.toHaveBeenCalled();
  expect(screen.getByText("Abandonner les modifications ?")).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId("split.discard-confirm-keep"));
  expect(screen.getByLabelText("Nom du cadeau").props.value).toBe("Idée a, en rouge");
  await fireEvent.press(editButton("b"));
  await fireEvent.press(screen.getByTestId("split.discard-confirm"));
  expect(router.replace).toHaveBeenCalledWith("/lists/w/items/b");
});

test("saving an idea goes back to the empty right side and the pane shows the new name", async () => {
  let saved = list;
  fakeFetch({
    ...ROUTES,
    "GET /lists/w": () => json(200, saved),
    "PUT /lists/w/items/a": () => {
      saved = { ...list, items: [{ ...item("a"), name: "Puzzle" }, item("b")] };
      return json(200, saved.items[0]);
    },
  });
  mockRoute = ITEM_A;
  await render(<ListLayout />);
  await showIdeas();
  await fireEvent.changeText(await screen.findByLabelText("Nom du cadeau"), "Puzzle");
  await fireEvent.press(screen.getByTestId("item-form.submit"));
  await waitFor(() => expect(router.back).toHaveBeenCalled());
  await waitFor(() => expect(screen.getByTestId("list.item-a")).toHaveTextContent(/Puzzle/));
  // Back on the Ideas tab: the right side waits for an idea again.
  mockRoute = INDEX;
  await screen.rerender(<ListLayout />);
  expect(await screen.findByTestId("list.detail-empty")).toBeOnTheScreen();
});

test("turning to portrait keeps the open idea full screen with its input, without the pane", async () => {
  mockRoute = ITEM_A;
  await render(<ListLayout />);
  await showIdeas();
  const name = await screen.findByLabelText("Nom du cadeau");
  await fireEvent.changeText(name, "Idée a bis");
  setWindow(PORTRAIT);
  await screen.rerender(<ListLayout />);
  expect(screen.queryByTestId("split.pane")).toBeNull();
  expect(screen.getByLabelText("Nom du cadeau")).toBe(name);
  expect(screen.getByLabelText("Nom du cadeau").props.value).toBe("Idée a bis");
  setWindow(LANDSCAPE);
  await screen.rerender(<ListLayout />);
  expect(screen.getByTestId("split.pane")).toBeOnTheScreen();
  expect(screen.getByLabelText("Nom du cadeau").props.value).toBe("Idée a bis");
});

test("in portrait the Ideas tab is the full list, as on a phone", async () => {
  setWindow(PORTRAIT);
  await render(<ListLayout />);
  expect(await screen.findByTestId("list.screen")).toBeOnTheScreen();
  expect(screen.queryByTestId("split.pane")).toBeNull();
  expect(screen.queryByTestId("list.detail-empty")).toBeNull();
  await fireEvent.press(screen.getByTestId("list.add-item"));
  expect(router.push).toHaveBeenCalledWith("/lists/w/items/new");
});

test("the other tabs keep the whole width, without the pane", async () => {
  mockRoute = { segments: ["(app)", "lists", "[listId]", "archives"] };
  await render(<ListLayout />);
  expect(await screen.findByTestId("list.screen")).toBeOnTheScreen();
  expect(screen.queryByTestId("split.pane")).toBeNull();
});

test("a rotation on the Ideas tab keeps the same list: an open category stays open (review, FR-004)", async () => {
  setWindow(PORTRAIT);
  await render(<ListLayout />);
  await screen.findByTestId("list.screen");
  if (!screen.queryByTestId("list.item-a")) await fireEvent.press(screen.getByTestId("list.category-t"));
  const card = await screen.findByTestId("list.item-a");
  setWindow(LANDSCAPE);
  await screen.rerender(<ListLayout />);
  expect(screen.getByTestId("split.pane")).toBeOnTheScreen();
  expect(screen.getByTestId("list.item-a")).toBe(card);
  setWindow(PORTRAIT);
  await screen.rerender(<ListLayout />);
  expect(screen.getByTestId("list.item-a")).toBe(card);
  expect(screen.queryByTestId("split.pane")).toBeNull();
});

test("a list that no longer exists gets no pane nor « Ajouter une idée », only its message (review)", async () => {
  await freshDb();
  resetStore();
  fakeFetch({ ...ROUTES, "GET /lists/w": () => json(404, { error: "not_found" }) });
  await render(<ListLayout />);
  expect(await screen.findByText("Cette liste n'existe plus, ou vous n'en êtes plus membre.")).toBeOnTheScreen();
  expect(screen.queryByTestId("split.pane")).toBeNull();
  expect(screen.queryByTestId("list.detail-empty-add")).toBeNull();
});

test("an idea opened by a link in landscape shows the list on the left and the idea on the right", async () => {
  mockRoute = ITEM_A;
  await render(<ListLayout />);
  await showIdeas();
  expect(await screen.findByTestId("item-form.screen")).toBeOnTheScreen();
  expect(screen.getByTestId("split.detail")).toBeOnTheScreen();
  expect(screen.getByTestId("list.item-a-active")).toBeOnTheScreen();
});

test("« Nouvelle idée » opens on the right, next to the list", async () => {
  mockRoute = { segments: ["(app)", "lists", "[listId]", "items", "new"] };
  await render(<ListLayout />);
  await showIdeas();
  expect(await screen.findByTestId("item-form.screen")).toBeOnTheScreen();
  expect(screen.getByTestId("split.pane")).toBeOnTheScreen();
});

test("deleting the open idea goes back and the card leaves the pane at once (FR-017)", async () => {
  let current = list;
  fakeFetch({
    ...ROUTES,
    "GET /lists/w": () => json(200, current),
    "DELETE /lists/w/items/a": () => {
      current = { ...list, items: [item("b")] };
      return new Response(null, { status: 204 });
    },
  });
  mockRoute = ITEM_A;
  await render(<ListLayout />);
  await showIdeas();
  await fireEvent.press(await screen.findByTestId("item-form.delete"));
  await fireEvent.press(screen.getByTestId("item-form.delete-confirm"));
  expect(router.back).toHaveBeenCalled();
  await waitFor(() => expect(screen.queryByTestId("list.item-a")).toBeNull());
  expect(screen.getByTestId("list.item-b")).toBeOnTheScreen();
});

test("archiving the open idea from its card takes it out of the pane (FR-017)", async () => {
  let current = list;
  fakeFetch({
    ...ROUTES,
    "GET /lists/w": () => json(200, current),
    "PATCH /lists/w/items/a": () => {
      current = { ...list, items: [{ ...item("a"), archived: true }, item("b")] };
      return json(200, current.items[0]);
    },
  });
  mockRoute = ITEM_A;
  await render(<ListLayout />);
  await showIdeas();
  const card = screen.getByTestId("list.item-a");
  const archive = screen.getAllByTestId("item-card.archive").find((button) => {
    for (let node = button.parent; node; node = node.parent) if (node === card) return true;
    return false;
  })!;
  await fireEvent.press(archive);
  await waitFor(() => expect(screen.queryByTestId("list.item-a")).toBeNull());
});

test("« Transférer » opens the transfer on the right, the list staying on the left", async () => {
  mockRoute = ITEM_A;
  await render(<ListLayout />);
  await showIdeas();
  await fireEvent.press(await screen.findByTestId("item-form.transfer"));
  expect(router.push).toHaveBeenCalledWith({ pathname: "/lists/[listId]/items/transfer", params: { listId: "w", itemId: "a" } });
  expect(detailRoute(["(app)", "lists", "[listId]", "items", "transfer"], "a").showPane).toBe(true);
});

test("an idea deleted elsewhere while open shows the usual message on the right, the list on the left", async () => {
  await putSnapshot("list:w", { ...list, items: [item("b")] });
  fakeFetch({ ...ROUTES, "GET /lists/w": () => json(200, { ...list, items: [item("b")] }) });
  mockRoute = ITEM_A;
  await render(<ListLayout />);
  expect(await screen.findByText("Cette idée n'existe pas.")).toBeOnTheScreen();
  expect(screen.getByTestId("split.pane")).toBeOnTheScreen();
});
