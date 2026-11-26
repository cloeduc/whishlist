import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";

import Login from "../../app/(auth)/login";
import NewItem from "../../app/(app)/lists/[listId]/items/new";
import type { Schemas } from "@/api/client";
import { apiTransport, resetStore } from "@/data/store";
import { ListProvider } from "@/features/lists/ListContext";
import { i18n } from "@/i18n";
import { listChanges } from "@/offline/outbox";
import { putSnapshot } from "@/offline/snapshot";
import { setTransport, stopSync } from "@/offline/sync";

import { fakeFetch, json } from "../helpers/fetch";
import { freshDb } from "../helpers/memory-db";

// The window turns between iPad portrait and landscape (029, FR-004, FR-005).
const PORTRAIT = { width: 834, height: 1194, fontScale: 1 };
const LANDSCAPE = { width: 1194, height: 834, fontScale: 1 };
let mockWindow = PORTRAIT;
jest.mock("@/layout/useLayout", () => ({ useLayout: () => jest.requireActual("@/layout/layout").layoutFor(mockWindow) }));
jest.mock("expo-router", () => ({
  useFocusEffect: jest.fn(),
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) },
  useLocalSearchParams: () => ({}),
}));
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);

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
  items: [],
  reservations: [],
  members: [],
};

beforeEach(async () => {
  mockWindow = PORTRAIT;
  await freshDb();
  resetStore();
  setTransport(apiTransport);
  await i18n.changeLanguage("fr");
  await putSnapshot("list:w", list);
});

afterEach(() => stopSync());

/** Turns the window and draws the same tree again, as a rotation does. */
async function turn(window: typeof PORTRAIT, tree: React.ReactElement) {
  mockWindow = window;
  await screen.rerender(tree);
}

test("a new idea being typed survives two rotations: same fields, same values, nothing sent", async () => {
  const { calls } = fakeFetch({
    "GET /lists/w": () => json(200, list),
    "GET /lists": () => json(200, { lists: [] }),
    "GET /capabilities": () => json(200, { apiVersion: "1.5.0", enrich: false, mail: false }),
  });
  const tree = (
    <ListProvider listId="w">
      <NewItem />
    </ListProvider>
  );
  await render(tree);
  const name = await screen.findByLabelText("Nom du cadeau");
  const description = screen.getByLabelText(i18n.t("list:form.description"));
  await fireEvent.changeText(name, "Puzzle 1000 pièces");
  await fireEvent.changeText(description, "Pour les soirées d'hiver.");
  await waitFor(() => expect(calls.length).toBeGreaterThan(0));
  const callsBefore = calls.length;
  const changesBefore = await listChanges();

  await turn(LANDSCAPE, tree);
  await turn(PORTRAIT, tree);

  expect(screen.getByLabelText("Nom du cadeau")).toBe(name);
  expect(screen.getByLabelText(i18n.t("list:form.description"))).toBe(description);
  expect(name.props.value).toBe("Puzzle 1000 pièces");
  expect(description.props.value).toBe("Pour les soirées d'hiver.");
  expect(calls.length).toBe(callsBefore);
  expect(await listChanges()).toEqual(changesBefore);
});

test("the sign-in form keeps the e-mail and the password across a rotation", async () => {
  const { calls } = fakeFetch({});
  await render(<Login />);
  const email = await screen.findByLabelText("Adresse e-mail");
  const password = screen.getByLabelText("Mot de passe");
  await fireEvent.changeText(email, "alex@example.test");
  await fireEvent.changeText(password, "demo-password-1");

  await turn(LANDSCAPE, <Login />);
  await turn(PORTRAIT, <Login />);

  expect(screen.getByLabelText("Adresse e-mail")).toBe(email);
  expect(screen.getByLabelText("Mot de passe")).toBe(password);
  expect(email.props.value).toBe("alex@example.test");
  expect(password.props.value).toBe("demo-password-1");
  expect(calls).toEqual([]);
});
