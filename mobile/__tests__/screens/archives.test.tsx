import { render, screen } from "@testing-library/react-native";

import Archives from "../../app/(app)/lists/[listId]/archives";
import type { Schemas } from "@/api/client";
import { resetStore } from "@/data/store";
import { ListProvider } from "@/features/lists/ListContext";
import { i18n } from "@/i18n";
import { StyleSheet } from "react-native";
import { putSnapshot } from "@/offline/snapshot";

import { fakeFetch, json } from "../helpers/fetch";
import { freshDb } from "../helpers/memory-db";
import { cellWidths, setWindow } from "../helpers/window";

jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useFocusEffect: jest.fn(),
}));
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);

jest.mock("@/layout/useLayout", () => require("../helpers/window").layoutMock);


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
  setWindow({ width: 1194, height: 834 });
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
    setWindow({ width: 390, height: 844 });
  }
});

test("on a tablet empty archives keep a reading width instead of spanning the screen (029, US2-7)", async () => {
  setWindow({ width: 1194, height: 834 });
  try {
    const empty = { ...list, items: list.items.map((entry) => ({ ...entry, archived: false })) };
    await putSnapshot("list:w", empty);
    fakeFetch({ "GET /lists/w": () => json(200, empty) });
    await render(
      <ListProvider listId="w">
        <Archives />
      </ListProvider>,
    );
    const title = await screen.findByText(i18n.t("list:archives.empty"));
    expect(screen.queryByTestId("archives.grid")).toBeNull();
    // The nearest ancestor with a maximum width is the reading column, not the wide screen (1280).
    let node = title.parent;
    while (node && StyleSheet.flatten(node.props.style)?.maxWidth === undefined) node = node.parent;
    expect(StyleSheet.flatten(node?.props.style)).toMatchObject({ maxWidth: 768 });
  } finally {
    setWindow({ width: 390, height: 844 });
  }
});
