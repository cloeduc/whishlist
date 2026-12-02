import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import { useEffect } from "react";

import { signIn } from "@/auth/session";
import { resetStore } from "@/data/store";
import { SplitSelectionProvider, useSplitSelection } from "@/features/lists/SplitSelection";
import { RememberLastList, Sidebar } from "@/features/sidebar/Sidebar";
import { i18n } from "@/i18n";
import { getMeta, putSnapshot } from "@/offline/snapshot";
import { SidebarShell } from "@/ui/SidebarShell";

import { fakeFetch, json, me } from "../helpers/fetch";
import { freshDb } from "../helpers/memory-db";
import { followedList } from "../helpers/subscription";

/** The route shown in the main area, read by the sidebar to highlight its entry. */
let mockRoute: { segments: string[]; params: Record<string, string> } = { segments: ["(app)", "lists", "[listId]"], params: { listId: "a" } };

jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), dismissAll: jest.fn(), canDismiss: jest.fn(() => true) },
  useSegments: () => mockRoute.segments,
  useGlobalSearchParams: () => mockRoute.params,
}));
jest.mock("react-native/Libraries/Utilities/useWindowDimensions", () => ({
  __esModule: true,
  default: () => ({ ...require("../helpers/window").LANDSCAPE, scale: 2 }),
}));
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);

const lists = ["a", "b"].map((id) => ({ id, title: `Liste ${id}`, subtitle: null, coverImageUrl: null, theme: {}, role: "owner" as const }));
const subscriptions = [followedList("s1", { title: "Liste de Camille" })];

/** A form of the main area with unsaved input, as an idea being edited reports it (029, FR-016). */
function DirtyForm() {
  const { setDirty } = useSplitSelection();
  useEffect(() => setDirty(true), [setDirty]);
  return null;
}

async function renderSidebar({ dirty = false, user = me } = {}) {
  await signIn({ token: "secret-token", expiresAt: "2099-01-01T00:00:00.000Z", user });
  fakeFetch({ "GET /lists": () => json(200, { lists, subscriptions }) });
  await render(
    <SidebarShell mode="docked" sidebar={<Sidebar />}>
      <SplitSelectionProvider activeId="item-1">{dirty ? <DirtyForm /> : null}</SplitSelectionProvider>
    </SidebarShell>,
  );
  await screen.findByTestId("sidebar.list-a");
}

beforeEach(async () => {
  await freshDb();
  resetStore();
  await i18n.changeLanguage("fr");
  fakeFetch({});
  mockRoute = { segments: ["(app)", "lists", "[listId]"], params: { listId: "a" } };
  for (const fn of [router.push, router.replace, router.dismissAll]) jest.mocked(fn).mockClear();
});

test("my lists, then the followed lists with their owner; the list shown is highlighted", async () => {
  await renderSidebar();
  expect(screen.getByText("Mes listes")).toBeOnTheScreen();
  expect(screen.getByTestId("sidebar.list-b")).toHaveTextContent("Liste b");
  expect(screen.getByText("Listes suivies")).toBeOnTheScreen();
  expect(screen.getByTestId("sidebar.shared-rt-s1")).toHaveTextContent(/Liste de Camille/);
  expect(screen.getByTestId("sidebar.list-a-active")).toBeOnTheScreen();
  expect(screen.queryByTestId("sidebar.list-b-active")).toBeNull();
});

test("a list starts the main area afresh on it, in one touch (R15, SC-007)", async () => {
  await renderSidebar();
  await fireEvent.press(screen.getByTestId("sidebar.list-b"));
  expect(router.dismissAll).toHaveBeenCalled();
  expect(router.replace).toHaveBeenCalledWith("/lists/b");
});

