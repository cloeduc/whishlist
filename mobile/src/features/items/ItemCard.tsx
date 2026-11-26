import { router } from "expo-router";
import { ArchiveIcon } from "lucide-react-native";
import { View } from "react-native";
import { useTranslation } from "react-i18next";

import { patchItem } from "@/data/items";
import { useSplitSelection } from "@/features/lists/SplitSelection";
import type { ViewItem, ViewList } from "@/offline/optimistic";
import { useTheme } from "@/theme/ListTheme";
import { tokens } from "@/theme/tokens";
import { Badge } from "@/ui/Badge";
import { Button } from "@/ui/Button";
import { PendingBadge } from "@/ui/PendingBadge";
import { RejectedAlert } from "@/ui/RejectedAlert";
import { Select } from "@/ui/Select";
import { Shadow } from "@/ui/Shadow";
import { Stars } from "@/ui/Stars";
import { Text } from "@/ui/Text";

import { fixableInForm } from "./draft";

/**
 * An idea in its category, like the `article` of `components/site/ideas-accordion.tsx`:
 * name, description (three lines at most), stars, « qui » and price badges, then Edit, the category choice and Archive, at the end of the row.
 */
export function ItemCard({ list, item }: { list: ViewList; item: ViewItem }) {
  const { t } = useTranslation("list");
  const palette = useTheme();
  const person = list.people.find((entry) => entry.id === item.personId)?.label ?? "";
  const selection = useSplitSelection();
  const active = selection.split && selection.activeId === item.id;
  const edit = () => {
    const href = `/lists/${list.id}/items/${item.id}` as const;
    // Side by side (029): the idea opens on the right; another idea already there is replaced, not stacked.
    if (selection.split) selection.select(item.id, () => (selection.activeId ? router.replace(href) : router.push(href)));
    else router.push(href);
  };
  const categories = [...list.categories].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <View style={{ gap: tokens.space[2] }}>
      <Shadow
        testID={`list.item-${item.id}`}
        // The idea open on the right is framed thicker in the pane (029).
        style={{ backgroundColor: palette.background, padding: tokens.space[3], gap: tokens.space[2], ...(active ? { borderWidth: tokens.borderWidth * 2 } : null) }}
      >
        {/* Marker for the e2e flows: the idea open on the right. */}
        {active ? <View testID={`list.item-${item.id}-active`} /> : null}
        <Text>{item.name}</Text>
        {item.description ? (
          <Text size="sm" color={tokens.colors.mutedForeground} numberOfLines={3} testID="item-card.description">
            {item.description}
          </Text>
        ) : null}
        <Stars value={item.priority} />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: tokens.space[1] }}>
          {person ? <Badge>{person}</Badge> : null}
          {item.priceLabel ? <Badge>{item.priceLabel}</Badge> : null}
          {item.secondHandOk ? <Badge testID="item-card.second-hand">{t("secondHandBadge")}</Badge> : null}
          {item.pending ? <PendingBadge /> : null}
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: tokens.space[2] }}>
          <Button
            title={t("accordion.edit")}
            accessibilityLabel={t("accordion.editAria", { name: item.name })}
            variant="neutral"
            size="sm"
            onPress={edit}
            testID="item-card.edit"
          />
          {categories.length > 1 ? (
            <View style={{ minWidth: 140, flexGrow: 1 }}>
              <Select
                label={t("accordion.moveAria", { name: item.name })}
                value={item.typeId}
                options={categories.map((category) => ({ value: category.id, label: category.label }))}
                onChange={(typeId) => void patchItem(list.id, item.id, { typeId })}
              />
            </View>
          ) : null}
          <Button
            title={t("accordion.archive")}
            icon={<ArchiveIcon size={16} color={tokens.colors.black} />}
            accessibilityLabel={t("accordion.archiveAria", { name: item.name })}
            variant="ghost"
            size="sm"
            onPress={() => void patchItem(list.id, item.id, { archived: true })}
            style={{ marginStart: "auto" }}
            testID="item-card.archive"
          />
        </View>
      </Shadow>
      {item.rejected ? (
        <RejectedAlert seq={item.rejected.seq} errorCode={item.rejected.errorCode} onFix={fixableInForm(item) ? edit : undefined} />
      ) : null}
    </View>
  );
}
