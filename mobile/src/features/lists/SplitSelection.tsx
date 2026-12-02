import { router, type Href } from "expo-router";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { ViewStyle } from "react-native";

import { useLayout } from "@/layout/useLayout";
import { tokens } from "@/theme/tokens";
import { useSidebar } from "@/ui/SidebarShell";

import { useDiscardConfirm } from "./useDiscardConfirm";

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
  const { ask, dialog } = useDiscardConfirm();

  const select = useCallback(
    (id: string, open: () => void) => {
      if (id === activeId) return;
      if (!split || !dirty) {
        open();
        return;
      }
      ask(() => {
        setDirtyId(false);
        open();
      });
    },
    [activeId, dirty, split, ask],
  );

  const value = useMemo(() => ({ split, activeId, setDirty, select }), [split, activeId, setDirty, select]);

  return (
    <SplitSelectionContext.Provider value={value}>
      {children}
      {dialog}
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
