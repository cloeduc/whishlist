// Header of a Maestro flow (before `---`): `name` and `tags`, read by the runner (flows not to run
// on iOS) and by the story coverage test. Read line by line, without a YAML dependency.
const { existsSync, readdirSync, readFileSync } = require("node:fs");
const path = require("node:path");

/** @param {string} source  @param {string} fallbackName */
function parseFlowHeader(source, fallbackName) {
  const header = source.split(/^---$/m)[0];
  const name = header.match(/^name:\s*["']?(.+?)["']?\s*$/m)?.[1] ?? fallbackName;
  /** @type {string[]} */
  const tags = [];
  const block = header.match(/^tags:\s*\n((?:[ \t]+-.*\n?)+)/m);
  if (block) {
    for (const line of block[1].split("\n")) {
      const tag = line.match(/^\s+-\s*["']?([^"'\s]+)/)?.[1];
      if (tag) tags.push(tag);
    }
  }
  return { name, tags };
}

/** @param {string} file */
function readFlowHeader(file) {
  return { file, ...parseFlowHeader(readFileSync(file, "utf8"), path.basename(file, ".yaml")) };
}

/**
 * Flows to run: with no argument, all those of `flowsDir` (sorted); otherwise the given files,
 * relative to `mobileRoot` or absolute. A missing file stops everything (code 2 in the runner).
 * @param {string[]} args  @param {{ mobileRoot: string, flowsDir: string }} dirs
 * @returns {{ ok: true, files: string[] } | { ok: false, message: string }}
 */
function resolveFlowPaths(args, { mobileRoot, flowsDir }) {
  if (args.length === 0) {
    const files = readdirSync(flowsDir)
      .filter((file) => file.endsWith(".yaml"))
      .sort()
      .map((file) => path.join(flowsDir, file));
    return { ok: true, files };
  }
  const files = [];
  for (const arg of args) {
    const file = path.isAbsolute(arg) ? arg : path.resolve(mobileRoot, arg);
    if (!existsSync(file)) return { ok: false, message: `Flow not found: ${arg}` };
    files.push(file);
  }
  return { ok: true, files };
}

/** Tag of the flows not to run on this platform: `android-only` on iOS, `ios-only` on Android. */
function excludedTag(platform) {
  return platform === "ios" ? "android-only" : "ios-only";
}

/** Tag of the flows of the tablet layout (029): they run on a tablet only, and are the only ones run there. */
const TABLET_TAG = "tablet";

const PLATFORM_SKIP_REASON = {
  ios: "the iOS simulator cannot cut the app's network",
  android: "sharing into the app goes through Safari and the iOS share sheet",
};

/**
 * Why a flow does not run on this device, or null when it runs. A tablet runs the `tablet` flows only;
 * a phone runs every other flow.
 * @param {string} platform  @param {"phone" | "tablet"} formFactor  @param {{ tags: string[] }} flow
 */
function skipReason(platform, formFactor, flow) {
  if (flow.tags.includes(excludedTag(platform))) return PLATFORM_SKIP_REASON[platform];
  const tabletFlow = flow.tags.includes(TABLET_TAG);
  if (formFactor === "tablet" && !tabletFlow) return "phone layout flow: runs on a phone";
  if (formFactor !== "tablet" && tabletFlow) return "tablet layout flow: runs on an iPad simulator or an Android tablet";
  return null;
}

/** Flows that do not run on this device (a phone unless `formFactor` says tablet). */
function skippedOn(platform, flows, formFactor = "phone") {
  return flows.filter((flow) => skipReason(platform, formFactor, flow) !== null);
}

/** Tag filters given to Maestro for this device. */
function maestroTagArgs(platform, formFactor = "phone") {
  return formFactor === "tablet"
    ? ["--include-tags", TABLET_TAG, "--exclude-tags", excludedTag(platform)]
    : ["--exclude-tags", `${excludedTag(platform)},${TABLET_TAG}`];
}

module.exports = {
  TABLET_TAG,
  excludedTag,
  maestroTagArgs,
  parseFlowHeader,
  readFlowHeader,
  resolveFlowPaths,
  skipReason,
  skippedOn,
};
