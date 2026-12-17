# Data Model : App mobile adaptée aux tablettes (029)

Aucune donnée nouvelle côté serveur : pas de table, pas de colonne. Mise à jour du 2026-12-02 : une opération d'API en lecture (`GET /me/reservations`, US6) qui expose des données que le site montre déjà, une clé dans la table `meta` de la base locale (dernière liste ouverte) et une réponse gardée dans `snapshot` (hors-ligne). La file hors ligne ne change pas. Les autres états sont des états d'interface, recalculés à chaque rendu.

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

## Zone principale et barre latérale (calculé, `mobile/src/layout/sidebar.ts`, US5)

`sidebarMode(layout, { signedIn, route, detailOpen })` (research R14) :

| Mode | Condition |
|------|-----------|
| `none` | `layout.kind === "phone"`, ou `!signedIn`, ou route hors de `(app)/*`, `guest/*`, `gift/*` |
| `docked` | sinon, `layout.split` (fenêtre ≥ 960 en paysage) et `!detailOpen` |
| `collapsed` | sinon |

`detailOpen` : la route est `lists/[listId]/items/*`, `guest/[readToken]/reserve` ou `guest/[readToken]/gift/[token]`.

`mainWidth` = largeur de la fenêtre − 320 en `docked`, la largeur de la fenêtre sinon. `useLayout()` calcule `kind`, `split`, `columns` et `readingWidth` sur `mainWidth` (contexte `MainWidth` posé par `SidebarShell`), `kind` restant celui de la fenêtre. Barre posée (`docked`), `split` est toujours faux, même si `mainWidth` ≥ 960 (iPad 13", Pixel Tablet) : aucune idée n'est ouverte, le panneau serait vide (corrigé le 2026-12-17).

Propriétés à tester (jest) : téléphone → `none` ; tablette portrait → `collapsed` ; paysage 1194 sans idée → `docked` et `mainWidth` 874 → `split` faux et 2 colonnes ; même paysage avec une idée → `collapsed`, `split` vrai ; non connecté sur `guest/*` → `none` ; `(auth)/*`, `links/*`, `legal/*`, `change-password` → `none`.

## État de la barre (en mémoire, `SidebarShell`)

| Champ | Type | Rôle |
|-------|------|------|
| `overlayOpen` | `boolean` | barre ouverte par-dessus en `collapsed` ; remis à `false` au choix d'un élément, au toucher du voile, au passage en `docked` ou en `none` |
| `pendingHref` | `string \| null` | élément touché pendant une saisie non enregistrée, en attente de `split.discard-confirm` |

Élément mis en évidence : calculé de la route (research R15), jamais enregistré.

## Dernière liste ouverte (base locale, table `meta`)

| Clé | Valeur | Écrite | Effacée |
|-----|--------|--------|---------|
| `lastListRoute` | `/lists/<listId>` ou `/guest/<readToken>` | à l'affichage d'une liste ou d'une liste suivie, sur tablette comme sur téléphone | à la déconnexion ; à la connexion d'un autre compte (`ensureUser`) |

`homeTarget({ lastRoute, lists, subscriptions })` (pur) : `lastRoute` si la liste ou la liste suivie est encore dans `lists` / `subscriptions`, sinon `/lists/<première liste>`, sinon `/guest/<première liste suivie>`, sinon `null` (accueil, état vide).

## Réservation du compte (`GET /me/reservations`, US6)

Schéma : `contracts/api-me-reservations.md`. Ligne de `listMyOffers` (`src/domain/offrir.ts`) plus `itemId`. Gardée dans `snapshot` sous la clé `me/reservations` (dernière réponse), lue hors-ligne.

Ouverture (FR-029) : `groupGift` non nul → `/guest/<listReadToken>/gift/<groupGift.token>` ; sinon `/guest/<listReadToken>?item=<itemId>` ; `listReadToken` vide → rien.
