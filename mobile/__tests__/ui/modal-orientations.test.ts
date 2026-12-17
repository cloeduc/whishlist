import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const mobile = join(__dirname, "../..");

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

/** Without `supportedOrientations`, iOS only shows a modal in portrait: broken on an iPad in landscape (029). */
test("every react-native Modal accepts every orientation", () => {
  const files = [...sources(join(mobile, "src")), ...sources(join(mobile, "app"))];
  const modals = files.flatMap((file) => {
    const text = readFileSync(file, "utf8");
    return [...text.matchAll(/<Modal\b[^>]*>/g)].map((match) => ({ file: relative(mobile, file), tag: match[0] }));
  });
  expect(modals.length).toBeGreaterThan(0);
  expect(modals.filter((modal) => !modal.tag.includes("supportedOrientations={ALL_ORIENTATIONS}"))).toEqual([]);
});
