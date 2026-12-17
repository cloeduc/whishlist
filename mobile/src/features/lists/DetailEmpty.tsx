import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { Empty } from "@/ui/Empty";
import { Screen } from "@/ui/Screen";

/** Right side of the side-by-side view while no idea is open (029): the list is in the pane on the left. */
export function DetailEmpty({ testID, description, children }: { testID: string; description: string; children?: ReactNode }) {
  const { t } = useTranslation("mobile");
  return (
    <Screen>
      <Empty testID={testID} title={t("split.emptyTitle")} description={description}>
        {children}
      </Empty>
    </Screen>
  );
}
