# Revue de code

## Fichiers relus

```text
72a713b50511457b0848a7b025a34ada7ceeb7ba  app/account/page.tsx
dfa60c18d452b7ab3aa6211a767ba516ee73c38c  app/api/v1/capabilities/route.ts
f46999049631e33492b61dbc29ea26bbd9b595aa  app/api/v1/me/reservations/route.ts
1060d3202f1ec780a3530d0ff016eb9be7d0e01a  locales/en/mobile.json
bf30cf52480d8f5279f5981de8a0aae0966afce4  locales/fr/mobile.json
7ebf8065e6b1a9ca46e3b60a0634ecae35c3d669  mobile/.maestro/flows/029-us1-tablet-fullscreen.yaml
afd97520720ef91c4bc02f797bb7aeea4115cad4  mobile/.maestro/flows/029-us2-tablet-grid.yaml
d4e5fa52cdac927384a2c813c00c4bf7734dab23  mobile/.maestro/flows/029-us3-tablet-split.yaml
5c18946362ac9aba2557a2c8776f640578c1329f  mobile/.maestro/flows/029-us5-tablet-sidebar.yaml
4f3f5c5f66277265640277743d579019205cd2ae  mobile/.maestro/flows/029-us6-my-reservations.yaml
107ac409a1d5eed2af266f9565d45bab340170aa  mobile/.maestro/flows/029-us6-tablet-reservations.yaml
656470d34d8a5f1e3e93d6d446bc6f816c66911f  mobile/.maestro/screenshots/store-tablet.yaml
8f6267eb1edfda561e1e30658bebbc1e5546739d  mobile/.maestro/subflows/back-and-logout.yaml
d9d9df61f2f6b7a2f3e50be007f436c0021225a6  mobile/.maestro/subflows/fill-new-list.yaml
e572f45b81aae9da6f548ddb615041fcbfd9c21b  mobile/.maestro/subflows/login.yaml
9c7c579588725d167fab6c6d08cc0cf18c5c249f  mobile/.maestro/subflows/logout.yaml
c1cdbcbcb2be5be4c621229dada209a2dbb1e838  mobile/__tests__/e2e/coverage.test.ts
8634c45a17d5e1756338354b4127a4dd3212e1ad  mobile/__tests__/e2e/runner.test.ts
97ddd32bb705535f68ee4ad9d37116fb7701927b  mobile/__tests__/e2e/store-form.test.ts
dd5f1a1f303307f18ada479610c8a8226f5a5cfb  mobile/__tests__/e2e/test-ids.test.ts
be153f91adee99ebaef612812440bd6464d1f35b  mobile/__tests__/features/ideas-accordion.test.tsx
1d337d0b76c90d93a0ef0f52b34732d629e8028c  mobile/__tests__/features/my-reservations.test.tsx
0c13e422eaffcee586518893a531ca9172ada88f  mobile/__tests__/features/sidebar.test.tsx
dbe9b81f9a180d657c2bd4b75d83499c70c9a2a8  mobile/__tests__/helpers/subscription.ts
123054b8e71c96051e06db451d966cbba9c49add  mobile/__tests__/helpers/window.ts
7b6f8168ead51c5373c0038f61b3af77cc9b91a5  mobile/__tests__/layout/app-root.test.ts
692aa40e9c909b56de4c78900a4b6bda0bbd7d8d  mobile/__tests__/layout/layout.test.ts
52345df1648576f32434aa5ddf7881821a8a7a67  mobile/__tests__/layout/orientation.test.ts
7492aac2f67f1016ff791c8badef7ee505c54577  mobile/__tests__/layout/sidebar.test.ts
d63b0257039ebc0027c83036d3a811b9a6a5e90b  mobile/__tests__/screens/account.test.tsx
cdf688919c58c3d268871a28b475f8d4028d664e  mobile/__tests__/screens/archives.test.tsx
b0cdc0ee903cadf060757d8217d8b49581bdf7aa  mobile/__tests__/screens/guest-list.test.tsx
1c51a6ab434d1645db896259944076de293fd4d9  mobile/__tests__/screens/guest-reserve.test.tsx
46b74e97b3e5e6c58b96f33e9228219197119057  mobile/__tests__/screens/lists.test.tsx
70ac75a602423f2b7c794f6b4d06c80eb49e7d44  mobile/__tests__/screens/reservations.test.tsx
3a95947dabf7e5bd27fcf2965e9c75c4dd1f166c  mobile/__tests__/screens/rotation.test.tsx
628068b2b22fda98bf601db6ed4dc50249c4c09a  mobile/__tests__/screens/split-guest.test.tsx
8e8b6a4480b3f2b98eb92d03bc4c18818de9d0fa  mobile/__tests__/screens/split-list.test.tsx
f7c0c175653de568b85673486149a1f8a9440da5  mobile/__tests__/setup.ts
38c30a7b6c707f0bc806d6f8065fab0b74d209d6  mobile/__tests__/ui/Grid.test.tsx
f86da31dfd857f33d7ca2118ed5813b46f1453ad  mobile/__tests__/ui/Screen.test.tsx
c621d1047bb0eac14ee6d807dcffe025c3082aea  mobile/__tests__/ui/SidebarShell.test.tsx
9d2ab5d9efb568418496f8d19f2e6a938057c2f2  mobile/__tests__/ui/SplitView.test.tsx
84759f0ee7af1ba3916b74090617a2a1dc8f5863  mobile/__tests__/ui/modal-orientations.test.ts
dfd8b922c6e67ed6f425a23e3a7dcb6c0beac50d  mobile/app.config.ts
a3c3cf15a99ceb2e852866f7f2e9f3defc006f7d  mobile/app/(app)/account.tsx
23f30f685dd028b4175d3d271370b5251645975e  mobile/app/(app)/delete-account.tsx
b6f1bd626666e2bbebd25511686e33e9b368a791  mobile/app/(app)/index.tsx
b88438de829fc871ebf067ce4c900d154bd53298  mobile/app/(app)/lists/[listId]/_layout.tsx
13d0a8e90af7cb778f3caa9f09cbbd162cd3453b  mobile/app/(app)/lists/[listId]/archives.tsx
5d417f0c953e289d49c254ed260847e0f32e17ff  mobile/app/(app)/lists/[listId]/index.tsx
3fedc8712ab290c12e99596ef72bf763853b95ef  mobile/app/(app)/lists/[listId]/items/[itemId].tsx
2fc7346934c5313529527e6707130caeb54fde43  mobile/app/(app)/lists/[listId]/items/new.tsx
b406e2b1cbbdbe10228e38361b17682539b99374  mobile/app/(app)/lists/[listId]/items/transfer.tsx
09a256c68f5e72964bd184e81a827ccd3ae78ce5  mobile/app/(app)/lists/[listId]/reservations.tsx
4b1cf7a680914ba5e58b3976aa7e1ca05de8309d  mobile/app/(app)/lists/new.tsx
0158e00f7dd1f37c5dbabb4f5d1287de80d72902  mobile/app/(app)/reservations.tsx
1a5c0c7fc8320bf8311f66a5c99490f3d3c46216  mobile/app/_layout.tsx
554311717f684a58fd0af0b94b04853005630f4d  mobile/app/gift/[token].tsx
b8455ec19d274dcd16b954564083d569cffe3f12  mobile/app/guest/[readToken]/_layout.tsx
7aafe1206eaecadc2901a45bacfd705b68506628  mobile/app/guest/[readToken]/gift/[token].tsx
7a4bd228e2fba267df549a184592c3b7983a6078  mobile/app/guest/[readToken]/index.tsx
13012b7a605250b0717582567892e4c149bd12ea  mobile/app/guest/[readToken]/names.tsx
fc9b5050a1ad8a45d62a5818300a0353c2d0182e  mobile/app/guest/[readToken]/reserve.tsx
34dbe59fed7ea5b43b1ddd45dedb7f8b365ee52c  mobile/package.json
319ec64c6d46892f0460d2a231afed32b4b683a3  mobile/plugins/optional-hardware.js
cc3f0fa6b46521ced1a6fadc76c858df6605ce80  mobile/scripts/e2e.mjs
12bf06e9d1f429fe12ffcee2553f76b1e0e8cb1c  mobile/scripts/e2e/checks.cjs
42421b7cc3b32e5ba3283b5903ff78c195840546  mobile/scripts/e2e/flows.cjs
e9ab53ca0a497cd3cdbe4ff3faa971f008c03bde  mobile/scripts/e2e/store-form.cjs
f9ae3c6f3daedf5f9cc0dea29146b3580525df3a  mobile/scripts/store-screenshots.mjs
528f871de903ea23cf602bdb662a80034079e6aa  mobile/src/data/reservations.ts
1668cdd44c964581eedf17bdc04bd550d3fd29c0  mobile/src/features/account/AuthLayout.tsx
7ef56651b1a8ae58879154299ddbfa788eb583ab  mobile/src/features/account/MyReservations.tsx
3be37cd85a32f83ce1cb82499aefd915df2ce1cf  mobile/src/features/follow/QrScanner.tsx
ac25596a532df01c10faa97cce870788c2b2b6e1  mobile/src/features/group-gift/GiftScreen.tsx
dd8d472cb2c1acf64f62d7fe0bad74142f6f28a6  mobile/src/features/guest/GuestItemCard.tsx
53619a0dc5363c6b863404b9f715c3ef9d6a3948  mobile/src/features/guest/GuestListContext.tsx
609b7f21422b0603746e42025e6e58256165b372  mobile/src/features/guest/GuestListView.tsx
d714618d195fa1399fd6152a08632af0d038d7aa  mobile/src/features/items/IdeasAccordion.tsx
eac6a8b79dbb04d5718ffa2c74f7f2e8b6408971  mobile/src/features/items/ItemCard.tsx
dc327ac07e3b6584a4c48c3e0f29fdd32c025f13  mobile/src/features/items/ItemForm.tsx
0849d59c82997b79c2f52ecd1e36a3f12acf3df2  mobile/src/features/lists/IdeasPane.tsx
6004e5f5cd944ce5dce27e5b9614838619567a9e  mobile/src/features/lists/ListScreen.tsx
1b13038eb4c493e2ee8b7ac208855f7116de8b9f  mobile/src/features/lists/SplitSelection.tsx
b6ef16651c76dc39183003109294fae332624797  mobile/src/features/lists/detail-route.ts
5fcad563e76a0568a167417083d327753fd839cb  mobile/src/features/lists/useDiscardConfirm.tsx
f24a92792767e8208d6369d131bb1c0ca2621084  mobile/src/features/sidebar/Sidebar.tsx
8d3cf6e288212835de933345b048a81b6e6f5e30  mobile/src/layout/layout.ts
4f7306fea991f5b8adff863ccdeefec674b008b1  mobile/src/layout/orientation.ts
20ea7a34322526451170a86aa4ae62c0c07ae7e0  mobile/src/layout/sidebar.ts
b8f511dfa9f94b40104a4c8de10ed06e62b9ba3a  mobile/src/layout/useLayout.ts
67541b47386f375a09d136fe25a38eaf48eb3cd4  mobile/src/theme/tokens.ts
bd533bd077b4a2ddb4a2b05d65d3398c0a889e40  mobile/src/ui/BackLink.tsx
5aa213f52d57ebe2f9fa901cc09792e1d22e2294  mobile/src/ui/ConfirmDialog.tsx
924c3a21fd38e72c05698ac14824763378da673a  mobile/src/ui/Grid.tsx
0ee82740d4b48f53b01371b8740e6fdf0f7f9174  mobile/src/ui/Screen.tsx
e96a133976c9cff53a01211fcc26914ffffb1830  mobile/src/ui/Select.tsx
e6713658e2345388e4f9152d7a9d13739502e2f0  mobile/src/ui/SidebarItem.tsx
21daaceb37bef5c626f6bc0d38cd293d47167df3  mobile/src/ui/SidebarShell.tsx
e9f4f396929b953b4deaffb17a99375bb21cb76f  mobile/src/ui/SplitView.tsx
82ac2de7b759f735b076b40beaaef17aa4a575ee  mobile/src/ui/TestMarker.tsx
2ab264126c92923f580ff9105a39379ef5f7307e  scripts/create-demo-data.mjs
30593d1fa674d8e0a08547f1cd4c18a003cf54b4  specs/004-mobile-api/contracts/openapi.yaml
a293a9b1d0632e3f5ad027a8c86aee0ec897f6e0  src/domain/offrir.ts
c2bd0cacf9721cd2696fc1f7c46975a13509bae7  src/server/commands/account.ts
000fd2b189ab48f820088f78e29bf0af9b283d26  src/site/group-gift-text.ts
4688a93b28914f8cc5297e261a2f979dab72dbfb  tests/domain/my-reservations.test.ts
```

