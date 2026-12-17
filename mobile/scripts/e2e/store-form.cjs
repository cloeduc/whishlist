// Phone or tablet store screenshots (029, research R9): which flow plays, where the PNG files go and which
// size the App Store expects. Pure, so tested without a device; used by scripts/store-screenshots.mjs.
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const FORMS = ["phone", "tablet"];

/** Size App Store Connect accepts for an iPad 13" screenshot (iPad Pro 13-inch (M4)), in either orientation. */
const IPAD_13_SIZE = { width: 2064, height: 2752 };

/** Maestro flow of the form factor, relative to `mobile/`. */
function flowFile(form) {
  return form === "tablet" ? ".maestro/screenshots/store-tablet.yaml" : ".maestro/screenshots/store.yaml";
}

/**
 * Folder of a language's screenshots, where fastlane expects them: deliver reads every PNG of `ios/<locale>/`
 * and tells the iPad by its size; supply has one folder per device type.
 */
function outputFolder({ out, platform, form, store }) {
  if (platform === "ios") return join(out, "ios", store);
  return join(out, "android", store, "images", form === "tablet" ? "tenInchScreenshots" : "phoneScreenshots");
}

/** Name of a screenshot in that folder: on iOS the iPad ones are prefixed, beside the iPhone ones. */
function outputName({ platform, form, name }) {
  return platform === "ios" && form === "tablet" ? `ipad-${name}` : name;
}

/**
 * Whether a file of the output folder belongs to this form factor, so a run only replaces its own files
 * (on iOS the iPhone and iPad screenshots share a folder).
 */
function ownsFile({ platform, form, file }) {
  if (!/\.png$/.test(file)) return false;
  if (platform !== "ios") return true;
  return form === "tablet" ? file.startsWith("ipad-") : !file.startsWith("ipad-");
}

/**
 * Whether a screenshot is taken in landscape, told by its name. The iPad simulator's captures keep the
 * portrait pixels whatever the orientation: these ones are turned upright before going to the store.
 */
function isLandscape(name) {
  return /-landscape\.png$/.test(name);
}

/** Width and height of a PNG, read from its IHDR chunk. */
function pngSize(buffer) {
  const signature = "89504e470d0a1a0a";
  if (buffer.length < 24 || buffer.subarray(0, 8).toString("hex") !== signature || buffer.toString("ascii", 12, 16) !== "IHDR") {
    throw new Error("Not a PNG file");
  }
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

/** Size problem of a screenshot for the store, or null; only the iPad has a single accepted size here. */
function sizeProblem({ platform, form, size }) {
  if (platform !== "ios" || form !== "tablet") return null;
  const { width, height } = IPAD_13_SIZE;
  const portrait = size.width === width && size.height === height;
  const landscape = size.width === height && size.height === width;
  if (portrait || landscape) return null;
  return `${size.width} × ${size.height} instead of ${width} × ${height} (iPad Pro 13-inch (M4) simulator)`;
}

/**
 * The same PNG without its metadata chunks (eXIf, iTXt): the simulator writes the orientation there, and a
 * screenshot whose pixels are already upright would be turned a second time by browsers and stores.
 */
function withoutOrientation(buffer) {
  pngSize(buffer);
  const kept = [buffer.subarray(0, 8)];
  for (let at = 8; at < buffer.length; ) {
    const end = at + 12 + buffer.readUInt32BE(at);
    if (!["eXIf", "iTXt"].includes(buffer.toString("ascii", at + 4, at + 8))) kept.push(buffer.subarray(at, end));
    at = end;
  }
  return Buffer.concat(kept);
}

function pngFileSize(path) {
  return pngSize(readFileSync(path));
}

module.exports = { FORMS, IPAD_13_SIZE, flowFile, isLandscape, outputFolder, outputName, ownsFile, pngSize, pngFileSize, sizeProblem, withoutOrientation };
