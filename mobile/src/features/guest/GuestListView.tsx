import { useGlobalSearchParams } from "expo-router";
import { useMemo } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";

import { BUDGETS, filterAndSortPublicItems, parseBudget } from "../../../../src/domain/filters";

import type { Schemas } from "@/api/client";
import { tokens } from "@/theme/tokens";
import { BackLink } from "@/ui/BackLink";
import { Empty } from "@/ui/Empty";
import { Grid } from "@/ui/Grid";
import { ReadingColumn } from "@/ui/ReadingColumn";
import { OfflineBanner } from "@/ui/OfflineBanner";
import { PillTabs } from "@/ui/PillTabs";
import { Screen, ScrollAnchor } from "@/ui/Screen";
import { Text } from "@/ui/Text";

import { ALL, type GuestListModel } from "./GuestListContext";
import { GuestFollow } from "./GuestFollow";
import { GuestItemCard } from "./GuestItemCard";
import { GuestListHeader } from "./GuestListHeader";

/**
 * A list seen as a guest, like the site's `/l/{readToken}` page: header, « Suivre cette liste », filters by
 * category, « Pour qui ? » and budget, then the ideas in a grid. The guest screen, or the pane next to the
 * detail on a tablet in landscape (029), where `gridWidth` keeps the grid to one column.
 */
export function GuestListView({
  model,
  list,
  fetchedAt,
  gridWidth,
}: {
  model: GuestListModel;
  list: Schemas["PublicList"];
  fetchedAt: string | null;
  gridWidth?: number;
}) {
  const { t } = useTranslation("public");
  // `?item=`: the idea opened from « Mes réservations » (029, FR-029).
  const params = useGlobalSearchParams<{ item?: string }>();
  const { readToken, reload, filters } = model;
  const categories = useMemo(
    () =>
      [...list.categories]
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .filter((category) => list.items.some((item) => item.typeId === category.id)),
    [list],
  );
  const type = categories.some((category) => category.id === filters.type) ? filters.type : ALL;
  const person = list.people.some((entry) => entry.id === filters.who) ? filters.who : null;
  const budget = parseBudget(filters.budgetKey === ALL ? undefined : filters.budgetKey);
  // Same filters and same order as the site's public page: wish level first, then the owner's order.
  const filtered = filterAndSortPublicItems(list.items, person, budget);
  const items = type === ALL ? filtered : filtered.filter((item) => item.typeId === type);
  const narrowed = person !== null || budget !== null;

  return (
    <Screen
      testID="guest.screen"
      header={fetchedAt ? <OfflineBanner fetchedAt={fetchedAt} pendingCount={0} /> : undefined}
      onRefresh={reload}
      width="wide"
    >
      <BackLink />
      <GuestListHeader list={list} />
      <Text size="sm" color={tokens.colors.mutedForeground}>
        {t("intro")}
      </Text>
      <GuestFollow readToken={readToken} subscribed={list.subscribed} isMember={list.isMember} canRename onChanged={reload} />
      {categories.length > 1 ? (
        <PillTabs
          scroll
          tabs={[{ key: ALL, label: t("allList") }, ...categories.map((category) => ({ key: category.id, label: category.label }))]}
          active={type}
          onChange={filters.setType}
        />
      ) : null}
      {list.people.length > 1 ? (
        <View style={{ gap: tokens.space[1] }}>
          <Text size="sm" color={tokens.colors.mutedForeground}>
            {t("who")}
          </Text>
          <PillTabs
            scroll
            tabs={[{ key: ALL, label: t("everyone") }, ...list.people.map((entry) => ({ key: entry.id, label: entry.label }))]}
            active={person ?? ALL}
            onChange={filters.setWho}
          />
        </View>
      ) : null}
      <View style={{ gap: tokens.space[1] }}>
        <Text size="sm" color={tokens.colors.mutedForeground}>
          {t("budget")}
        </Text>
        <PillTabs
          scroll
          tabs={[{ key: ALL, label: t("allPrices") }, ...BUDGETS.map(({ id }) => ({ key: id, label: t(`budgets.${id}`) }))]}
          active={budget ?? ALL}
          onChange={filters.setBudgetKey}
        />
      </View>
      {items.length === 0 ? (
        <ReadingColumn>
          <Empty
            testID="guest.empty"
            title={narrowed ? t("emptyFiltered") : t("emptyList")}
            description={narrowed ? t("emptyHint") : t("emptyListHint")}
          />
        </ReadingColumn>
      ) : (
        <Grid gap={tokens.space[6]} testID="guest.grid" contentWidth={gridWidth}>
          {items.map((item, index) => {
            const card = (
              <GuestItemCard
                key={item.id}
                index={index}
                readToken={readToken}
                list={list}
                item={item}
                onCancelled={reload}
                highlighted={item.id === params.item}
              />
            );
            return item.id === params.item ? <ScrollAnchor key={item.id}>{card}</ScrollAnchor> : card;
          })}
        </Grid>
      )}
    </Screen>
  );
}
