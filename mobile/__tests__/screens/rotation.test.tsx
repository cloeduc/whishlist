import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";

import Login from "../../app/(auth)/login";
import GiftLink from "../../app/gift/[token]";
import GuestReserve from "../../app/guest/[readToken]/reserve";
import NewItem from "../../app/(app)/lists/[listId]/items/new";
import type { Schemas } from "@/api/client";
import { signIn, signOut } from "@/auth/session";
import { apiTransport, resetStore } from "@/data/store";
import { clearGuestAccess } from "@/features/guest/storage";
import { ListProvider } from "@/features/lists/ListContext";
import { i18n } from "@/i18n";
import { listChanges } from "@/offline/outbox";
import { putSnapshot } from "@/offline/snapshot";
import { setTransport, stopSync } from "@/offline/sync";

import { fakeFetch, json, me } from "../helpers/fetch";
import { freshDb } from "../helpers/memory-db";
import { publicList } from "../helpers/public-list";
import { LANDSCAPE, PORTRAIT, setWindow } from "../helpers/window";

// The window turns between iPad portrait and landscape (029, FR-004, FR-005).
let mockParams: Record<string, string> = {};
jest.mock("@/layout/useLayout", () => require("../helpers/window").layoutMock);
jest.mock("expo-router", () => ({
  useFocusEffect: jest.fn(),
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) },
  useLocalSearchParams: () => mockParams,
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
  setWindow(PORTRAIT);
  await freshDb();
  resetStore();
  setTransport(apiTransport);
  await i18n.changeLanguage("fr");
  await putSnapshot("list:w", list);
});

afterEach(() => stopSync());

/** Turns the window and draws the same tree again, as a rotation does. */
async function turn(window: typeof PORTRAIT, tree: React.ReactElement) {
  setWindow(window);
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

/** A group gift as the server sends it (028), seen by `extra`. */
function gift(extra: object = {}) {
  return {
    token: "gift-tok",
    status: "open",
    listTitle: "Liste d'Alex",
    item: { name: "Vélo", typeLabel: "Sport", url: null, imageUrl: null, priceCents: 2000, priceLabel: "20,00 €", description: null, secondHandOk: false },
    participantCount: 1,
    totalCents: 500,
    remainingCents: 1500,
    goalReached: false,
    participantNames: ["Sam"],
    me: null,
    participations: null,
    thread: null,
    claimKey: "ck-rt",
    ...extra,
  };
}

describe("other forms (review, US1-3)", () => {
  beforeEach(async () => {
    await signOut();
    await clearGuestAccess();
  });

  test("a reservation being typed survives two rotations", async () => {
    mockParams = { readToken: "rt", itemId: "i1" };
    const { calls } = fakeFetch({ "GET /public/lists/rt": () => json(200, publicList()) });
    await render(<GuestReserve />);
    const name = await screen.findByTestId("guest-reserve.from-name");
    await fireEvent.changeText(name, "Sam");
    await fireEvent.changeText(screen.getByTestId("guest-reserve.note"), "Joyeux anniversaire");
    const callsBefore = calls.length;
    await turn(LANDSCAPE, <GuestReserve />);
    await turn(PORTRAIT, <GuestReserve />);
    expect(screen.getByTestId("guest-reserve.from-name")).toBe(name);
    expect(name.props.value).toBe("Sam");
    expect(screen.getByTestId("guest-reserve.note").props.value).toBe("Joyeux anniversaire");
    expect(calls.length).toBe(callsBefore);
  });

  test("a participation being typed in a group gift survives two rotations", async () => {
    mockParams = { token: "gift-tok" };
    fakeFetch({ "GET /public/group-gifts/gift-tok": () => json(200, gift()) });
    await render(<GiftLink />);
    const amount = await screen.findByTestId("gift.amount");
    await fireEvent.changeText(amount, "15");
    await fireEvent.changeText(screen.getByTestId("gift.from-name"), "Sam");
    await turn(LANDSCAPE, <GiftLink />);
    await turn(PORTRAIT, <GiftLink />);
    expect(screen.getByTestId("gift.amount")).toBe(amount);
    expect(amount.props.value).toBe("15");
    expect(screen.getByTestId("gift.from-name").props.value).toBe("Sam");
  });

  test("a message being typed in a group gift survives two rotations", async () => {
    await signIn({ token: "secret-token", expiresAt: "2099-01-01T00:00:00.000Z", user: me });
    mockParams = { token: "gift-tok" };
    const participant = { reservationId: "p1", name: "Sam", amountCents: 500, note: null, mine: true, editable: true };
    fakeFetch({ "GET /public/group-gifts/gift-tok": () => json(200, gift({ me: participant, participations: [], thread: { messages: [] } })) });
    await render(<GiftLink />);
    const message = await screen.findByTestId("gift.message");
    await fireEvent.changeText(message, "On se retrouve samedi");
    await turn(LANDSCAPE, <GiftLink />);
    await turn(PORTRAIT, <GiftLink />);
    expect(screen.getByTestId("gift.message")).toBe(message);
    expect(message.props.value).toBe("On se retrouve samedi");
  });

  test("turning the tablet while a reservation is being sent sends it once (edge case « rotation pendant un envoi »)", async () => {
    mockParams = { readToken: "rt", itemId: "i1" };
    let answer: (response: Response) => void = () => undefined;
    const { calls } = fakeFetch({
      "GET /public/lists/rt": () => json(200, publicList()),
      "POST /public/lists/rt/reservations": () => new Promise<Response>((resolve) => (answer = resolve)),
    });
    await render(<GuestReserve />);
    await fireEvent.changeText(await screen.findByTestId("guest-reserve.from-name"), "Sam");
    await fireEvent.press(screen.getByTestId("guest-reserve.submit"));
    await turn(LANDSCAPE, <GuestReserve />);
    await turn(PORTRAIT, <GuestReserve />);
    answer(json(201, { reservationId: "r1", claim: "claim-1" }));
    await waitFor(() => expect(calls.filter((call) => call === "POST /public/lists/rt/reservations")).toHaveLength(1));
    await turn(LANDSCAPE, <GuestReserve />);
    expect(calls.filter((call) => call === "POST /public/lists/rt/reservations")).toHaveLength(1);
  });
});
