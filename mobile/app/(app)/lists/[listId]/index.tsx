import { useTranslation } from "react-i18next";

import { DetailEmpty } from "@/features/lists/DetailEmpty";
import { IdeasPane, useAddIdea } from "@/features/lists/IdeasPane";
import { useList } from "@/features/lists/ListContext";
import { ListScreen } from "@/features/lists/ListScreen";
import { useSplitSelection } from "@/features/lists/SplitSelection";
import { Button } from "@/ui/Button";
import { usePaneHost } from "@/ui/SplitView";

/**
 * Ideas tab, from `06-liste-idees.png` (FR-012). Inside the list's layout the ideas are drawn by its pane
 * (029), so a rotation never remounts them: this screen only fills the right side while no idea is open.
 */
export default function Ideas() {
  const hosted = usePaneHost();
  const { split } = useSplitSelection();
  if (split) return <IdeasDetailEmpty />;
  if (hosted) return null;
  return <ListScreen tab="idees">{(list) => <IdeasPane list={list} />}</ListScreen>;
}

function IdeasDetailEmpty() {
  const { t } = useTranslation(["mobile", "list"]);
  const { listId } = useList();
  const addIdea = useAddIdea(listId);
  return (
    <DetailEmpty testID="list.detail-empty" description={t("mobile:split.emptyBody")}>
      <Button testID="list.detail-empty-add" title={t("list:addIdea")} onPress={addIdea} />
    </DetailEmpty>
  );
}
