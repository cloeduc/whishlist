import { View } from "react-native";

/**
 * Marker for the e2e flows and tests over its whole parent (a card, an entry, a side): it has a size so a
 * flow can see it, and never takes a touch.
 */
export function TestMarker({ testID }: { testID: string }) {
  return <View testID={testID} pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />;
}
