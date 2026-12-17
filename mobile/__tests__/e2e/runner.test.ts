import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { androidFormFactor, iosFormFactor, isLocalApiUrl, pickDevice, TABLET_MIN_DP } from "../../scripts/e2e/checks.cjs";
import { TABLET_MIN_WIDTH } from "@/layout/layout";
import { maestroTagArgs, parseFlowHeader, resolveFlowPaths, skipReason, skippedOn } from "../../scripts/e2e/flows.cjs";
import { capturesByFlow, exitCode, formatStamp, formatSummary, parseJunit, withMissing } from "../../scripts/e2e/junit.cjs";
import { resolveLang } from "../../scripts/e2e/locale.cjs";
import { buildStrings, escapeRegex, readNamespaces, renderStringsScript } from "../../scripts/e2e/strings.cjs";

const repo = join(__dirname, "../../..");

/** Value of an `a.b.c` key in the generated strings; fails if it is not a string. */
function at(strings: unknown, key: string): string {
  const value = key.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], strings);
  if (typeof value !== "string") throw new Error(`${key} is not a string`);
  return value;
}

describe("strings", () => {
  test("escapes every regex metacharacter", () => {
    expect(escapeRegex("E-mail ou mot de passe incorrect.")).toBe("E-mail ou mot de passe incorrect\\.");
    expect(escapeRegex("a.b?c(d)e[f]g*h+i^j$k|l\\m{n}o")).toBe("a\\.b\\?c\\(d\\)e\\[f\\]g\\*h\\+i\\^j\\$k\\|l\\\\m\\{n\\}o");
  });

  test("reads the namespaces of src/i18n/config.ts", () => {
    expect(readNamespaces(repo)).toEqual(expect.arrayContaining(["common", "auth", "errors", "content", "mobile"]));
  });

  test("builds one escaped regex per key, in the chosen language", () => {
    const fr = buildStrings("fr", repo);
    const en = buildStrings("en", repo);
    expect(Object.keys(fr)).toEqual(readNamespaces(repo));
    expect(at(fr, "errors.invalidCredentials")).toBe("E-mail ou mot de passe incorrect\\.");
    expect(at(en, "auth.login.submit")).toBe("Log in");
    expect(new RegExp(`^${at(fr, "errors.invalidCredentials")}$`).test("E-mail ou mot de passe incorrect.")).toBe(true);
  });

  test("leaves out keys with a variable", () => {
    const strings = buildStrings("fr", repo);
    const values = JSON.stringify(strings);
    expect(values).not.toContain("{{");
    expect(values).not.toContain("\\{\\{");
  });

  test("renders a script that sets output.t", () => {
    const script = renderStringsScript({ auth: { login: { submit: "Se connecter" } } });
    const output: { t?: unknown } = {};
    new Function("output", script)(output);
    expect(output.t).toEqual({ auth: { login: { submit: "Se connecter" } } });
  });
});

describe("resolveLang", () => {
  test("--lang wins over E2E_LANG, which wins over the device", () => {
    expect(resolveLang({ flag: "en", env: "fr", deviceLocale: "fr-FR" })).toBe("en");
    expect(resolveLang({ env: "en", deviceLocale: "fr-FR" })).toBe("en");
    expect(resolveLang({ deviceLocale: "en-US" })).toBe("en");
  });

  test("English device locales give en, anything else fr", () => {
    for (const locale of ["en", "en-US", "en_GB", '(\n    "en-US",\n    "fr-FR"\n)']) {
      expect(resolveLang({ deviceLocale: locale })).toBe("en");
    }
    for (const locale of ["fr-FR", "de_DE", "", null, undefined, '(\n    "de-DE",\n    "en"\n)']) {
      expect(resolveLang({ deviceLocale: locale })).toBe("fr");
    }
  });

  test("an explicit language other than fr or en is an error", () => {
    expect(() => resolveLang({ flag: "de" })).toThrow();
    expect(() => resolveLang({ env: "es" })).toThrow();
  });
});

const passed = `<?xml version="1.0" encoding="UTF-8"?>
<testsuites>
  <testsuite name="Test Suite" device="iPhone 17" tests="2" failures="0" time="62">
    <testcase id="005-us1-auth" name="005 US1 — Sign in or create an account" classname="005 US1 — Sign in or create an account" time="41.2" status="SUCCESS"/>
    <testcase id="006-us2-legal" name="006 US2 — Read the legal notice" classname="006 US2 — Read the legal notice" time="20.8" status="SUCCESS"/>
  </testsuite>
</testsuites>`;

