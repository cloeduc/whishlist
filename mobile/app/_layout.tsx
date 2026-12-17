import { Stack, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { I18nextProvider } from "react-i18next";

import { configureClient } from "@/api/client";
import { restore, useSession } from "@/auth/session";
import { startOfflineEngine } from "@/data/store";
import { syncNow } from "@/offline/sync";
import { i18n } from "@/i18n";
import { lockPhonePortrait } from "@/layout/orientation";
import { sidebarMode, sidebarRoot } from "@/layout/sidebar";
import { useWindowLayout } from "@/layout/useLayout";
import { watchNetwork } from "@/network";
import { useAppFonts } from "@/theme/fonts";
import { tokens } from "@/theme/tokens";
import { LiveGiftMark } from "@/ui/LiveGiftMark";
import { UpgradeRequired } from "@/features/account/UpgradeRequired";
import { UpdatePrompt } from "@/features/update/UpdatePrompt";
import { RememberLastList, Sidebar } from "@/features/sidebar/Sidebar";
import { WhatsNew } from "@/features/whats-new/WhatsNew";
import { SidebarShell } from "@/ui/SidebarShell";

void SplashScreen.preventAutoHideAsync();
// Android phones stay in portrait, before the first screen is drawn (029).
lockPhonePortrait();

/**
 * Root: font, texts, session restored while the gift is shown (SC-004),
 * then the screens. Each route group redirects based on the session state:
 * (auth) signed out, change-password if the password must change (FR-005), (app) signed in.
 */
export default function RootLayout() {
  const fontsReady = useAppFonts();
  const session = useSession();
  const [upgradeMessage, setUpgradeMessage] = useState<string | null>(null);
  // « Quoi de neuf » (022) goes first: the update prompt (021) waits until it is decided and closed.
  const [whatsNewPending, setWhatsNewPending] = useState(true);

  useEffect(() => {
    configureClient({ onUpgradeRequired: setUpgradeMessage });
    watchNetwork();
    void restore();
  }, []);

  const signedIn = session.status === "signedIn";
  // On each sign-in: the queue kept after a 401 is sent for the same account (T072).
  useEffect(() => {
    if (signedIn) void startOfflineEngine().then(syncNow);
  }, [signedIn]);

  const ready = fontsReady && session.status !== "loading";
  // Tablets: the sidebar around every screen of a signed-in person (029, US5).
  const segments = useSegments();
  const mode = sidebarMode(useWindowLayout(), { signedIn, segments });
  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  return (
    <I18nextProvider i18n={i18n}>
      <StatusBar style="dark" />
      {!ready ? (
        <LiveGiftMark />
      ) : upgradeMessage !== null ? (
        <UpgradeRequired message={upgradeMessage} />
      ) : (
        <>
          <SidebarShell mode={mode} atRoot={sidebarRoot(segments)} sidebar={<Sidebar />}>
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: tokens.colors.background } }} />
          </SidebarShell>
          {signedIn ? <RememberLastList /> : null}
          {/* Above every screen, including one opened from a link (021, 022); one dialog at a time. */}
          <WhatsNew onShownChange={setWhatsNewPending} />
          <UpdatePrompt paused={whatsNewPending} />
        </>
      )}
    </I18nextProvider>
  );
}
