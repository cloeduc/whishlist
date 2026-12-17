import { useLocalSearchParams } from "expo-router";

import { GiftScreen } from "@/features/group-gift/GiftScreen";

/** A group gift opened by its own link (028): the gift alone, never its list (the link does not carry it). */
export default function GroupGiftRoute() {
  const { token } = useLocalSearchParams<{ token: string }>();
  return <GiftScreen token={token} />;
}