const failed = `<?xml version="1.0" encoding="UTF-8"?>
<testsuites>
  <testsuite name="Test Suite" tests="1" failures="1">
    <testcase id="005-us3-items" name="005 US3 — Fill a list" classname="005 US3 — Fill a list" time="28" status="ERROR">
      <failure>Element not found: Id matching regex: item-form.submit &amp; more</failure>
    </testcase>
  </testsuite>
</testsuites>`;

describe("parseJunit", () => {
  test("reads passed flows", () => {
    expect(parseJunit(passed)).toEqual([
      { id: "005-us1-auth", name: "005 US1 — Sign in or create an account", status: "passed", durationS: 41 },
      { id: "006-us2-legal", name: "006 US2 — Read the legal notice", status: "passed", durationS: 21 },
    ]);
  });

  test("reads the failed step from the failure message", () => {
    expect(parseJunit(failed)).toEqual([
      {
        id: "005-us3-items",
        name: "005 US3 — Fill a list",
        status: "failed",
        durationS: 28,
        failedStep: "Element not found: Id matching regex: item-form.submit & more",
      },
    ]);
  });

  test("reads <error> and a failure message given as an attribute", () => {
    const xml = `<testsuites><testsuite>
      <testcase id="a" name="A" time="3"><error message="Device became unreachable"/></testcase>
      <testcase id="b" name="B" time="4"><failure message="Assertion &quot;x&quot; is false"></failure></testcase>
    </testsuite></testsuites>`;
    expect(parseJunit(xml)).toEqual([
      { id: "a", name: "A", status: "failed", durationS: 3, failedStep: "Device became unreachable" },
      { id: "b", name: "B", status: "failed", durationS: 4, failedStep: 'Assertion "x" is false' },
    ]);
  });

  test("an empty report gives no flow", () => {
    expect(parseJunit("")).toEqual([]);
    expect(parseJunit("<testsuites></testsuites>")).toEqual([]);
  });
});

