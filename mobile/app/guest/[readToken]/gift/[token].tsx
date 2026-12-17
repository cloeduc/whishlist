import { useLocalSearchParams } from "expo-router";

import { GiftScreen } from "@/features/group-gift/GiftScreen";
import { useSharedGuestList } from "@/features/guest/GuestListContext";

/**
 * A group gift opened from its list's guest view (029): the same screen as a received link, inside the guest
 * view so that on a tablet in landscape it opens next to the list. Only the gift's token reaches its calls,
 * never the list's (028, FR-014).
 */
export default function GuestGroupGiftRoute() {
  const { readToken, token } = useLocalSearchParams<{ readToken: string; token: string }>();
  const shared = useSharedGuestList();
  return <GiftScreen token={token} onChanged={shared?.reload} backFallback={`/guest/${readToken}`} />;
}
