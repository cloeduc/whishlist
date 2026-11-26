import { router } from "expo-router";
import { useTranslation } from "react-i18next";

import { IdeasAccordion } from "@/features/items/IdeasAccordion";
import type { ViewList } from "@/offline/optimistic";
import { Button } from "@/ui/Button";
import { RejectedAlert } from "@/ui/RejectedAlert";

import { useSplitSelection } from "./SplitSelection";

/**
 * Content of the Ideas tab: a refused list, « Ajouter une idée », the categories and their ideas.
 * Shown full screen, or in the left pane side by side on a tablet (029), where `contentWidth` keeps one column.
 */
export function IdeasPane({ list, contentWidth }: { list: ViewList; contentWidth?: number }) {
  const { t } = useTranslation("list");
  const addIdea = useAddIdea(list.id);
  return (
    <>
      {list.rejected ? (
        <RejectedAlert
          seq={list.rejected.seq}
          errorCode={list.rejected.errorCode}
          onFix={() => router.push({ pathname: "/lists/new", params: { retry: String(list.rejected?.seq) } })}
        />
      ) : null}
      <Button testID="list.add-item" title={t("addIdea")} fullWidth onPress={addIdea} />
      <IdeasAccordion list={list} contentWidth={contentWidth} />
    </>
  );
}

/** « Ajouter une idée »: side by side, the form opens on the right in place of an idea already there. */
export function useAddIdea(listId: string): () => void {
  const selection = useSplitSelection();
  return () => {
    const href = `/lists/${listId}/items/new` as const;
    if (selection.split) selection.select("new", () => (selection.activeId ? router.replace(href) : router.push(href)));
    else router.push(href);
  };
}
