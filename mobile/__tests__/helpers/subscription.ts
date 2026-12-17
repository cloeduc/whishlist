/** A followed list as `GET /lists` returns it (`SubscribedListSummary`), read link `rt-<id>`, owned by Camille. */
export const followedList = (id: string, extra: object = {}) => ({
  id,
  readToken: `rt-${id}`,
  title: "Liste suivie",
  subtitle: null,
  coverImageUrl: null,
  theme: {},
  itemCount: 1,
  readUrl: `https://ohyoushouldnt.example.test/l/rt-${id}`,
  subscribedAt: "2026-11-02T10:00:00.000Z",
  locked: false,
  customTitle: null,
  customOwnerName: null,
  ownerName: "Camille",
  ...extra,
});