## Règles métier et tests

- [x] mobile/app/guest/[readToken]/_layout.tsx:52 + mobile/src/features/guest/GuestItemCard.tsx:56 — En côte à côte, « Réserver ce cadeau » / « Participer » fait toujours `router.replace`, même depuis l'état vide : l'index invité sort de la pile, et après une rotation en portrait le retour ou l'envoi quitte la vue invitée (FR-018, US3-7). `split-guest.test.tsx:118` fige ce comportement. Correction : `push` quand `activeId` est nul, `replace` sinon, comme `ItemCard`, avec un test « paysage → réserver → portrait → retour ramène à la liste ».
- [x] mobile/app/(app)/lists/[listId]/index.tsx:14 (et mobile/app/guest/[readToken]/index.tsx:73) — L'index choisit son composant selon la mise en page : passer de portrait à paysage démonte la liste et la remonte dans le panneau (défilement, catégories ouvertes, Select ou confirmation ouverts perdus ; FR-004, US1-2 et 4, R8-1). Correction : garder la même instance de la liste quand le panneau apparaît (ou garder l'état de l'accordéon dans le layout), avec un test de rotation sur l'onglet Idées.
- [x] mobile/app/(app)/lists/[listId]/_layout.tsx:29 — `showPane` ne dépend que de la route : une liste introuvable ou injoignable en paysage montre le panneau et « Choisissez une idée » avec « Ajouter une idée » actif (cas limite « liste vue sans droit … sans panneau »). Correction : panneau et `DetailEmpty` seulement si la liste est chargée et non `missing`, avec le cas dans `split-list.test.tsx`.
- [x] mobile/.maestro/flows/029-us2-tablet-grid.yaml:37-44 — En paysage sur iPad, l'onglet Idées passe en côte à côte (une colonne dans le panneau, catégories refermées) : `assertVisible … rightOf` ne peut pas passer. Correction : vérifier la grille en paysage sur un écran sans panneau (Archives, accueil), ou attendre une colonne dans `split.pane`. *Parcours corrigé, pas encore rejoué (mot de passe de démo nécessaire).*
- [x] specs/029-tablet-layout/spec.md:147 (FR-010), :66 (US2-2), :175 (SC-003) — La spec veut au moins autant de colonnes en paysage qu'en portrait et 6 idées visibles en paysage, alors qu'en paysage sa liste et la liste invitée sont en une colonne dans le panneau. Correction : limiter ces exigences à la tablette sans côte à côte.
- [x] mobile/.maestro/flows/029-us3-tablet-split.yaml:98-107 — Le parcours s'arrête sur le formulaire de réservation : rien n'est envoyé, « Réservé par vous » à gauche et la carte mise à jour après enregistrement ne sont pas vérifiés (US3-3 et 5, T055). Correction : envoyer la réservation, vérifier `guest.cancel-<n>` dans `split.pane`, annuler, et enregistrer l'idée modifiée puis vérifier son nouveau nom à gauche. *Parcours complété, pas encore rejoué (mot de passe de démo nécessaire).*
- [x] mobile/src/features/guest/GuestItemCard.tsx:68 — Les repères `guest.item-<index>-active` et `list.item-<id>-active` (ItemCard.tsx:48) sont des vues de taille nulle : Maestro risque de ne pas les voir (`029-us3` ligne 106). Correction : poser le `testID` sur un élément qui a une taille.
- [x] mobile/src/ui/SplitView.tsx:17 — T045 demande des bords sûrs par côté (gauche pour le panneau, droit pour le contenu) ; l'écran de droite garde l'inset gauche, d'où un vide au milieu en paysage avec l'encoche à gauche. Correction : poser les `edges` par côté, ou corriger la tâche. *Corrigé dans la tâche : le `SafeAreaView` natif de chaque écran ne garde que le recouvrement réel de son cadre, l'écran de droite n'a donc pas d'inset gauche ; T045 reformulée.*
- [x] specs/029-tablet-layout/tasks.md:137 (T043, cochée) — `GiftScreen.test.tsx` n'existe pas et rien ne vérifie que `/gift/<token>` (lien reçu) n'a jamais de panneau ni ne lit le `readToken` (T042). Correction : ajouter le cas à `split-guest.test.tsx` (ou créer le test).
- [x] mobile/src/features/group-gift/GiftScreen.tsx:257 — La garde « Abandonner les modifications ? » du formulaire de participation (FR-016, T054) n'a pas de test. Correction : ajouter le cas à `split-guest.test.tsx`.
- [x] mobile/__tests__/screens/split-list.test.tsx:153 — Non testés : archiver, transférer, supprimer depuis le panneau (US3-3, FR-017), « Nouvelle idée » à droite (US3-4), idée ouverte par lien en paysage (US3-8), idée supprimée ailleurs (cas limite) ; le test d'enregistrement ne vérifie pas le retour à l'état vide. Correction : ajouter ces cas.
- [x] mobile/__tests__/screens/guest-list.test.tsx:406 — « the filters still filter » touche le filtre déjà actif : il ne prouve pas que les filtres filtrent dans la grille (US2-4, T028). Correction : choisir une catégorie et vérifier qu'une carte disparaît de `guest.grid`.
- [x] mobile/__tests__/screens/archives.test.tsx:88 — « empty archives keep a reading width » ne rend jamais l'état vide (US2-7). Correction : ajouter le cas sans archive et vérifier `maxWidth: 768`.
- [x] mobile/__tests__/screens/lists.test.tsx:55 — `home.grid-followed` (FR-011, US2-5) et les cas limites de T035 (mode surprise en grille, image en erreur, texte agrandi sur un écran réel) ne sont pas testés. Correction : ajouter ces cas dans `lists.test.tsx`, `guest-list.test.tsx`, `ideas-accordion.test.tsx`. *Ajoutés : `home.grid-followed`, texte agrandi (moins de colonnes), mode surprise en grille (`reservations.test.tsx`). Image en erreur : sans objet, les cartes de l'app n'affichent pas d'image.*
- [x] mobile/__tests__/screens/rotation.test.tsx:63 — US1-3 cite aussi réservation, participation et message ; seuls « Nouvelle idée » et la connexion sont testés, et « rotation pendant un envoi » (un seul envoi) n'a pas de test. Correction : ajouter ces cas.
- [x] mobile/app.config.ts:80 — FR-001 et FR-002 (`supportsTablet`, orientations iPhone et iPad, pas de `UIRequiresFullScreen`) ne sont vérifiés par aucun test. Correction : les ajouter dans `mobile/__tests__/links/app-config.test.ts`.
- [x] specs/029-tablet-layout/quickstart.md:299 — US3 étapes 2 et 3 disent « Toucher une idée » alors qu'on l'ouvre par « Modifier ». Correction : mettre le quickstart à jour.
- [x] mobile/src/features/sidebar/Sidebar.tsx:38 — La dernière liste ouverte (`lastListRoute`) n'est écrite que quand `<Sidebar />` est monté : en portrait, une liste choisie dans la barre ouverte par-dessus n'est jamais enregistrée (`close()` démonte la barre avant le changement de route), contre FR-024 et T079. Correction : l'écrire depuis un composant toujours monté (un hook `useLastListRoute` dans `SidebarShell` ou `app/_layout.tsx`).
- [x] mobile/__tests__/features/sidebar.test.tsx:91 — Le test « it becomes the home screen's target » vérifie `/lists/a`, la route déjà affichée, et rien ne vérifie l'enregistrement d'une liste choisie barre repliée (FR-024). Correction : ajouter un test où la route change après le toucher, en mode `collapsed`, et vérifier que `lastListRoute` vaut la nouvelle liste.
- [x] mobile/app/(app)/account.tsx:168 — `AccountReservations` ignore `loaded` : en ligne, pendant le premier chargement, la section affiche le message hors ligne, contre le scénario 5 de l'US6. Correction : afficher un état de chargement tant que `loaded` est faux, et le tester dans `my-reservations.test.tsx`.
- [x] mobile/src/data/reservations.ts:34 — Une `ApiError` (401, 403, 500) en ligne est avalée et, sans snapshot, l'écran affiche le message hors ligne (FR-027, scénario 5). Correction : garder l'erreur et l'afficher par `translateError` en ligne, avec un test.
- [x] specs/004-mobile-api/contracts/openapi.yaml:53 — L'entrée 1.12.0 du changelog est insérée au milieu de celle de la 1.11.0 : deux lignes de la 1.11.0 se lisent comme des changements de la 1.12.0 (T088). Correction : déplacer les deux lignes 1.12.0 après la fin de l'entrée 1.11.0.
- [x] tests/domain/my-reservations.test.ts:23 — `createdAt` est calculé avant le `push` : les réservations ont la même date et le test d'ordre (FR-027, T086) ne vérifie pas le tri, plus récente d'abord. Correction : une date par réservation, et attendre `r-bike-alex` avant `r-book`.
- [x] tests/domain/my-reservations.test.ts:111 — Le test du mode surprise (scénario 6, T086) cherche `r-taken`, absent de la fixture, et passe sans le mode surprise. Correction : donner à Alex une réservation sur une liste en mode surprise dont il est propriétaire ou membre, et vérifier qu'elle est rendue.
- [x] specs/029-tablet-layout/quickstart.md:83 — L'état vide de l'US6 propose `sam@example.test`, qui a une réservation faite connecté dans la démo. Correction : nommer un compte sans réservation (par exemple `camille@example.test`, après vérification).
- [x] specs/029-tablet-layout/quickstart.md:61 — Le parcours manuel de l'US5 n'a pas d'étape pour le scénario 8 (liste choisie supprimée, quittée ou plus suivie, FR-025) ni pour le scénario 9 (un lien ouvre une liste ou une idée, son entrée en surbrillance). Correction : ajouter les deux étapes.

