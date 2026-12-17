import { join } from "node:path";

import { flowFile, isLandscape, outputFolder, outputName, ownsFile, pngSize, sizeProblem, withoutOrientation } from "../../scripts/e2e/store-form.cjs";

function png(width: number, height: number): Buffer {
  const buffer = Buffer.alloc(24);
  Buffer.from("89504e470d0a1a0a", "hex").copy(buffer, 0);
  buffer.writeUInt32BE(13, 8);
  buffer.write("IHDR", 12, "ascii");
  buffer.writeUInt32BE(width, 16);
  buffer.writeUInt32BE(height, 20);
  return buffer;
}

test("each form factor plays its own flow", () => {
  expect(flowFile("phone")).toBe(".maestro/screenshots/store.yaml");
  expect(flowFile("tablet")).toBe(".maestro/screenshots/store-tablet.yaml");
});

test("screenshots go where fastlane expects them", () => {
  expect(outputFolder({ out: "/o", platform: "ios", form: "phone", store: "fr-FR" })).toBe(join("/o", "ios", "fr-FR"));
  expect(outputFolder({ out: "/o", platform: "ios", form: "tablet", store: "fr-FR" })).toBe(join("/o", "ios", "fr-FR"));
  expect(outputFolder({ out: "/o", platform: "android", form: "phone", store: "en-US" })).toBe(
    join("/o", "android", "en-US", "images", "phoneScreenshots"),
  );
  expect(outputFolder({ out: "/o", platform: "android", form: "tablet", store: "en-US" })).toBe(
    join("/o", "android", "en-US", "images", "tenInchScreenshots"),
  );
});

test("iPad screenshots are prefixed beside the iPhone ones; Android keeps the name", () => {
  expect(outputName({ platform: "ios", form: "tablet", name: "01-lists.png" })).toBe("ipad-01-lists.png");
  expect(outputName({ platform: "ios", form: "phone", name: "01-lists.png" })).toBe("01-lists.png");
  expect(outputName({ platform: "android", form: "tablet", name: "01-lists.png" })).toBe("01-lists.png");
});

test("a landscape screenshot is told by its name", () => {
  expect(isLandscape("01-sidebar-landscape.png")).toBe(true);
  expect(isLandscape("06-list-portrait.png")).toBe(false);
});

test("the orientation written in the metadata is dropped, the image kept", () => {
  const chunk = (type: string, data: Buffer) => {
    const head = Buffer.alloc(8);
    head.writeUInt32BE(data.length, 0);
    head.write(type, 4, "ascii");
    return Buffer.concat([head, data, Buffer.alloc(4)]);
  };
  const start = [png(10, 20).subarray(0, 8), chunk("IHDR", Buffer.concat([png(10, 20).subarray(16, 24), Buffer.alloc(5)]))];
  const end = [chunk("IDAT", Buffer.from("pixels")), chunk("IEND", Buffer.alloc(0))];
  const exif = chunk("eXIf", Buffer.from("orientation"));
  expect(withoutOrientation(Buffer.concat([...start, exif, ...end]))).toEqual(Buffer.concat([...start, ...end]));
});

test("a run only replaces its own form factor's files", () => {
  expect(ownsFile({ platform: "ios", form: "tablet", file: "ipad-01-lists.png" })).toBe(true);
  expect(ownsFile({ platform: "ios", form: "tablet", file: "01-lists.png" })).toBe(false);
  expect(ownsFile({ platform: "ios", form: "phone", file: "01-lists.png" })).toBe(true);
  expect(ownsFile({ platform: "ios", form: "phone", file: "ipad-01-lists.png" })).toBe(false);
  expect(ownsFile({ platform: "android", form: "tablet", file: "01-lists.png" })).toBe(true);
  expect(ownsFile({ platform: "ios", form: "phone", file: "notes.txt" })).toBe(false);
});

test("the size of a PNG is read from its header", () => {
  expect(pngSize(png(2064, 2752))).toEqual({ width: 2064, height: 2752 });
  expect(() => pngSize(Buffer.from("not a png at all, really"))).toThrow("Not a PNG file");
});

test("iPad screenshots must be 2064 × 2752, in portrait or landscape", () => {
  expect(sizeProblem({ platform: "ios", form: "tablet", size: { width: 2064, height: 2752 } })).toBeNull();
  expect(sizeProblem({ platform: "ios", form: "tablet", size: { width: 2752, height: 2064 } })).toBeNull();
  expect(sizeProblem({ platform: "ios", form: "tablet", size: { width: 1668, height: 2388 } })).toMatch(/1668 × 2388 instead of 2064 × 2752/);
  expect(sizeProblem({ platform: "ios", form: "phone", size: { width: 1, height: 1 } })).toBeNull();
  expect(sizeProblem({ platform: "android", form: "tablet", size: { width: 1, height: 1 } })).toBeNull();
});
