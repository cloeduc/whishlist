import { fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";

import Account from "../../app/(app)/account";
import Reservations from "../../app/(app)/reservations";
import { signIn } from "@/auth/session";
import type { MyReservation } from "@/data/reservations";
import { i18n } from "@/i18n";
import { putSnapshot } from "@/offline/snapshot";

import { fakeFetch, json, me } from "../helpers/fetch";
import { freshDb } from "../helpers/memory-db";
import { setOnline } from "../helpers/network";
import { PHONE, PORTRAIT, setWindow } from "../helpers/window";

jest.mock("expo-router", () => ({
  useFocusEffect: jest.fn(),
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
}));
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("expo-constants", () => ({ expoConfig: { version: "1.0.0" } }));
jest.mock("@/layout/useLayout", () => require("../helpers/window").layoutMock);

const book: MyReservation = {
  reservationId: "r-book",
  itemId: "book",
  itemName: "Roman illustré",
  listTitle: "Les idées de Camille",
  listReadToken: "rt-camille",
  typeLabel: "Livres",
  priceLabel: "18,00 €",
  fromName: "Alex",
  note: "Avec un marque-page",
  createdAt: "2026-02-01T10:00:00.000Z",
  groupGift: null,
};
const bike: MyReservation = {
  ...book,
  reservationId: "r-bike",
  itemId: "bike",
  itemName: "Vélo",
  typeLabel: "",
  priceLabel: "100,00 €",
  note: null,
  groupGift: { token: "gift-tok", status: "complete", amountCents: 3000, remainingCents: 0 },
};

beforeEach(async () => {
  await freshDb();
  await i18n.changeLanguage("fr");
  await setOnline(true);
  setWindow(PORTRAIT);
  fakeFetch({});
  await signIn({ token: "secret-token", expiresAt: "2099-01-01T00:00:00.000Z", user: me });
  jest.mocked(router.push).mockClear();
});

afterAll(() => setWindow(PHONE));

test("one card per reservation, with the site's information and texts (FR-027)", async () => {
  fakeFetch({ "GET /me/reservations": () => json(200, { reservations: [book, bike] }) });
  await render(<Reservations />);
  const card = await screen.findByTestId("reservations.item-r-book");
  expect(card).toHaveTextContent(/Roman illustré/);
  expect(card).toHaveTextContent(/Les idées de Camille/);
  expect(card).toHaveTextContent(/18,00 €/);
  expect(card).toHaveTextContent(/Livres/);
  expect(card).toHaveTextContent(/De la part de Alex/);
  expect(card).toHaveTextContent(/Avec un marque-page/);
  const gift = screen.getByTestId("reservations.item-r-bike");
  expect(gift).toHaveTextContent(/Cadeau commun/);
  expect(gift).toHaveTextContent(/Complet/);
  expect(gift).toHaveTextContent(/Votre part : 30,00\s€ · Montant atteint/);
  expect(screen.getByText(i18n.t("auth:account.offersHint"))).toBeOnTheScreen();
});

test("a reservation opens its idea in the list; a group gift its own screen (FR-029)", async () => {
  fakeFetch({ "GET /me/reservations": () => json(200, { reservations: [book, bike, { ...book, reservationId: "r-gone", listReadToken: "" }] }) });
  await render(<Reservations />);
  await fireEvent.press(await screen.findByTestId("reservations.item-r-book"));
  expect(router.push).toHaveBeenCalledWith("/guest/rt-camille?item=book");
  await fireEvent.press(screen.getByTestId("reservations.item-r-bike"));
  expect(router.push).toHaveBeenCalledWith("/guest/rt-camille/gift/gift-tok");
  jest.mocked(router.push).mockClear();
  await fireEvent.press(screen.getByTestId("reservations.item-r-gone"));
  expect(router.push).not.toHaveBeenCalled();
});

test("no reservation: the site's empty state", async () => {
  fakeFetch({ "GET /me/reservations": () => json(200, { reservations: [] }) });
  await render(<Reservations />);
  expect(await screen.findByTestId("reservations.empty")).toHaveTextContent(new RegExp(i18n.t("auth:account.offersEmpty")));
});

test("offline: the last answer kept on the device, with the offline banner", async () => {
  await putSnapshot("me/reservations", [book], "2026-02-01T10:00:00.000Z");
  fakeFetch({ "GET /me/reservations": () => Promise.reject(new TypeError("Network request failed")) });
  await setOnline(false);
  await render(<Reservations />);
  expect(await screen.findByTestId("reservations.item-r-book")).toBeOnTheScreen();
  expect(screen.getByTestId("offline-banner")).toBeOnTheScreen();
});

test("offline with nothing kept: a message instead of the list", async () => {
  fakeFetch({ "GET /me/reservations": () => Promise.reject(new TypeError("Network request failed")) });
  await setOnline(false);
  await render(<Reservations />);
  expect(await screen.findByTestId("reservations.offline")).toHaveTextContent(i18n.t("mobile:reservations.offline"));
});

test("on a phone the account has the section, as on the site (FR-028)", async () => {
  setWindow(PHONE);
  fakeFetch({ "GET /me/reservations": () => json(200, { reservations: [book] }) });
  await render(<Account />);
  await fireEvent.press(await screen.findByTestId("account.reservations-toggle"));
  expect(await screen.findByTestId("reservations.item-r-book")).toBeOnTheScreen();
});

test("on a tablet the account has no such section: it is in the sidebar (FR-028)", async () => {
  await render(<Account />);
  await screen.findByTestId("account.screen");
  expect(screen.queryByTestId("account.reservations")).toBeNull();
});

test("online, while the first answer is on its way: loading, not the offline message (scenario 5)", async () => {
  fakeFetch({ "GET /me/reservations": () => new Promise<Response>(() => undefined) });
  setWindow(PHONE);
  await render(<Account />);
  await fireEvent.press(await screen.findByTestId("account.reservations-toggle"));
  expect(screen.getByRole("progressbar")).toBeOnTheScreen();
  expect(screen.queryByTestId("reservations.offline")).toBeNull();
});

test("online, the server refuses: its message, not the offline one; a list kept on the device stays under it", async () => {
  fakeFetch({ "GET /me/reservations": () => json(500, { error: { code: "serverError", message: "boom" } }) });
  await render(<Reservations />);
  expect(await screen.findByTestId("reservations.error")).toHaveTextContent(i18n.t("errors:serverError"));
  expect(screen.queryByTestId("reservations.offline")).toBeNull();
  screen.unmount();
  await putSnapshot("me/reservations", [book], "2026-02-01T10:00:00.000Z");
  await render(<Reservations />);
  expect(await screen.findByTestId("reservations.error")).toBeOnTheScreen();
  expect(screen.getByTestId("reservations.item-r-book")).toBeOnTheScreen();
});
