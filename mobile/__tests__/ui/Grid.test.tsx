import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { Pressable, StyleSheet } from "react-native";

import { Text } from "@/ui/Text";
import { Grid } from "@/ui/Grid";

const mockWindow = { width: 390, height: 844, fontScale: 1 };
jest.mock("@/layout/useLayout", () => ({
  useLayout: () => jest.requireActual("@/layout/layout").layoutFor(mockWindow),
}));

function resize(width: number, height: number, fontScale = 1) {
  Object.assign(mockWindow, { width, height, fontScale });
}

/** A card with its own state: it must survive a change in the number of columns. */
function Counter({ id }: { id: string }) {
  const [count, setCount] = useState(0);
  return (
    <Pressable testID={`card-${id}`} onPress={() => setCount(count + 1)}>
      <Text>{`${id}:${count}`}</Text>
    </Pressable>
  );
}

function cellWidths(): unknown[] {
  return screen.getAllByTestId("grid-cell").map((cell) => StyleSheet.flatten(cell.props.style).width);
}

function cards() {
  return (
    <Grid testID="grid">
      {["a", "b", "c"].map((id) => (
        <Counter key={id} id={id} />
      ))}
    </Grid>
  );
}

afterEach(() => resize(390, 844));

test("on a phone each card takes the whole width", async () => {
  await render(cards());
  expect(cellWidths()).toEqual(["100%", "100%", "100%"]);
});

test("on a tablet, two columns in portrait and three in landscape", async () => {
  resize(834, 1194);
  const view = await render(cards());
  expect(cellWidths()).toEqual(["50%", "50%", "50%"]);
  resize(1194, 834);
  await view.rerender(cards());
  expect(cellWidths()).toEqual([`${100 / 3}%`, `${100 / 3}%`, `${100 / 3}%`]);
});

test("a larger text size gives fewer columns", async () => {
  resize(1194, 834, 2);
  await render(cards());
  expect(cellWidths()).toEqual(["100%", "100%", "100%"]);
});

test("rotating keeps each card mounted, with its state", async () => {
  resize(834, 1194);
  const view = await render(cards());
  await fireEvent.press(screen.getByTestId("card-b"));
  expect(screen.getByText("b:1")).toBeOnTheScreen();
  const before = screen.getByTestId("card-b");
  resize(1194, 834);
  await view.rerender(cards());
  expect(screen.getByText("b:1")).toBeOnTheScreen();
  expect(screen.getByTestId("card-b")).toBe(before);
});

test("contentWidth replaces the window's width (the side-by-side pane holds one column)", async () => {
  resize(1194, 834);
  await render(
    <Grid testID="grid" contentWidth={352}>
      <Text key="a">a</Text>
      <Text key="b">b</Text>
    </Grid>,
  );
  expect(cellWidths()).toEqual(["100%", "100%"]);
});
