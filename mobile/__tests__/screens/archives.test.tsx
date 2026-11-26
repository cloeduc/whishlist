import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import Archives from "../../app/(app)/lists/[listId]/archives";
import type { Schemas } from "@/api/client";
import { resetStore } from "@/data/store";
import { ListProvider } from "@/features/lists/ListContext";
import { i18n } from "@/i18n";
import { putSnapshot } from "@/offline/snapshot";

import { fakeFetch, json } from "../helpers/fetch";
import { freshDb } from "../helpers/memory-db";

jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useFocusEffect: jest.fn(),
}));
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);

const mockWindow = { width: 390, height: 844, fontScale: 1 };
jest.mock("@/layout/useLayout", () => ({
  useLayout: () => jest.requireActual("@/layout/layout").layoutFor(mockWindow),
}));

/** Width given to each card of a grid (029). */
function cellWidths(gridId: string): unknown[] {
  return screen.getAllByTestId(`${gridId}-cell`).map((cell) => StyleSheet.flatten(cell.props.style).width);
}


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
    archived: true,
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
  items: [item("archived"), item("taken")],
  reservations: [
    { id: "r", itemId: "taken", itemName: "Idée taken", fromName: "Sam", note: null, createdAt: "2026-01-02T00:00:00.000Z" },
  ],
  members: [],
};

beforeEach(async () => {
  await freshDb();
  resetStore();
  await i18n.changeLanguage("fr");
});

test("a reserved idea in the archives says to cancel its reservation instead of offering « Remettre dans la liste » (020)", async () => {
  await putSnapshot("list:w", list);
  fakeFetch({ "GET /lists/w": () => json(200, list) });
  await render(
    <ListProvider listId="w">
      <Archives />
    </ListProvider>,
  );
  expect(await screen.findByTestId("archives.item-taken")).toBeTruthy();
  expect(screen.getAllByTestId("archives.restore")).toHaveLength(1);
  expect(screen.getByTestId("archives.reserved-hint")).toHaveTextContent(i18n.t("list:archives.reservedHint"));
});

test("on a tablet the archived ideas are a grid, empty archives keep a reading width (029)", async () => {
  Object.assign(mockWindow, { width: 1194, height: 834 });
  try {
    await putSnapshot("list:w", list);
    fakeFetch({ "GET /lists/w": () => json(200, list) });
    await render(
      <ListProvider listId="w">
        <Archives />
      </ListProvider>,
    );
    expect(await screen.findByTestId("archives.grid")).toBeOnTheScreen();
    expect(cellWidths("archives.grid")).toEqual(Array(2).fill(`${100 / 3}%`));
  } finally {
    Object.assign(mockWindow, { width: 390, height: 844 });
  }
});
