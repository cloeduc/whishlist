import { render, screen } from "@testing-library/react-native";
import { StyleSheet, type ViewStyle } from "react-native";

import { Screen, ScreenList } from "@/ui/Screen";
import { Text } from "@/ui/Text";

let mockWindow = { width: 390, height: 844, fontScale: 1 };
jest.mock("@/layout/useLayout", () => ({ useLayout: () => jest.requireActual("@/layout/layout").layoutFor(mockWindow) }));
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);

/** Style of the column that holds a screen's content: the parent of its first child. */
function columnStyle(): Record<string, unknown> {
  const parent = screen.getByTestId("content").parent;
  return StyleSheet.flatten(parent?.props.style) ?? {};
}

type Host = { type: unknown; props: Record<string, unknown>; parent: Host | null };

/** The scroll view around `testID` (host element). */
function scrollViewOf(testID: string): Host {
  let node = screen.getByTestId(testID) as unknown as Host | null;
  while (node && node.type !== "RCTScrollView") node = node.parent;
  if (!node) throw new Error(`no scroll view around ${testID}`);
  return node;
}

function scrollPadding(): unknown {
  return (StyleSheet.flatten(scrollViewOf("content").props.contentContainerStyle as ViewStyle) ?? {}).padding;
}

async function renderScreen(width?: "form" | "account" | "content" | "wide") {
  await render(
    <Screen testID="screen" width={width}>
      <Text testID="content">Bonjour</Text>
    </Screen>,
  );
}

afterEach(() => {
  mockWindow = { width: 390, height: 844, fontScale: 1 };
});

test("on a phone the content spans the width with a 16 margin, as before", async () => {
  await renderScreen("form");
  expect(columnStyle().maxWidth).toBeUndefined();
  expect(scrollPadding()).toBe(16);
});

test.each([
  ["form", 448],
  ["account", 512],
  ["content", 768],
  ["wide", 1280],
] as const)("on a tablet, width %s keeps the content to %i and centers it", async (width, maxWidth) => {
  mockWindow = { width: 834, height: 1194, fontScale: 1 };
  await renderScreen(width);
  expect(columnStyle()).toMatchObject({ maxWidth, alignSelf: "center", width: "100%" });
  expect(scrollPadding()).toBe(24);
});

test("on a tablet the default width is the content width", async () => {
  mockWindow = { width: 834, height: 1194, fontScale: 1 };
  await renderScreen();
  expect(columnStyle().maxWidth).toBe(768);
});

test("ScreenList keeps the reading width on a tablet and spans the width on a phone", async () => {
  const list = () => (
    <ScreenList
      testID="screen"
      header={<Text>Titre</Text>}
      data={["a"]}
      keyExtractor={(item) => item}
      renderItem={({ item }) => <Text testID="row">{item}</Text>}
      width="form"
    />
  );
  await render(list());
  const listStyle = (): ViewStyle => StyleSheet.flatten(scrollViewOf("row").props.style as ViewStyle) ?? {};
  expect(listStyle().maxWidth).toBeUndefined();
  mockWindow = { width: 834, height: 1194, fontScale: 1 };
  await screen.rerender(list());
  expect(listStyle()).toMatchObject({ maxWidth: 448, alignSelf: "center" });
});
