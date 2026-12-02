import type { ReactNode } from "react";
import { Pressable, View } from "react-native";

import { tokens } from "@/theme/tokens";

import { Text } from "./Text";

/**
 * Entry of the sidebar (029, US5): an optional picture, a title on two lines at most, a smaller line under
 * it. The entry of the screen shown is framed and filled, with a marker for the e2e flows.
 */
export function SidebarItem({
  title,
  detail,
  media,
  extra,
  active = false,
  disabled = false,
  onPress,
  testID,
}: {
  title: string;
  detail?: string | null;
  media?: ReactNode;
  extra?: ReactNode;
  active?: boolean;
  disabled?: boolean;
  onPress: () => void;
  testID: string;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: tokens.space[3],
        minHeight: 44,
        paddingHorizontal: tokens.space[3],
        paddingVertical: tokens.space[2],
        borderRadius: tokens.radius,
        borderWidth: tokens.borderWidth,
        borderColor: active ? tokens.colors.black : "transparent",
        backgroundColor: active || pressed ? tokens.colors.muted : "transparent",
        opacity: disabled ? 0.5 : 1,
      })}
    >
      {active ? (
        <View testID={`${testID}-active`} pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
      ) : null}
      {media}
      <View style={{ flex: 1, gap: tokens.space[1] }}>
        <Text weight={active ? "heading" : undefined} numberOfLines={2}>
          {title}
        </Text>
        {detail ? (
          <Text size="sm" color={tokens.colors.mutedForeground} numberOfLines={1}>
            {detail}
          </Text>
        ) : null}
        {extra}
      </View>
    </Pressable>
  );
}
