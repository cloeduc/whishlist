import * as ScreenOrientation from "expo-screen-orientation";
import { Dimensions, Platform, type ModalProps } from "react-native";

import { TABLET_MIN_WIDTH } from "./layout";

/** Every `Modal` accepts all orientations: iOS would otherwise only show it in portrait (029, R7). */
export const ALL_ORIENTATIONS: NonNullable<ModalProps["supportedOrientations"]> = [
  "portrait",
  "portrait-upside-down",
  "landscape-left",
  "landscape-right",
];

/**
 * Android phones stay in portrait (029, R1): the manifest cannot say « portrait on phones only ».
 * The device is told by the shorter side of the screen (not the window, which shrinks in multi-window).
 * iOS needs nothing: the Info.plist lists portrait for iPhone and every orientation for iPad.
 */
export function lockPhonePortrait(): void {
  if (Platform.OS !== "android") return;
  const screen = Dimensions.get("screen");
  if (Math.min(screen.width, screen.height) >= TABLET_MIN_WIDTH) return;
  ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => undefined);
}
