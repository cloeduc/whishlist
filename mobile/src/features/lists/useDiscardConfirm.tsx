import { useCallback, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { ConfirmDialog } from "@/ui/ConfirmDialog";

/**
 * « Abandonner les modifications ? » before leaving unsaved input (029, FR-016): `ask(leave)` opens the
 * dialog, and `leave` runs only on « Abandonner »; `dialog` is rendered by the caller.
 */
export function useDiscardConfirm(): { ask: (leave: () => void) => void; dialog: ReactNode } {
  const { t } = useTranslation("mobile");
  const pending = useRef<(() => void) | null>(null);
  const [asking, setAsking] = useState(false);
  const ask = useCallback((leave: () => void) => {
    pending.current = leave;
    setAsking(true);
  }, []);
  const dialog = (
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
        const leave = pending.current;
        pending.current = null;
        setAsking(false);
        leave?.();
      }}
    />
  );
  return { ask, dialog };
}