## Constitution et sécurité

- [x] mobile/src/features/guest/GuestListContext.tsx:42 — Rien ne remet à zéro le modèle partagé quand le `readToken` change sur la même instance du layout (lien `/guest/B` ouvert sur `/guest/A`) : `checked` reste vrai (un membre n'est plus redirigé vers sa liste), les filtres restent, et la liste A (éventuellement déverrouillée) reste affichée jusqu'à la réponse pour B, avec des liens construits sur B (principe II). Correction : `key={readToken}` sur un composant qui enveloppe `GuestListProvider` dans `mobile/app/guest/[readToken]/_layout.tsx`.

## Duplication

- [x] mobile/src/features/items/ItemCard.tsx:35 — L'ouverture d'un détail en côte à côte (`select` puis `push` ou `replace`) est recopiée dans `IdeasPane.tsx:38` (`useAddIdea`), et une troisième version aux règles différentes est dans `GuestItemCard.tsx:56`. Correction : une seule fonction `open(id, href)` dans `SplitSelection.tsx`, utilisée aux trois endroits.
- [x] mobile/src/features/guest/GuestItemCard.tsx:67 — Le style de la carte active et son repère répètent ceux de `ItemCard.tsx:45-48`, et les deux repères diffèrent déjà. Correction : un seul composant ou une seule aide à côté de `SplitSelection.tsx`.
- [x] mobile/app/guest/[readToken]/_layout.tsx:17 — `currentRoute` refait le calcul de `detailRoute` (`mobile/src/features/lists/detail-route.ts:6`). Correction : une fonction pure commune dans `detail-route.ts`, testée une fois.
- [x] mobile/app/guest/[readToken]/_layout.tsx:56 — La largeur de la grille du panneau (`SPLIT_PANE_WIDTH - 2 * layout.margin`) est recalculée comme dans `mobile/app/(app)/lists/[listId]/_layout.tsx:21`. Correction : un champ dans `Layout` (`mobile/src/layout/layout.ts`) ou fourni par `SplitView`. *Corrigé : champ `paneContentWidth` de `Layout`, lu par les deux layouts.*
- [x] mobile/src/ui/ConfirmDialog.tsx:42 — `maxWidth: 448` répète la largeur `form` de `READING_WIDTHS` (`mobile/src/layout/layout.ts:23`). Correction : `useLayout().readingWidth("form")` ou une constante exportée. *Corrigé : `ReadingColumn width="form"`.*
- [x] mobile/src/features/follow/QrScanner.tsx:20 — La colonne centrée à largeur de lecture est réécrite ici, dans `Column` et `ScreenList` (`mobile/src/ui/Screen.tsx:24`, `:111`) et dans `ReadingColumn` (`mobile/src/ui/Grid.tsx:44`). Correction : un seul `ReadingColumn` avec une prop `width`, utilisé partout. *Corrigé : `mobile/src/ui/ReadingColumn.tsx` (prop `width`), utilisé par `Screen`, `ModalCard`, `QrScanner` et les états vides ; `ScreenList` garde un `maxWidth` dans le style de sa liste, faute de conteneur où poser la colonne.*
- [x] mobile/app/guest/[readToken]/index.tsx:76 — L'état vide de droite répète `DetailEmpty` de `mobile/app/(app)/lists/[listId]/index.tsx:24`. Correction : un seul composant `DetailEmpty` dans `mobile/src/features/lists/`.
- [x] mobile/scripts/store-screenshots.mjs:105 — `defaultDevice` relit les simulateurs et les appareils adb et reconnaît l'iPad avec sa propre regex, alors que `listDevices` (`mobile/scripts/e2e/checks.cjs:65`) le fait déjà avec `formFactor`. Correction : réutiliser `listDevices`, ne garder ici que le contrôle du modèle exact.
- [x] mobile/scripts/e2e/checks.cjs:38 — `TABLET_MIN_DP = 600` répète `TABLET_MIN_WIDTH` (`mobile/src/layout/layout.ts:12`) sans test qui les lie. Correction : un test dans `runner.test.ts` qui les compare, ou une seule source.
- [x] mobile/__tests__/screens/lists.test.tsx:15-23 — Le mock de taille de fenêtre (`mockWindow` + `jest.mock("@/layout/useLayout")`), `cellWidths` et les tailles `PORTRAIT`/`LANDSCAPE` sont recopiés dans 11 fichiers de test. Correction : un helper `mobile/__tests__/helpers/window.ts`.
- [x] mobile/src/features/account/MyReservations.tsx:51 — La ligne de la cagnotte (montant · reste / objectif atteint) recopie la logique de `app/account/page.tsx:196-211`. Correction : la sortir dans une fonction pure de `src/site/` (modèle `src/site/group-gift-text.ts`) utilisée par le site et l'app.
- [x] mobile/src/features/sidebar/Sidebar.tsx:42 — La confirmation avant de perdre une saisie (`pending`, `asking`, `ConfirmDialog` `split.discard*`) copie celle de `SplitSelectionProvider` (`mobile/src/features/lists/SplitSelection.tsx:40-80`). Correction : extraire un hook commun (`useDiscardConfirm()`) utilisé aux deux endroits.
- [x] mobile/src/ui/SidebarItem.tsx:54 — Le marqueur e2e `…-active` refait `ActiveMarker` (`SplitSelection.tsx:109`) et `SideMarker` (`mobile/src/ui/SplitView.tsx:66`). Correction : un seul composant dans `mobile/src/ui/`, réutilisé partout.
- [x] mobile/src/theme/tokens.ts:17 — Le nouveau jeton `tokens.scrim` n'est pas utilisé par `mobile/src/ui/Select.tsx:82`, qui garde la même valeur en dur. Correction : utiliser `tokens.scrim` dans `Select.tsx`.
- [x] mobile/__tests__/features/sidebar.test.tsx:31 — La fixture d'une liste suivie est recopiée ici et dans `lists.test.tsx:56`, alors qu'elle existe dans `guest-list.test.tsx` et `followed-lists.test.tsx`. Correction : une fabrique `subscription(id, extra)` dans `mobile/__tests__/helpers/`.
- [x] mobile/__tests__/screens/lists.test.tsx:76 — `setWindow({ width: 1194, height: 834 })` (aussi l.115, et dans les mocks de `sidebar.test.tsx:26` et `SidebarShell.test.tsx:13`) remet en dur `LANDSCAPE` de `helpers/window.ts:15`. Correction : utiliser `LANDSCAPE`.

## Conventions

- [x] mobile/src/ui/ConfirmDialog.tsx:42 — Largeur `maxWidth: 448` en dur, hors de `tokens.ts` et du module de mise en page (AGENTS.md, `mobile/` : « valeurs de design dans `mobile/src/theme/tokens.ts` »). Correction : la lire du module de mise en page (même point que la duplication). *Corrigé : même point.*
- [x] mobile/src/layout/layout.ts:18 — `GRID_GAP = 16`, `PHONE_MARGIN = 16`, `TABLET_MARGIN = 24` recopient `tokens.space[4]` et `tokens.space[6]`, hors de `tokens.ts` et de son test contre `globals.css`. Correction : les dériver de `tokens.space`. *Corrigé : dérivés de `tokens.space`.*
- [x] mobile/app/guest/[readToken]/_layout.tsx:30 — `useSegments() as string[]` : cast pour faire taire le compilateur (typage strict). Correction : retirer le cast ou accepter `readonly string[]`.
- [x] mobile/src/ui/BackLink.tsx:21 — `fallback as Href` après l'élargissement à `` `/guest/${string}` `` : le compilateur ne vérifie plus la route. Correction : typer `fallback` en `Href` sans `as`.
- [x] mobile/src/ui/SidebarItem.tsx:43 — `minHeight: 44` met en dur la zone tactile, déjà `tokens.touchTarget` (« valeurs de design dans `mobile/src/theme/tokens.ts` »). Correction : `minHeight: tokens.touchTarget`.

## i18n

Aucun point.