describe("summary", () => {
  const results = [...parseJunit(passed), ...parseJunit(failed)];
  const skipped = [{ id: "005-us5-offline", name: "005 US5 — Keep working without a network", reason: "the iOS simulator cannot cut the app's network" }];

  test("one line per flow, the failed step below, skipped flows with their reason", () => {
    const text = formatSummary({
      platform: "ios",
      lang: "fr",
      startedAt: new Date(2026, 10, 2, 14, 3),
      results,
      skipped,
      outputDir: "tmp/e2e/results/20261102-140312-ios",
    });
    const lines = text.split("\n");
    expect(lines[0]).toBe("E2E flows — ios — fr — 2026-11-02 14:03");
    expect(text).toMatch(/✓ 005 US1 — Sign in or create an account\s+41 s/);
    expect(text).toMatch(/✗ 005 US3 — Fill a list\s+28 s\n\s+step: Element not found: Id matching regex: item-form.submit & more/);
    expect(text).toMatch(/– 005 US5 — Keep working without a network\s+not run: the iOS simulator cannot cut the app's network/);
    expect(lines.at(-1)).toBe("2 passed, 1 failed, 1 not run — results: tmp/e2e/results/20261102-140312-ios");
  });

  test("captures are listed under their failed flow", () => {
    const text = formatSummary({
      platform: "ios",
      lang: "fr",
      startedAt: new Date(2026, 10, 2, 14, 3),
      results: parseJunit(failed),
      skipped: [],
      outputDir: "tmp/e2e/results/x",
      captures: { "005 US3 — Fill a list": ["tmp/e2e/results/x/005 US3 — Fill a list/screenshots/step-9.png"] },
    });
    expect(text).toContain("step: Element not found: Id matching regex: item-form.submit & more\n      screenshot: tmp/e2e/results/x/005 US3 — Fill a list/screenshots/step-9.png");
  });

  test("skipped flows are not failures", () => {
    expect(exitCode(parseJunit(passed))).toBe(0);
    expect(exitCode(results)).toBe(1);
    expect(exitCode([])).toBe(0);
  });
});

describe("flows to run", () => {
  const mobileRoot = mkdtempSync(join(tmpdir(), "e2e-flows-"));
  const flowsDir = join(mobileRoot, ".maestro/flows");
  mkdirSync(flowsDir, { recursive: true });
  for (const file of ["006-us1-b.yaml", "005-us1-a.yaml", "notes.md"]) writeFileSync(join(flowsDir, file), "appId: x\n---\n");

  test("without argument: every flow of the folder, sorted", () => {
    expect(resolveFlowPaths([], { mobileRoot, flowsDir })).toEqual({
      ok: true,
      files: [join(flowsDir, "005-us1-a.yaml"), join(flowsDir, "006-us1-b.yaml")],
    });
  });

  test("given files: relative to mobile/ or absolute", () => {
    const absolute = join(flowsDir, "006-us1-b.yaml");
    expect(resolveFlowPaths([".maestro/flows/005-us1-a.yaml", absolute], { mobileRoot, flowsDir })).toEqual({
      ok: true,
      files: [join(flowsDir, "005-us1-a.yaml"), absolute],
    });
  });

  test("an unknown file stops everything", () => {
    expect(resolveFlowPaths(["nope.yaml"], { mobileRoot, flowsDir })).toEqual({ ok: false, message: "Flow not found: nope.yaml" });
  });

  test("android-only flows are skipped on iOS, ios-only flows on Android", () => {
    const flows = [
      { name: "A", tags: ["005-us1"] },
      { name: "B", tags: ["005-us5", "android-only"] },
      { name: "C", tags: ["015-us1", "ios-only"] },
    ];
    expect(skippedOn("ios", flows)).toEqual([flows[1]]);
    expect(skippedOn("android", flows)).toEqual([flows[2]]);
  });

  test("a phone skips the tablet flows, a tablet runs only them", () => {
    const flows = [
      { name: "A", tags: ["005-us1"] },
      { name: "T", tags: ["029-us1", "tablet"] },
      { name: "TA", tags: ["029-us2", "tablet", "android-only"] },
    ];
    expect(skippedOn("ios", flows)).toEqual([flows[1], flows[2]]);
    expect(skippedOn("ios", flows, "phone")).toEqual([flows[1], flows[2]]);
    expect(skippedOn("ios", flows, "tablet")).toEqual([flows[0], flows[2]]);
    expect(skippedOn("android", flows, "tablet")).toEqual([flows[0]]);
  });

  test("each skipped flow says why", () => {
    expect(skipReason("ios", "phone", { tags: ["005-us1"] })).toBeNull();
    expect(skipReason("ios", "phone", { tags: ["029-us1", "tablet"] })).toMatch(/tablet/);
    expect(skipReason("ios", "tablet", { tags: ["005-us1"] })).toMatch(/phone/);
    expect(skipReason("ios", "tablet", { tags: ["005-us5", "android-only"] })).toMatch(/network/);
  });

  test("Maestro excludes the tablet flows on a phone and includes only them on a tablet", () => {
    expect(maestroTagArgs("ios")).toEqual(["--exclude-tags", "android-only,tablet"]);
    expect(maestroTagArgs("android", "phone")).toEqual(["--exclude-tags", "ios-only,tablet"]);
    expect(maestroTagArgs("ios", "tablet")).toEqual(["--include-tags", "tablet", "--exclude-tags", "android-only"]);
  });
});

describe("form factor", () => {
  test("an iOS simulator is a tablet when its name or device type says iPad", () => {
    expect(iosFormFactor({ name: "iPad Pro 11-inch (M4)" })).toBe("tablet");
    expect(iosFormFactor({ name: "Whishlist e2e", deviceTypeIdentifier: "com.apple.CoreSimulator.SimDeviceType.iPad-Air-11-inch-M3" })).toBe("tablet");
    expect(iosFormFactor({ name: "iPhone 17 Pro", deviceTypeIdentifier: "com.apple.CoreSimulator.SimDeviceType.iPhone-17-Pro" })).toBe("phone");
  });

  test("an Android device is a tablet from 600 dp on its shorter side", () => {
    expect(androidFormFactor("Physical size: 1600x2560\n", "Physical density: 320\n")).toBe("tablet");
    expect(androidFormFactor("Physical size: 1080x2400\n", "Physical density: 420\n")).toBe("phone");
    expect(androidFormFactor("Physical size: 2560x1600\n", "Physical density: 320\n")).toBe("tablet");
  });

  test("an override size or density wins over the physical one", () => {
    expect(androidFormFactor("Physical size: 1600x2560\nOverride size: 1080x1920\n", "Physical density: 320\n")).toBe("phone");
    expect(androidFormFactor("Physical size: 1080x2400\n", "Physical density: 420\nOverride density: 240\n")).toBe("tablet");
  });

  test("unreadable output counts as a phone", () => {
    expect(androidFormFactor(null, null)).toBe("phone");
    expect(androidFormFactor("error", "Physical density: 320")).toBe("phone");
    expect(androidFormFactor("Physical size: 1600x2560", "Physical density: 0")).toBe("phone");
  });
});

describe("pickDevice", () => {
  const ios = { platform: "ios", id: "U1", name: "iPhone 17" };
  const android = { platform: "android", id: "emulator-5554", name: "emulator-5554" };

  test("the only device, or the only one of the asked platform", () => {
    expect(pickDevice([ios], undefined)).toEqual({ ok: true, device: ios });
    expect(pickDevice([ios, android], "android")).toEqual({ ok: true, device: android });
  });

  test("messages of the contract when no device or too many", () => {
    expect(pickDevice([], undefined)).toEqual({ ok: false, message: "No iOS simulator booted and no Android emulator running." });
    expect(pickDevice([android], "ios")).toEqual({ ok: false, message: "No iOS simulator booted." });
    expect(pickDevice([ios], "android")).toEqual({ ok: false, message: "No Android emulator running." });
    expect(pickDevice([ios, android], undefined)).toEqual({ ok: false, message: "Several devices: pass --platform ios or --platform android." });
    expect(pickDevice([ios, { ...ios, id: "U2" }], "ios")).toEqual({ ok: false, message: "Several ios devices running: keep only one." });
  });
});

describe("flow header", () => {
  test("reads the name and every tag", () => {
    const source = 'appId: x\nname: "005 US5 — Offline"\ntags:\n  - 005-us5\n  - android-only\n---\n- launchApp\n';
    expect(parseFlowHeader(source, "005-us5-offline")).toEqual({ name: "005 US5 — Offline", tags: ["005-us5", "android-only"] });
  });

  test("falls back to the file name, without tags", () => {
    expect(parseFlowHeader("appId: x\n---\n- launchApp\n", "006-us2-legal")).toEqual({ name: "006-us2-legal", tags: [] });
  });
});

test("results folder name is YYYYMMDD-HHMMSS", () => {
  expect(formatStamp(new Date(2026, 10, 2, 14, 3, 12))).toBe("20261102-140312");
});

test("a flow missing from the report counts as failed", () => {
  const results = withMissing(parseJunit(passed), [
    { id: "005-us1-auth", name: "005 US1 — Sign in or create an account" },
    { id: "006-us3-export", name: "006 US3 — Download your data" },
  ]);
  expect(results.at(-1)).toEqual({ id: "006-us3-export", name: "006 US3 — Download your data", status: "failed", durationS: 0, failedStep: "missing from the Maestro report" });
  expect(results.filter((r) => r.name.startsWith("005 US1"))).toHaveLength(1);
});

test("captures of each failed flow come from the folder named after it", () => {
  const pngs = ["r/d/005 US3 — Fill a list/screenshots/a.png", "r/d/006 US2 — Read/screenshots/b.png", "r/d/005 US1 — Sign in/screenshots/c.png"];
  const results = [
    { name: "005 US3 — Fill a list", status: "failed" },
    { name: "005 US1 — Sign in", status: "passed" },
  ];
  expect(capturesByFlow(pngs, results)).toEqual({ "005 US3 — Fill a list": ["r/d/005 US3 — Fill a list/screenshots/a.png"] });
});

describe("isLocalApiUrl", () => {
  test("accepts only the local server", () => {
    for (const url of ["http://localhost:3010", "http://127.0.0.1:3000", "http://localhost"]) {
      expect(isLocalApiUrl(url)).toBe(true);
    }
    for (const url of ["https://ohyoushouldnt.app", "http://10.0.2.2:3010", "http://192.168.1.10:3010", "http://localhost.evil.test", "not a url", "ftp://localhost"]) {
      expect(isLocalApiUrl(url)).toBe(false);
    }
  });
});

test("the e2e command sees a tablet from the same width as the app's layout (029)", () => {
  expect(TABLET_MIN_DP).toBe(TABLET_MIN_WIDTH);
});
