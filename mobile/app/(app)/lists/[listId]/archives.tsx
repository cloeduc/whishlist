import { useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";

import { deleteItem, patchItem } from "@/data/items";
import { ListScreen } from "@/features/lists/ListScreen";
import type { ViewItem } from "@/offline/optimistic";
import { tokens } from "@/theme/tokens";
import { Badge } from "@/ui/Badge";
import { Button } from "@/ui/Button";
import { Card, CardContent } from "@/ui/Card";
import { ConfirmDialog } from "@/ui/ConfirmDialog";
import { Empty } from "@/ui/Empty";
import { Grid } from "@/ui/Grid";
import { ReadingColumn } from "@/ui/ReadingColumn";
import { PendingBadge } from "@/ui/PendingBadge";
import { RejectedAlert } from "@/ui/RejectedAlert";
import { Text } from "@/ui/Text";

/** Archives tab, from `07-liste-archives.png`: put back in the list, delete permanently (FR-013). */
export default function Archives() {
  const { t } = useTranslation("list");
  const [toDelete, setToDelete] = useState<ViewItem | null>(null);
  return (
    <ListScreen tab="archives">
      {(list) => {
        const archived = list.items.filter((item) => item.archived);
        // A reserved idea comes back only when its reservation is cancelled (020); in surprise mode `reservations` is empty.
        const reserved = new Set(list.reservations.map((reservation) => reservation.itemId));
        return (
          <>
            <View style={{ gap: tokens.space[3] }}>
              <Text size="lg" accessibilityRole="header">
                {t("archives.title")}
              </Text>
              <Text color={tokens.colors.mutedForeground}>{t("archives.hint")}</Text>
            </View>
            {archived.length === 0 ? (
              <ReadingColumn>
                <Empty title={t("archives.empty")} description={t("archives.emptyHint")} />
              </ReadingColumn>
            ) : (
              <Grid gap={tokens.space[6]} testID="archives.grid">
                {archived.map((item) => (
                  <View key={item.id} style={{ gap: tokens.space[2] }}>
                    <Card testID={`archives.item-${item.id}`}>
                      <CardContent>
                        <Text weight="heading">{item.name}</Text>
                        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: tokens.space[1] }}>
                          <Badge variant="highlight">{list.categories.find((c) => c.id === item.typeId)?.label ?? ""}</Badge>
                          <Badge>{list.people.find((p) => p.id === item.personId)?.label ?? ""}</Badge>
                          {item.pending ? <PendingBadge /> : null}
                        </View>
                        {reserved.has(item.id) ? (
                          <Text testID="archives.reserved-hint" size="sm" color={tokens.colors.mutedForeground}>
                            {t("archives.reservedHint")}
                          </Text>
                        ) : (
                          <Button testID="archives.restore" title={t("archives.restore")} variant="neutral" onPress={() => void patchItem(list.id, item.id, { archived: false })} />
                        )}
                        <Button testID="archives.delete" title={t("archives.deleteForever")} variant="destructive" onPress={() => setToDelete(item)} />
                      </CardContent>
                    </Card>
                    {item.rejected ? <RejectedAlert seq={item.rejected.seq} errorCode={item.rejected.errorCode} /> : null}
                  </View>
                ))}
              </Grid>
            )}
            <ConfirmDialog
              visible={toDelete !== null}
              title={t("confirm.deleteArchiveTitle")}
              body={t("confirm.deleteArchiveBody", { name: toDelete?.name ?? "" })}
              confirmLabel={t("confirm.deleteArchiveConfirm")}
              keepLabel={t("confirm.deleteArchiveKeep")}
              onKeep={() => setToDelete(null)}
              onConfirm={() => {
                if (toDelete) void deleteItem(list.id, toDelete.id);
                setToDelete(null);
              }}
            />
          </>
        );
      }}
    </ListScreen>
  );
}
