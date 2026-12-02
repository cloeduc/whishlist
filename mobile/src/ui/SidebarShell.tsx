import { PanelLeftIcon } from "lucide-react-native";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, useWindowDimensions, View } from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";

import { mainWidth, SIDEBAR_BAR_HEIGHT, SIDEBAR_WIDTH, type SidebarMode } from "@/layout/sidebar";
import { MainWidth } from "@/layout/useLayout";
import { tokens } from "@/theme/tokens";

import { Button } from "./Button";

type SidebarValue = {
  mode: SidebarMode;
  /** The screen shown is one the sidebar leads to (`sidebarRoot`). */
  atRoot: boolean;
  /** Safe edges the sidebar or its top bar already keeps clear: the screens leave them out. */
  coveredEdges: Edge[];
  /** Closes the sidebar opened over the screens (after choosing an entry). */
  close: () => void;
  /** The screen in the main area reports unsaved input (`SplitSelection`), read before leaving it. */
  setMainDirty: (dirty: boolean) => void;
  isMainDirty: () => boolean;
};

const SidebarContext = createContext<SidebarValue>({
  mode: "none",
  atRoot: false,
  coveredEdges: [],
  close: () => undefined,
  setMainDirty: () => undefined,
  isMainDirty: () => false,
});

const COVERED: Record<SidebarMode, Edge[]> = { none: [], docked: ["left"], collapsed: ["top"] };

export function useSidebar(): SidebarValue {
  return useContext(SidebarContext);
}

/**
 * Sidebar around the root `Stack` on tablets (029, US5, research R13–R14): `docked` puts it on the left
 * and gives the screens the rest of the width (`MainWidth`); `collapsed` adds a top bar whose button opens
 * it over the screens, with a scrim; `none` draws the screens alone. The screens stay at the same place
 * of the tree in every mode, so a change of mode never remounts them nor loses what was typed (FR-004).
 */
export function SidebarShell({
  sidebar,
  mode,
  atRoot = false,
  children,
}: {
  sidebar: ReactNode;
  mode: SidebarMode;
  atRoot?: boolean;
  children: ReactNode;
}) {
  const { t } = useTranslation("mobile");
  const window = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const dirty = useRef(false);
  // A change of mode (rotation, an idea opened or closed) closes the sidebar opened over the screens.
  const [shownMode, setShownMode] = useState(mode);
  if (shownMode !== mode) {
    setShownMode(mode);
    setOpen(false);
  }
  const close = useCallback(() => setOpen(false), []);
  const setMainDirty = useCallback((next: boolean) => {
    dirty.current = next;
  }, []);
  const value = useMemo(
    () => ({ mode, atRoot, coveredEdges: COVERED[mode], close, setMainDirty, isMainDirty: () => dirty.current }),
    [mode, atRoot, close, setMainDirty],
  );
  const frame = { backgroundColor: tokens.colors.background, borderColor: tokens.colors.black };

  return (
    <SidebarContext.Provider value={value}>
      <View style={{ flex: 1, flexDirection: "row" }}>
        {mode === "docked" ? (
          <SafeAreaView edges={["top", "left", "bottom"]} style={[frame, { width: SIDEBAR_WIDTH, borderRightWidth: tokens.borderWidth }]}>
            {sidebar}
          </SafeAreaView>
        ) : null}
        <View style={{ flex: 1 }}>
          {mode === "collapsed" ? (
            <SafeAreaView edges={["top", "left", "right"]} style={[frame, { borderBottomWidth: tokens.borderWidth }]}>
              <View style={{ height: SIDEBAR_BAR_HEIGHT, flexDirection: "row", alignItems: "center", paddingHorizontal: tokens.space[2] }}>
                <Button
                  testID="sidebar.open"
                  size="icon"
                  variant="ghost"
                  icon={<PanelLeftIcon size={20} color={tokens.colors.black} />}
                  accessibilityLabel={t("sidebar.open")}
                  onPress={() => setOpen(true)}
                />
              </View>
            </SafeAreaView>
          ) : null}
          <MainWidth.Provider value={mode === "docked" ? mainWidth(window, mode) : undefined}>
            <View style={{ flex: 1 }}>{children}</View>
          </MainWidth.Provider>
        </View>
        {mode === "collapsed" && open ? (
          <View accessibilityViewIsModal style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, flexDirection: "row" }}>
            <SafeAreaView edges={["top", "left", "bottom"]} style={[frame, { width: SIDEBAR_WIDTH, borderRightWidth: tokens.borderWidth }]}>
              {sidebar}
            </SafeAreaView>
            <Pressable
              testID="sidebar.scrim"
              accessibilityRole="button"
              accessibilityLabel={t("sidebar.close")}
              onPress={close}
              style={{ flex: 1, backgroundColor: tokens.scrim }}
            />
          </View>
        ) : null}
      </View>
    </SidebarContext.Provider>
  );
}
