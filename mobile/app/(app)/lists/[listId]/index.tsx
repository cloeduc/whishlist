import { useTranslation } from "react-i18next";

import { IdeasPane, useAddIdea } from "@/features/lists/IdeasPane";
import { useList } from "@/features/lists/ListContext";
import { ListScreen } from "@/features/lists/ListScreen";
import { useSplitSelection } from "@/features/lists/SplitSelection";
import { Button } from "@/ui/Button";
import { Empty } from "@/ui/Empty";
import { Screen } from "@/ui/Screen";

/** Ideas tab, from `06-liste-idees.png` (FR-012). Side by side (029) the ideas are in the pane: this side waits for one. */
export default function Ideas() {
  const { split } = useSplitSelection();
  if (split) return <DetailEmpty />;
  return <ListScreen tab="idees">{(list) => <IdeasPane list={list} />}</ListScreen>;
}

function DetailEmpty() {
  const { t } = useTranslation(["mobile", "list"]);
  const { listId } = useList();
  const addIdea = useAddIdea(listId);
  return (
    <Screen>
      <Empty testID="list.detail-empty" title={t("mobile:split.emptyTitle")} description={t("mobile:split.emptyBody")}>
        <Button testID="list.detail-empty-add" title={t("list:addIdea")} onPress={addIdea} />
      </Empty>
    </Screen>
  );
}
