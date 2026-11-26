# Data Model : App mobile adaptée aux tablettes (029)

Aucune donnée nouvelle : pas de table, pas de colonne, pas de champ d'API, rien dans la base locale de l'app ni dans la file hors ligne. La feature n'a que deux états d'interface, recalculés à chaque rendu et jamais enregistrés.

## Layout (calculé, `mobile/src/layout/layout.ts`)

Entrée : `{ width, height, fontScale }` de la **fenêtre** de l'app.

| Champ | Type | Règle |
|-------|------|-------|
| `kind` | `"phone" \| "tablet"` | `tablet` si `width ≥ 600` |
| `split` | `boolean` | `kind === "tablet"` et `width ≥ 960` et `width > height` |
| `margin` | `number` | 16 en `phone`, 24 en `tablet` |
| `columns` | `1..4` | 1 en `phone` ; sinon `clamp(floor((utile + 16) / (300 × max(1, fontScale) + 16)), 1, 4)`, `utile = min(width, 1280) − 2 × margin` (ou la largeur du contenu de droite en `split`) |
| `readingWidth(w)` | `number \| undefined` | `form` 448, `account` 512, `content` 768, `wide` 1280 ; `undefined` en `phone` |

Propriétés à tester (jest) : seuils exacts (599 / 600, 959 / 960, carré `width === height` → pas de `split`), plafond à 4 colonnes, `fontScale` 2 divise les colonnes, jamais 0 colonne.

## Appareil (calculé au lancement, Android seulement)

`isPhoneScreen = min(screen.width, screen.height) < 600` (dimensions de l'**écran**, pas de la fenêtre) → verrouillage portrait (research R1). Jamais recalculé ensuite.

## SplitSelection (état de layout, en mémoire)

Tenu par `lists/[listId]/_layout.tsx` et `guest/[readToken]/_layout.tsx`, partagé par contexte avec le panneau gauche et l'écran de droite.

| Champ | Type | Rôle |
|-------|------|------|
| `activeId` | `string \| null` | idée affichée à droite (lue de la route active), mise en évidence à gauche |
| `dirty` | `boolean` | un formulaire de droite a une saisie non enregistrée (`ItemForm`, réservation, participation) |
| `pendingId` | `string \| null` | idée touchée à gauche en attente de confirmation (FR-016) |

Transitions :

- toucher une idée, `dirty = false` → `router.replace` vers l'idée, `activeId` suit la route ;
- toucher une idée, `dirty = true` → `pendingId` posé, `ConfirmDialog` ; « Abandonner » → `replace` puis `dirty = false` ; « Continuer » → `pendingId = null` ;
- enregistrer, archiver, supprimer, transférer → l'écran de droite revient à `index` (état vide en `split`), `dirty = false` ;
- `split` devient faux (rotation, fenêtre réduite) → rien ne change dans l'état, seul le panneau disparaît.
