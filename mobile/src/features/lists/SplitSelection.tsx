import { router, type Href } from "expo-router";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { View, type ViewStyle } from "react-native";

import { useLayout } from "@/layout/useLayout";
import { tokens } from "@/theme/tokens";
import { ConfirmDialog } from "@/ui/ConfirmDialog";
import { useSidebar } from "@/ui/SidebarShell";

type SplitSelectionValue = {
  /** True when the list and the detail are side by side. */
  split: boolean;
  /** Idea (or gift) shown on the right, highlighted in the pane. */
  activeId: string | null;
  /** A form on the right reports unsaved input. */
  setDirty: (dirty: boolean) => void;
  /** Opens another idea from the pane; with unsaved input on the right, asks first (029, FR-016). */
  select: (id: string, open: () => void) => void;
};

const neutral: SplitSelectionValue = { split: false, activeId: null, setDirty: () => undefined, select: (_id, open) => open() };

const SplitSelectionContext = createContext<SplitSelectionValue>(neutral);

/** Selection shared by the pane and the screen on the right (data-model.md, SplitSelection). */
export function SplitSelectionProvider({ activeId, children }: { activeId: string | null; children: ReactNode }) {
  const { t } = useTranslation("mobile");
  const { split } = useLayout();
  // Unsaved input belongs to the idea it was typed for: another idea on the right starts clean.
  const [dirtyId, setDirtyId] = useState<string | null | false>(false);
  const dirty = dirtyId !== false && dirtyId === activeId;
  const setDirty = useCallback((next: boolean) => setDirtyId(next ? activeId : false), [activeId]);
  // The sidebar asks too before leaving unsaved input for another list (029, US5).
  const { setMainDirty } = useSidebar();
  useEffect(() => {
    setMainDirty(dirty);
    return () => setMainDirty(false);
  }, [dirty, setMainDirty]);
  const pending = useRef<(() => void) | null>(null);
  const [asking, setAsking] = useState(false);

  const select = useCallback(
    (id: string, open: () => void) => {
      if (id === activeId) return;
      if (!split || !dirty) {
        open();
        return;
      }
      pending.current = open;
      setAsking(true);
    },
    [activeId, dirty, split],
  );

  const value = useMemo(() => ({ split, activeId, setDirty, select }), [split, activeId, setDirty, select]);

  return (
    <SplitSelectionContext.Provider value={value}>
      {children}
      <ConfirmDialog
        visible={asking}
        title={t("split.discardTitle")}
        body={t("split.discardBody")}
        confirmLabel={t("split.discardConfirm")}
        keepLabel={t("split.discardKeep")}
        testID="split.discard-confirm"
        onKeep={() => {
          pending.current = null;
          setAsking(false);
        }}
        onConfirm={() => {
          const open = pending.current;
          pending.current = null;
          setAsking(false);
          setDirtyId(false);
          open?.();
        }}
      />
    </SplitSelectionContext.Provider>
  );
}

/** Outside a provider (phone, portrait screens): opening never asks. */
export function useSplitSelection(): SplitSelectionValue {
  return useContext(SplitSelectionContext);
}

/**
 * Opens an idea, a reservation or a gift from the list. Side by side it opens on the right: pushed when
 * the right side waits for one (so going back, or rotating to portrait, returns to the list), in place of
 * the one already there otherwise, after asking if it has unsaved input (029, FR-016). Elsewhere, pushed.
 */
export function useOpenDetail(): (id: string, href: Href) => void {
  const selection = useSplitSelection();
  return (id, href) => {
    if (!selection.split) {
      router.push(href);
      return;
    }
    selection.select(id, () => (selection.activeId ? router.replace(href) : router.push(href)));
  };
}

/** Frame of the card whose idea is open on the right (029). */
export const activeCardStyle: ViewStyle = { borderWidth: tokens.borderWidth * 2 };

/** Marker for the e2e flows on the card open on the right: it covers the card, so it has a size. */
export function ActiveMarker({ testID }: { testID: string }) {
  return <View testID={testID} pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />;
}
