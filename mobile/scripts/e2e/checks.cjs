// Prerequisites of the suite (FR-012), checked before the first flow.
// Each check returns { ok: true, … } or { ok: false, message } with what to do.
const { execFileSync } = require("node:child_process");

const APP_ID = "app.ohyoushouldnt.mobile";
// 10.0.2.2 is the Mac's alias only as seen from the Android emulator; as seen from the Mac, where the runner runs,
// it is a local network address.
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1"]);

/** The suite never targets production (R4). */
function isLocalApiUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" && LOCAL_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

function run(command, args) {
  return execFileSync(command, args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
}

function tryRun(command, args) {
  try {
    return run(command, args);
  } catch {
    return null;
  }
}

function findMaestro() {
  if (tryRun("maestro", ["--version"]) !== null) return { ok: true };
  return { ok: false, message: "Maestro not found: curl -Ls https://get.maestro.mobile.dev | bash" };
}

/** Shortest side, in dp, from which an Android device is a tablet (same threshold as the app's layout, 029). */
const TABLET_MIN_DP = 600;

/** An iOS simulator is a tablet when its name or device type says iPad (029). */
function iosFormFactor(device) {
  return /ipad/i.test(`${device.name ?? ""} ${device.deviceTypeIdentifier ?? ""}`) ? "tablet" : "phone";
}

/** Last value of `wm size` / `wm density` output (the override when there is one), or null. */
function lastWmValue(output, pattern) {
  const values = [...String(output ?? "").matchAll(pattern)];
  return values.length > 0 ? values[values.length - 1] : null;
}

/**
 * Android form factor from `adb shell wm size` (« Physical size: 1600x2560 », maybe an « Override size ») and
 * `adb shell wm density` (« Physical density: 320 »): tablet when the shorter side is at least 600 dp.
 * Unreadable output gives a phone, the default suite.
 */
function androidFormFactor(wmSize, wmDensity) {
  const size = lastWmValue(wmSize, /size:\s*(\d+)x(\d+)/gi);
  const density = lastWmValue(wmDensity, /density:\s*(\d+)/gi);
  if (!size || !density || Number(density[1]) <= 0) return "phone";
  const shortSidePx = Math.min(Number(size[1]), Number(size[2]));
  return (shortSidePx * 160) / Number(density[1]) >= TABLET_MIN_DP ? "tablet" : "phone";
}

/** Booted iOS simulators and connected Android devices, each with its form factor (phone or tablet). */
function listDevices() {
  const devices = [];
  const simctl = tryRun("xcrun", ["simctl", "list", "devices", "booted", "-j"]);
  if (simctl) {
    for (const list of Object.values(JSON.parse(simctl).devices ?? {})) {
      for (const device of list) {
        if (device.state === "Booted") {
          devices.push({ platform: "ios", id: device.udid, name: device.name, model: device.deviceTypeIdentifier ?? "", formFactor: iosFormFactor(device) });
        }
      }
    }
  }
  const adb = tryRun("adb", ["devices"]);
  if (adb) {
    for (const line of adb.split("\n").slice(1)) {
      const [id, state] = line.trim().split(/\s+/);
      if (id && state === "device") {
        const formFactor = androidFormFactor(
          tryRun("adb", ["-s", id, "shell", "wm", "size"]),
          tryRun("adb", ["-s", id, "shell", "wm", "density"]),
        );
        devices.push({ platform: "android", id, name: id, model: "", formFactor });
      }
    }
  }
  return devices;
}

function pickDevice(devices, platform) {
  const candidates = platform ? devices.filter((d) => d.platform === platform) : devices;
  if (candidates.length === 1) return { ok: true, device: candidates[0] };
  if (candidates.length === 0) {
    const message =
      platform === "android"
        ? "No Android emulator running."
        : platform === "ios"
          ? "No iOS simulator booted."
          : "No iOS simulator booted and no Android emulator running.";
    return { ok: false, message };
  }
  if (!platform && new Set(candidates.map((d) => d.platform)).size > 1) {
    return { ok: false, message: "Several devices: pass --platform ios or --platform android." };
  }
  return { ok: false, message: `Several ${candidates[0].platform} devices running: keep only one.` };
}

function isAppInstalled(device) {
  const installed =
    device.platform === "ios"
      ? tryRun("xcrun", ["simctl", "get_app_container", device.id, APP_ID]) !== null
      : (tryRun("adb", ["-s", device.id, "shell", "pm", "path", APP_ID]) ?? "").includes("package:");
  if (installed) return { ok: true };
  const build =
    device.platform === "ios"
      ? "(cd mobile && EXPO_PUBLIC_API_URL=http://localhost:3010 npx expo run:ios --configuration Release)"
      : "(cd mobile && EXPO_PUBLIC_API_URL=http://localhost:3010 npx expo run:android --variant release)";
  return { ok: false, message: `The app is not installed on ${device.name}: ${build}` };
}

module.exports = { APP_ID, TABLET_MIN_DP, androidFormFactor, iosFormFactor, isLocalApiUrl, findMaestro, listDevices, pickDevice, isAppInstalled };