test("a list chosen in the sidebar opened over the screen becomes the home screen's target, though the sidebar closes (FR-024)", async () => {
  await signIn({ token: "secret-token", expiresAt: "2099-01-01T00:00:00.000Z", user: me });
  fakeFetch({ "GET /lists": () => json(200, { lists, subscriptions }) });
  const shell = () => (
    <SidebarShell mode="collapsed" sidebar={<Sidebar />}>
      <RememberLastList />
    </SidebarShell>
  );
  const view = await render(shell());
  await waitFor(async () => expect(await getMeta("lastListRoute")).toBe("/lists/a"));
  await fireEvent.press(screen.getByTestId("sidebar.open"));
  await fireEvent.press(await screen.findByTestId("sidebar.list-b"));
  expect(screen.queryByTestId("sidebar")).toBeNull();
  mockRoute = { segments: ["(app)", "lists", "[listId]"], params: { listId: "b" } };
  await view.rerender(shell());
  await waitFor(async () => expect(await getMeta("lastListRoute")).toBe("/lists/b"));
  // A followed list too; another screen (the account) keeps the last list.
  mockRoute = { segments: ["guest", "[readToken]"], params: { readToken: "rt-s1" } };
  await view.rerender(shell());
  await waitFor(async () => expect(await getMeta("lastListRoute")).toBe("/guest/rt-s1"));
  mockRoute = { segments: ["(app)", "account"], params: {} };
  await view.rerender(shell());
  expect(await getMeta("lastListRoute")).toBe("/guest/rt-s1");
});

test("a followed list opens its guest view and is highlighted there", async () => {
  await renderSidebar();
  await fireEvent.press(screen.getByTestId("sidebar.shared-rt-s1"));
  expect(router.replace).toHaveBeenCalledWith("/guest/rt-s1");
  mockRoute = { segments: ["guest", "[readToken]"], params: { readToken: "rt-s1" } };
  await screen.rerender(
    <SidebarShell mode="docked" sidebar={<Sidebar />}>
      {null}
    </SidebarShell>,
  );
  expect(screen.getByTestId("sidebar.shared-rt-s1-active")).toBeOnTheScreen();
});

test("« Mon compte », « Créer une liste » and « Suivre une liste »", async () => {
  await renderSidebar();
  await fireEvent.press(screen.getByTestId("sidebar.account"));
  expect(router.replace).toHaveBeenCalledWith("/account");
  await fireEvent.press(screen.getByTestId("sidebar.new-list"));
  expect(router.push).toHaveBeenCalledWith("/lists/new");
  await fireEvent.press(screen.getByTestId("sidebar.follow"));
  expect(router.push).toHaveBeenCalledWith("/shared/follow");
});

test("address not confirmed: « Créer une liste » is disabled, as on the home screen", async () => {
  await renderSidebar({ user: { ...me, emailVerified: false } });
  expect(screen.getByTestId("sidebar.new-list")).toBeDisabled();
});

test("with unsaved input in the main area, another list asks first; « Continuer la saisie » stays", async () => {
  await renderSidebar({ dirty: true });
  await fireEvent.press(screen.getByTestId("sidebar.list-b"));
  expect(router.replace).not.toHaveBeenCalled();
  expect(screen.getByText("Abandonner les modifications ?")).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId("split.discard-confirm-keep"));
  expect(router.replace).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByTestId("sidebar.list-b"));
  await fireEvent.press(screen.getByTestId("split.discard-confirm"));
  expect(router.replace).toHaveBeenCalledWith("/lists/b");
});

test("offline, the lists kept on the device show", async () => {
  await signIn({ token: "secret-token", expiresAt: "2099-01-01T00:00:00.000Z", user: me });
  await putSnapshot("lists", lists);
  await putSnapshot("subscriptions", subscriptions);
  fakeFetch({ "GET /lists": () => Promise.reject(new TypeError("Network request failed")) });
  await render(
    <SidebarShell mode="docked" sidebar={<Sidebar />}>
      {null}
    </SidebarShell>,
  );
  expect(await screen.findByTestId("sidebar.list-b")).toBeOnTheScreen();
  expect(screen.getByTestId("sidebar.shared-rt-s1")).toBeOnTheScreen();
});

test("« Mes réservations » between the followed lists and the account, highlighted on its screen (US6)", async () => {
  mockRoute = { segments: ["(app)", "reservations"], params: {} };
  await renderSidebar();
  expect(screen.getByTestId("sidebar.reservations-active")).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId("sidebar.reservations"));
  expect(router.replace).toHaveBeenCalledWith("/reservations");
});
