# Contrat de mise en page de l'app (029)

Contrat d'interface de l'app mobile : ce que chaque écran affiche selon la mise en page (data-model.md), les adresses, et les `testID` que visent les parcours Maestro. Seule l'US6 ajoute une route d'API, en lecture : `contracts/api-me-reservations.md`.

## Orientations

| Appareil | iOS | Android |
|----------|-----|---------|
| Téléphone | portrait (Info.plist `UISupportedInterfaceOrientations`) | portrait (verrouillé au lancement) |
| Tablette | 4 orientations (`UISupportedInterfaceOrientations~ipad`), multitâche permis | 4 orientations |

## Écrans

| Écran (route) | `phone` | `tablet` | `tablet` + `split` |
|---------------|---------|----------|--------------------|
| Accueil `(app)/index` | une colonne | redirige vers la cible de FR-024 ; état vide si aucune liste (barre repliée) | redirige ; état vide si aucune liste (barre posée) |
| Idées `(app)/lists/[listId]` | une colonne | idées en grille par catégorie | panneau gauche = idées (une colonne) ; droite = état vide `list.detail-empty` |
| Idée `…/items/[itemId]`, `…/items/new`, `…/items/transfer` | plein écran | plein écran, largeur `form` | panneau gauche = idées, carte active mise en évidence ; droite = l'écran |
| Archives, Réservations | une colonne | grille | idem `tablet` (pas de panneau) |
| Partage, Réglages | une colonne | largeur `content` | idem `tablet` |
| Liste invitée `guest/[readToken]` | une colonne | grille, mêmes filtres | panneau gauche = liste (une colonne, filtres) ; droite = état vide `guest.detail-empty` |
| Réserver / participer `guest/[readToken]/reserve` | plein écran | largeur `form` | panneau gauche = liste ; droite = formulaire |
| Cadeau commun depuis la liste `guest/[readToken]/gift/[token]` (nouvelle) | plein écran | largeur `content` | panneau gauche = liste ; droite = cadeau |
| Cadeau commun par lien `gift/[token]` | plein écran | largeur `content` | idem `tablet` (pas de liste : le lien ne la porte pas) |
| Noms `guest/[readToken]/names` | plein écran | largeur `form` | idem `tablet` |
| Connexion, inscription, mot de passe, liens | plein écran | largeur `form` | idem `tablet` |
| Compte, suppression du compte | plein écran | largeur `account` | idem `tablet` |
| Pages juridiques, nouveautés, mise à jour | plein écran | largeur `content` | idem `tablet` |

Toutes les adresses existantes restent valides ; `guest/[readToken]/gift/[token]` est la seule nouvelle, interne à l'app (pas de lien universel).

## Invariants

