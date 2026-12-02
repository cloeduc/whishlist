import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { Text, TextInput, View } from "react-native";

import { i18n } from "@/i18n";
import type { SidebarMode } from "@/layout/sidebar";
import { useLayout } from "@/layout/useLayout";
import { SidebarShell, useSidebar } from "@/ui/SidebarShell";

// iPad 11" in landscape; the shell and `useLayout` read the window through this hook.
jest.mock("react-native/Libraries/Utilities/useWindowDimensions", () => ({
  __esModule: true,
  default: () => ({ width: 1194, height: 834, fontScale: 1, scale: 2 }),
}));
jest.mock("expo-router", () => ({ router: { back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) } }));
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);

/** Content of the sidebar: one entry, which closes it like a real one. */
function Entries() {
  const { close } = useSidebar();
  return (
    <View testID="sidebar">
      <Text testID="sidebar.entry" onPress={close}>
        entry
      </Text>
    </View>
  );
}

/** A screen of the main area: a field and the width it lays out on. */
function MainScreen() {
  const layout = useLayout();
  const [value, setValue] = useState("");
  return (
    <View>
      <TextInput testID="main.input" value={value} onChangeText={setValue} />
      <Text testID="main.layout">{`${layout.kind} ${layout.split} ${layout.columns}`}</Text>
    </View>
  );
}

function shell(mode: SidebarMode) {
  return (
    <SidebarShell mode={mode} sidebar={<Entries />}>
      <MainScreen />
    </SidebarShell>
  );
}

beforeAll(() => i18n.changeLanguage("fr"));

test("docked: the sidebar on the left, the screens laid out on the rest of the window (874 → 2 columns, no split)", async () => {
  await render(shell("docked"));
  expect(screen.getByTestId("sidebar")).toBeOnTheScreen();
  expect(screen.queryByTestId("sidebar.open")).toBeNull();
  expect(screen.getByTestId("main.layout")).toHaveTextContent("tablet false 2");
});

test("collapsed: a top bar whose button opens the sidebar over the screens; the scrim closes it", async () => {
  await render(shell("collapsed"));
  expect(screen.queryByTestId("sidebar")).toBeNull();
  expect(screen.getByTestId("main.layout")).toHaveTextContent("tablet true 3");
  await fireEvent.press(screen.getByTestId("sidebar.open"));
  expect(screen.getByTestId("sidebar")).toBeOnTheScreen();
  expect(screen.getByLabelText(i18n.t("mobile:sidebar.close"))).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId("sidebar.scrim"));
  expect(screen.queryByTestId("sidebar")).toBeNull();
});

test("choosing an entry closes the sidebar opened over (useSidebar().close)", async () => {
  await render(shell("collapsed"));
  await fireEvent.press(screen.getByTestId("sidebar.open"));
  await fireEvent.press(screen.getByTestId("sidebar.entry"));
  expect(screen.queryByTestId("sidebar")).toBeNull();
});

test("none: neither sidebar nor top bar", async () => {
  await render(shell("none"));
  expect(screen.queryByTestId("sidebar")).toBeNull();
  expect(screen.queryByTestId("sidebar.open")).toBeNull();
});

test("the screen keeps its instance and its input across every mode (FR-004); docking closes the overlay", async () => {
  const view = await render(shell("docked"));
  const input = screen.getByTestId("main.input");
  await fireEvent.changeText(input, "Idée en cours");
  await view.rerender(shell("collapsed"));
  await fireEvent.press(screen.getByTestId("sidebar.open"));
  // Behind the sidebar opened over it (hidden from accessibility), still the same field.
  expect(screen.getByTestId("main.input", { includeHiddenElements: true })).toBe(input);
  await view.rerender(shell("docked"));
  expect(screen.queryByTestId("sidebar.scrim")).toBeNull();
  await view.rerender(shell("none"));
  expect(screen.getByTestId("main.input")).toBe(input);
  expect(screen.getByTestId("main.input").props.value).toBe("Idée en cours");
});

describe("screens inside the shell", () => {
  const { Screen } = require("@/ui/Screen") as typeof import("@/ui/Screen");
  const { BackLink } = require("@/ui/BackLink") as typeof import("@/ui/BackLink");
  const { router } = require("expo-router") as typeof import("expo-router");

  function screenIn(mode: SidebarMode) {
    return (
      <SidebarShell mode={mode} sidebar={<Entries />}>
        <Screen testID="inner.screen">
          <BackLink />
        </Screen>
      </SidebarShell>
    );
  }

  test("the top bar keeps the top edge clear, the docked sidebar the left one: the screen leaves them out", async () => {
    const kept = () =>
      Object.entries(screen.getByTestId("inner.screen").props.edges as Record<string, string>)
        .filter(([, mode]) => mode !== "off")
        .map(([edge]) => edge)
        .sort();
    const view = await render(screenIn("collapsed"));
    expect(kept()).toEqual(["left", "right"]);
    await view.rerender(screenIn("docked"));
    expect(kept()).toEqual(["right", "top"]);
    await view.rerender(screenIn("none"));
    expect(kept()).toEqual(["left", "right", "top"]);
  });

  test("with the sidebar, « Retour » goes away when there is nothing to go back to; it stays otherwise", async () => {
    jest.mocked(router.canGoBack).mockReturnValue(false);
    const view = await render(screenIn("docked"));
    expect(screen.queryByTestId("back-link.back")).toBeNull();
    jest.mocked(router.canGoBack).mockReturnValue(true);
    await view.rerender(screenIn("collapsed"));
    expect(screen.getByTestId("back-link.back")).toBeOnTheScreen();
    jest.mocked(router.canGoBack).mockReturnValue(false);
    await view.rerender(screenIn("none"));
    expect(screen.getByTestId("back-link.back")).toBeOnTheScreen();
  });
});
