import { columnsFor, layoutFor } from "@/layout/layout";

describe("layoutFor", () => {
  test("a window narrower than 600 is a phone, with one column, a 16 margin and no reading width", () => {
    const layout = layoutFor({ width: 599, height: 900 });
    expect(layout).toMatchObject({ kind: "phone", split: false, margin: 16, columns: 1 });
    expect(layout.readingWidth("form")).toBeUndefined();
    expect(layout.readingWidth("wide")).toBeUndefined();
  });

  test("from 600 wide the window is a tablet, with a 24 margin and the site's reading widths", () => {
    const layout = layoutFor({ width: 600, height: 900 });
    expect(layout).toMatchObject({ kind: "tablet", margin: 24 });
    expect(layout.readingWidth("form")).toBe(448);
    expect(layout.readingWidth("account")).toBe(512);
    expect(layout.readingWidth("content")).toBe(768);
    expect(layout.readingWidth("wide")).toBe(1280);
  });

  test("side by side only from 960 wide and in landscape", () => {
    expect(layoutFor({ width: 959, height: 600 }).split).toBe(false);
    expect(layoutFor({ width: 960, height: 600 }).split).toBe(true);
    expect(layoutFor({ width: 1024, height: 1024 }).split).toBe(false);
    expect(layoutFor({ width: 834, height: 1194 }).split).toBe(false);
    expect(layoutFor({ width: 1194, height: 834 }).split).toBe(true);
  });

  test.each([
    [744, 1133, 2],
    [834, 1194, 2],
    [1194, 834, 3],
    [1376, 1032, 3],
    [683, 1024, 2],
  ])("a %i × %i window has %i columns", (width, height, columns) => {
    expect(layoutFor({ width, height }).columns).toBe(columns);
  });

  test("a larger text size gives fewer columns", () => {
    expect(layoutFor({ width: 1194, height: 834, fontScale: 2 }).columns).toBe(1);
    expect(layoutFor({ width: 1194, height: 834, fontScale: 0.8 }).columns).toBe(3);
  });
});

describe("columnsFor", () => {
  test("never fewer than 1 nor more than 4 columns", () => {
    expect(columnsFor(0)).toBe(1);
    expect(columnsFor(100)).toBe(1);
    expect(columnsFor(5000)).toBe(4);
  });

  test("the width of the side-by-side pane holds one column", () => {
    expect(columnsFor(400 - 48)).toBe(1);
  });
});

test("screen tests run on a phone-sized window by default (setup.ts)", () => {
  const { Dimensions } = jest.requireActual("react-native");
  expect(layoutFor(Dimensions.get("window")).kind).toBe("phone");
});