1. Une rotation ou un redimensionnement ne change ni la route, ni l'historique, ni le contenu d'un champ, ni la file hors ligne (FR-004, FR-005).
2. Le `Stack` d'une liste et celui de la liste invitée restent au même emplacement de l'arbre, panneau présent ou non.
3. Un `Modal` accepte les quatre orientations.
4. En `split`, ouvrir une idée à gauche (bouton « Modifier » de la carte, comme sur téléphone ; « Réserver ce cadeau » ou « Participer » côté invité) remplace l'écran de droite s'il en montre déjà un (pas de pile qui s'allonge) ; avec une saisie non enregistrée, `split.discard-confirm` le demande d'abord.

## `testID` nouveaux

| `testID` | Où |
|----------|----|
| `split.pane` | panneau gauche (liste ou liste invitée) |
| `split.detail` | zone de droite en `split` |
| `split.discard-confirm` | `ConfirmDialog` « Abandonner les modifications ? » |
| `list.detail-empty` / `guest.detail-empty` | état vide de droite |
| `list.detail-empty-add` | « Ajouter une idée » de l'état vide de sa liste |
| `list.item-<itemId>-active` / `guest.item-<index>-active` | repère de la carte ouverte à droite (bordure double), à côté du `testID` actuel de la carte |

## Textes nouveaux (`locales/{fr,en}/mobile.json`, namespace `mobile`)

| Clé | fr | en |
|-----|----|----|
| `split.emptyTitle` | Choisissez une idée | Pick an idea |
| `split.emptyBody` | Elle s'ouvrira ici, à côté de la liste. | It opens here, next to the list. |
| `split.discardTitle` | Abandonner les modifications ? | Discard your changes? |
| `split.discardBody` | Ce que vous avez saisi pour cette idée ne sera pas enregistré. | What you typed for this idea won't be saved. |
| `split.discardConfirm` | Abandonner | Discard |
| `split.discardKeep` | Continuer la saisie | Keep editing |

L'état vide de la liste invitée réutilise `split.emptyTitle` avec un texte sans « Ajouter » ; l'état vide de sa propre liste ajoute le bouton existant `list:addIdea`.

## Barre latérale (US5, mise à jour du 2026-12-02)

Modes : `data-model.md` (« Zone principale et barre latérale »). Toutes les mises en page de la table « Écrans » se calculent sur la zone principale, pas sur la fenêtre.

| Mode | Disposition |
|------|-------------|
| `none` | comme avant la barre |
| `docked` | `[barre 320 | zone principale]` |
| `collapsed` | `[bande de 44 avec sidebar.open] / [zone principale]` ; barre ouverte : 320 en surimpression à gauche, voile sur le reste |

Contenu de la barre, de haut en bas : marque et nom de l'app ; « Mes listes » (`home:mine.title`) et ses listes ; « Listes suivies » et ses listes ; puis, en bas, « Mes réservations », « Compte », « Créer une liste », « Suivre une liste ».

| Élément | Cible (pile remise à zéro) |
|---------|------------------------------|
| une de ses listes | `/lists/<listId>` |
| une liste suivie | `/guest/<readToken>` |
| « Mes réservations » | `/reservations` (nouvelle route, `(app)/reservations`) |
| « Compte » | `/account` |
| « Créer une liste » | push `/lists/new` |
| « Suivre une liste » | push `/shared/follow` |

| Écran | `phone` | `tablet` |
|-------|---------|----------|
| Mes réservations `(app)/reservations` (nouvelle) | aucun bouton n'y mène | largeur `content`, une carte par réservation |
| Compte `(app)/account` | section « Mes réservations » en bas | sans la section (elle est dans la barre) |

Invariants ajoutés :

5. Le `Stack` racine reste au même emplacement de l'arbre quel que soit le mode de la barre ; changer de mode ne remonte aucun écran.
6. L'élément mis en évidence dans la barre se déduit de la route affichée.
7. Toucher un élément de la barre avec une saisie non enregistrée passe par `split.discard-confirm`.

### `testID` nouveaux

| `testID` | Où |
|----------|----|
| `sidebar` | la barre (posée ou ouverte) |
| `sidebar.open` | bouton de la bande du haut |
| `sidebar.scrim` | voile de la barre ouverte par-dessus |
| `sidebar.list-<listId>` / `sidebar.shared-<readToken>` | ligne d'une liste / d'une liste suivie |
| `sidebar.list-<listId>-active` / `sidebar.shared-<readToken>-active` | repère de la ligne choisie |
| `sidebar.reservations`, `sidebar.account`, `sidebar.new-list`, `sidebar.follow` | éléments du bas |
| `reservations.screen`, `reservations.empty`, `reservations.offline` | écran « Mes réservations » |
| `reservations.item-<reservationId>` | une réservation |
| `account.reservations` | section du compte sur téléphone |

### Textes nouveaux (`locales/{fr,en}/mobile.json`)

| Clé | fr | en |
|-----|----|----|
| `sidebar.open` | Afficher les listes | Show lists |
| `sidebar.close` | Masquer les listes | Hide lists |
| `reservations.offline` | Vos réservations s'afficheront au retour de la connexion. | Your reservations will show once you're back online. |

« Mes réservations » et ses textes reprennent `auth:account.offers*` (site) ; « Compte », « Mes listes », « Listes suivies » (`home:followed.title`), « Créer une liste », « Suivre une liste » reprennent les clés de l'accueil et du compte de l'app.
