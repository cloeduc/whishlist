import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { Text, TextInput } from "react-native";

import { useSplitSelection, SplitSelectionProvider } from "@/features/lists/SplitSelection";
import { i18n } from "@/i18n";
import { layoutFor, type WindowSize } from "@/layout/layout";
import { SplitView } from "@/ui/SplitView";

let mockWindow: WindowSize = { width: 1194, height: 834 };
jest.mock("@/layout/useLayout", () => ({ useLayout: () => jest.requireActual("@/layout/layout").layoutFor(mockWindow) }));

const LANDSCAPE = { width: 1194, height: 834 };
const PORTRAIT = { width: 834, height: 1194 };

beforeAll(async () => {
  await i18n.changeLanguage("en");
});

function Detail() {
  const [value, setValue] = useState("");
  return <TextInput testID="detail.input" value={value} onChangeText={setValue} />;
}

function Tree({ showPane = true }: { showPane?: boolean }) {
  return (
    <SplitView pane={<Text>pane</Text>} showPane={showPane}>
      <Detail />
    </SplitView>
  );
}

test("in landscape on a tablet the pane is on the left of the detail", async () => {
  mockWindow = LANDSCAPE;
  await render(<Tree />);
  expect(screen.getByTestId("split.pane")).toBeTruthy();
  expect(screen.getByTestId("split.detail")).toBeTruthy();
  expect(layoutFor(LANDSCAPE).split).toBe(true);
});

test("in portrait, or on a screen without a pane, only the detail is shown", async () => {
  mockWindow = PORTRAIT;
  await render(<Tree />);
  expect(screen.queryByTestId("split.pane")).toBeNull();
  mockWindow = LANDSCAPE;
  await screen.rerender(<Tree showPane={false} />);
  expect(screen.queryByTestId("split.pane")).toBeNull();
});

test("showing or hiding the pane never remounts the detail nor loses its input", async () => {
  mockWindow = LANDSCAPE;
  await render(<Tree />);
  await fireEvent.changeText(screen.getByTestId("detail.input"), "Bike");
  const input = screen.getByTestId("detail.input");
  mockWindow = PORTRAIT;
  await screen.rerender(<Tree />);
  expect(screen.queryByTestId("split.pane")).toBeNull();
  expect(screen.getByTestId("detail.input")).toBe(input);
  expect(screen.getByTestId("detail.input").props.value).toBe("Bike");
  mockWindow = LANDSCAPE;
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

describe("SplitSelection", () => {
  test("opening another idea with nothing typed opens it at once", async () => {
    mockWindow = LANDSCAPE;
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
    mockWindow = LANDSCAPE;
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
    mockWindow = LANDSCAPE;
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
