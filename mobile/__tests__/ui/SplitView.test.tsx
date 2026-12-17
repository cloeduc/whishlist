import { fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import { useState } from "react";
import { Text, TextInput } from "react-native";

import { useOpenDetail, useSplitSelection, SplitSelectionProvider } from "@/features/lists/SplitSelection";
import { i18n } from "@/i18n";
import { layoutFor } from "@/layout/layout";
import { SplitView } from "@/ui/SplitView";
import { LANDSCAPE, PORTRAIT, setWindow } from "../helpers/window";

jest.mock("@/layout/useLayout", () => require("../helpers/window").layoutMock);
jest.mock("expo-router", () => ({ router: { push: jest.fn(), replace: jest.fn() } }));


beforeAll(async () => {
  await i18n.changeLanguage("en");
});

function Detail() {
  const [value, setValue] = useState("");
  return <TextInput testID="detail.input" value={value} onChangeText={setValue} />;
}

/** The list of the pane: what it holds must survive a rotation. */
function PaneList() {
  const [value, setValue] = useState("");
  return <TextInput testID="pane.input" value={value} onChangeText={setValue} />;
}

function Tree({ sideBySide = true, onIndex = false }: { sideBySide?: boolean; onIndex?: boolean }) {
  return (
    <SplitView pane={<PaneList />} sideBySide={sideBySide} onIndex={onIndex}>
      <Detail />
    </SplitView>
  );
}

/** Shown on screen: Testing Library leaves out what is hidden (`display: "none"`). */
function visible(testID: string): boolean {
  return screen.queryByTestId(testID) !== null;
}

test("in landscape on a tablet the pane is on the left of the detail", async () => {
  setWindow(LANDSCAPE);
  await render(<Tree />);
  expect(screen.getByTestId("split.pane")).toBeTruthy();
  expect(screen.getByTestId("split.detail")).toBeTruthy();
  expect(layoutFor(LANDSCAPE).split).toBe(true);
});

test("in portrait, or on a screen without a pane, only the detail is shown", async () => {
  setWindow(PORTRAIT);
  await render(<Tree />);
  expect(screen.queryByTestId("split.pane")).toBeNull();
  setWindow(LANDSCAPE);
  await screen.rerender(<Tree sideBySide={false} />);
  expect(screen.queryByTestId("split.pane")).toBeNull();
});

test("on the list itself and not side by side, the pane takes the whole width and the detail is hidden", async () => {
  setWindow(PORTRAIT);
  await render(<Tree onIndex />);
  expect(visible("pane.input")).toBe(true);
  expect(visible("detail.input")).toBe(false);
  await screen.rerender(<Tree />);
  expect(visible("pane.input")).toBe(false);
  expect(visible("detail.input")).toBe(true);
});

test("a rotation on the list keeps the same list, with what it holds (review: no remount)", async () => {
  setWindow(PORTRAIT);
  await render(<Tree onIndex />);
  await fireEvent.changeText(screen.getByTestId("pane.input"), "Kitchen");
  const input = screen.getByTestId("pane.input");
  setWindow(LANDSCAPE);
  await screen.rerender(<Tree onIndex />);
  expect(screen.getByTestId("split.pane")).toBeTruthy();
  expect(screen.getByTestId("pane.input")).toBe(input);
  expect(screen.getByTestId("pane.input").props.value).toBe("Kitchen");
  setWindow(PORTRAIT);
  await screen.rerender(<Tree onIndex />);
  expect(screen.getByTestId("pane.input")).toBe(input);
  // Under another screen the list stays mounted, hidden, with what it holds.
  await screen.rerender(<Tree />);
  expect(visible("pane.input")).toBe(false);
  expect(screen.getByTestId("pane.input", { includeHiddenElements: true })).toBe(input);
});

test("showing or hiding the pane never remounts the detail nor loses its input", async () => {
  setWindow(LANDSCAPE);
  await render(<Tree />);
  await fireEvent.changeText(screen.getByTestId("detail.input"), "Bike");
  const input = screen.getByTestId("detail.input");
  setWindow(PORTRAIT);
  await screen.rerender(<Tree />);
  expect(screen.queryByTestId("split.pane")).toBeNull();
  expect(screen.getByTestId("detail.input")).toBe(input);
  expect(screen.getByTestId("detail.input").props.value).toBe("Bike");
  setWindow(LANDSCAPE);
  await screen.rerender(<Tree />);
  expect(screen.getByTestId("split.pane")).toBeTruthy();
  expect(screen.getByTestId("detail.input").props.value).toBe("Bike");
});

function Picker({ onOpen }: { onOpen: (id: string) => void }) {
  const selection = useSplitSelection();
  return (
    <>
      <Text testID="dirty" onPress={() => selection.setDirty(true)}>
        dirty
      </Text>
      <Text testID="pick-b" onPress={() => selection.select("b", () => onOpen("b"))}>
        b
      </Text>
    </>
  );
}

function Opener({ id }: { id: string }) {
  const open = useOpenDetail();
  return (
    <Text testID={`open-${id}`} onPress={() => open(id, `/lists/w/items/${id}`)}>
      {id}
    </Text>
  );
}

describe("useOpenDetail", () => {
  beforeEach(() => jest.clearAllMocks());

  test("side by side with nothing open, it pushes, so going back returns to the list", async () => {
    setWindow(LANDSCAPE);
    await render(
      <SplitSelectionProvider activeId={null}>
        <Opener id="a" />
      </SplitSelectionProvider>,
    );
    await fireEvent.press(screen.getByTestId("open-a"));
    expect(router.push).toHaveBeenCalledWith("/lists/w/items/a");
    expect(router.replace).not.toHaveBeenCalled();
  });

  test("side by side with an idea open, it replaces it", async () => {
    setWindow(LANDSCAPE);
    await render(
      <SplitSelectionProvider activeId="a">
        <Opener id="b" />
      </SplitSelectionProvider>,
    );
    await fireEvent.press(screen.getByTestId("open-b"));
    expect(router.replace).toHaveBeenCalledWith("/lists/w/items/b");
    expect(router.push).not.toHaveBeenCalled();
  });

  test("in portrait it always pushes", async () => {
    setWindow(PORTRAIT);
    await render(
      <SplitSelectionProvider activeId="a">
        <Opener id="b" />
      </SplitSelectionProvider>,
    );
    await fireEvent.press(screen.getByTestId("open-b"));
    expect(router.push).toHaveBeenCalledWith("/lists/w/items/b");
  });
});

describe("SplitSelection", () => {
  test("opening another idea with nothing typed opens it at once", async () => {
    setWindow(LANDSCAPE);
    const onOpen = jest.fn();
    await render(
      <SplitSelectionProvider activeId="a">
        <Picker onOpen={onOpen} />
      </SplitSelectionProvider>,
    );
    await fireEvent.press(screen.getByTestId("pick-b"));
    expect(onOpen).toHaveBeenCalledWith("b");
  });

  test("with unsaved input, it asks first; keep editing stays, discard opens the other idea", async () => {
    setWindow(LANDSCAPE);
    const onOpen = jest.fn();
    await render(
      <SplitSelectionProvider activeId="a">
        <Picker onOpen={onOpen} />
      </SplitSelectionProvider>,
    );
    await fireEvent.press(screen.getByTestId("dirty"));
    await fireEvent.press(screen.getByTestId("pick-b"));
    expect(onOpen).not.toHaveBeenCalled();
    expect(screen.getByText("Discard your changes?")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("split.discard-confirm-keep"));
    expect(onOpen).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId("pick-b"));
    await fireEvent.press(screen.getByTestId("split.discard-confirm"));
    expect(onOpen).toHaveBeenCalledWith("b");
  });

  test("unsaved input of one idea does not hold back the next one", async () => {
    setWindow(LANDSCAPE);
    const onOpen = jest.fn();
    await render(
      <SplitSelectionProvider activeId="a">
        <Picker onOpen={onOpen} />
      </SplitSelectionProvider>,
    );
    await fireEvent.press(screen.getByTestId("dirty"));
    await screen.rerender(
      <SplitSelectionProvider activeId="c">
        <Picker onOpen={onOpen} />
      </SplitSelectionProvider>,
    );
    await fireEvent.press(screen.getByTestId("pick-b"));
    expect(onOpen).toHaveBeenCalledWith("b");
  });

  test("outside a provider, opening never asks", async () => {
    const onOpen = jest.fn();
    await render(<Picker onOpen={onOpen} />);
    await fireEvent.press(screen.getByTestId("dirty"));
    await fireEvent.press(screen.getByTestId("pick-b"));
    expect(onOpen).toHaveBeenCalledWith("b");
  });
});
