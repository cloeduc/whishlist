import { Dimensions, Platform } from "react-native";
import * as ScreenOrientation from "expo-screen-orientation";

import { lockPhonePortrait } from "@/layout/orientation";

jest.mock("expo-screen-orientation", () => ({
  lockAsync: jest.fn(async () => undefined),
  OrientationLock: { PORTRAIT_UP: 2 },
}));

const lockAsync = ScreenOrientation.lockAsync as jest.Mock;

function onScreen(os: "ios" | "android", width: number, height: number) {
  Object.defineProperty(Platform, "OS", { value: os, configurable: true });
  jest.spyOn(Dimensions, "get").mockReturnValue({ width, height, scale: 2, fontScale: 1 });
}

afterEach(() => {
  lockAsync.mockClear();
  jest.restoreAllMocks();
});

test("an Android phone is locked to portrait", () => {
  onScreen("android", 412, 915);
  lockPhonePortrait();
  expect(lockAsync).toHaveBeenCalledWith(ScreenOrientation.OrientationLock.PORTRAIT_UP);
});

test("an Android phone held in landscape is still a phone", () => {
  onScreen("android", 915, 412);
  lockPhonePortrait();
  expect(lockAsync).toHaveBeenCalled();
});

test("an Android tablet is not locked", () => {
  onScreen("android", 800, 1280);
  lockPhonePortrait();
  expect(lockAsync).not.toHaveBeenCalled();
});

test("iOS is never locked at runtime (the Info.plist decides)", () => {
  onScreen("ios", 390, 844);
  lockPhonePortrait();
  expect(lockAsync).not.toHaveBeenCalled();
});
