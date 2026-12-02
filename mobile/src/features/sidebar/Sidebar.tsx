import { router, useGlobalSearchParams, useSegments, type Href } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, View } from "react-native";

import { followedDisplay } from "../../../../src/domain/followed-display";
import { useMyLists } from "@/data/store";
import { useEmailUnverified } from "@/features/account/VerificationBanner";
import { entryRoute, sidebarSelection } from "@/layout/sidebar";
import { setMeta } from "@/offline/snapshot";
import { tokens } from "@/theme/tokens";
import { Badge } from "@/ui/Badge";
import { BrandHeader } from "@/ui/BrandHeader";
import { ConfirmDialog } from "@/ui/ConfirmDialog";
import { ListCover } from "@/ui/ListCover";
import { PendingBadge } from "@/ui/PendingBadge";
import { useSidebar } from "@/ui/SidebarShell";
import { SidebarItem } from "@/ui/SidebarItem";
import { Text } from "@/ui/Text";

/** `meta` key of the last list or followed list shown on a tablet. */
export const LAST_LIST_ROUTE = "lastListRoute";

/**
 * Content of the sidebar on tablets (029, US5, research R15): one's lists and followed lists from the same
 * source as the home screen, then « Mon compte » and the two actions. An entry starts the main area afresh
 * on its screen, after asking if a form there has unsaved input.
 */
export function Sidebar() {
  const { t } = useTranslation(["home", "mobile", "common", "auth"]);
  const { lists, subscriptions } = useMyLists();
  const unverified = useEmailUnverified();
  const segments = useSegments();
  const params = useGlobalSearchParams<{ listId?: string; readToken?: string }>();
  const selected = sidebarSelection(segments, params, subscriptions);
  // The home screen opens on it next time (FR-024); signing out clears the account's `meta`.
  const lastRoute = entryRoute(selected);
  useEffect(() => {
    if (lastRoute) void setMeta(LAST_LIST_ROUTE, lastRoute);
  }, [lastRoute]);
  const { close, isMainDirty } = useSidebar();
  const pending = useRef<(() => void) | null>(null);
  const [asking, setAsking] = useState(false);

  const show = (href: Href) => {
    const leave = () => {
      close();
      if (router.canDismiss()) router.dismissAll();
      router.replace(href);
    };
    if (!isMainDirty()) {
      leave();
      return;
    }
    pending.current = leave;
    setAsking(true);
  };
  const open = (href: Href) => {
    close();
    router.push(href);
  };

  return (
    <View testID="sidebar" style={{ flex: 1 }}>
      <View style={{ padding: tokens.space[4] }}>
        <BrandHeader />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: tokens.space[2], paddingBottom: tokens.space[4], gap: tokens.space[1] }}>
        <SectionTitle>{t("home:mine.title")}</SectionTitle>
        {lists.map((list) => (
          <SidebarItem
            key={list.id}
            testID={`sidebar.list-${list.id}`}
            title={list.title}
            media={<ListCover coverImageUrl={list.coverImageUrl} theme={list.theme} size={32} framed={false} />}
            extra={list.pending ? <PendingBadge /> : null}
            active={selected === `list:${list.id}`}
            onPress={() => show(`/lists/${list.id}`)}
          />
        ))}
        <SectionTitle>{t("home:followed.title")}</SectionTitle>
        {subscriptions.length === 0 ? (
          <Text size="sm" color={tokens.colors.mutedForeground} style={{ paddingHorizontal: tokens.space[3] }}>
            {t("home:followed.empty")}
          </Text>
        ) : null}
        {subscriptions.map((sub) => (
          <SidebarItem
            key={sub.readToken}
            testID={`sidebar.shared-${sub.readToken}`}
            title={followedDisplay(sub).title}
            detail={followedDisplay(sub).person}
            media={<ListCover coverImageUrl={sub.coverImageUrl} theme={sub.theme} size={32} framed={false} />}
            extra={sub.locked ? <Badge>{t("home:followed.lockedBadge")}</Badge> : null}
            active={selected === `shared:${sub.readToken}`}
            onPress={() => show(`/guest/${sub.readToken}` as Href)}
          />
        ))}
      </ScrollView>
      <View style={{ padding: tokens.space[2], gap: tokens.space[1], borderTopWidth: tokens.borderWidth, borderColor: tokens.colors.black }}>
        <SidebarItem
          testID="sidebar.reservations"
          title={t("auth:account.offers")}
          active={selected === "reservations"}
          onPress={() => show("/reservations")}
        />
        <SidebarItem testID="sidebar.account" title={t("common:nav.account")} active={selected === "account"} onPress={() => show("/account")} />
        <SidebarItem testID="sidebar.new-list" title={t("home:mine.newList")} disabled={unverified} onPress={() => open("/lists/new")} />
        <SidebarItem testID="sidebar.follow" title={t("mobile:shared.followButton")} onPress={() => open("/shared/follow")} />
      </View>
      <ConfirmDialog
        visible={asking}
        title={t("mobile:split.discardTitle")}
        body={t("mobile:split.discardBody")}
        confirmLabel={t("mobile:split.discardConfirm")}
        keepLabel={t("mobile:split.discardKeep")}
        testID="split.discard-confirm"
        onKeep={() => {
          pending.current = null;
          setAsking(false);
        }}
        onConfirm={() => {
          const leave = pending.current;
          pending.current = null;
          setAsking(false);
          leave?.();
        }}
      />
    </View>
  );
}

function SectionTitle({ children }: { children: string }) {
  return (
    <Text
      size="sm"
      weight="heading"
      color={tokens.colors.mutedForeground}
      accessibilityRole="header"
      style={{ paddingHorizontal: tokens.space[3], paddingTop: tokens.space[3], paddingBottom: tokens.space[1] }}
    >
      {children}
    </Text>
  );
}
