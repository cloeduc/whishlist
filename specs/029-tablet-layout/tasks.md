---

description: "Tasks for feature 029: app mobile adaptée aux tablettes"
---

# Tasks: App mobile adaptée aux tablettes (iPad, Android)

**Input**: Design documents from `specs/029-tablet-layout/`

**Prerequisites**: plan.md, spec.md, research.md (R1–R12), data-model.md, contracts/layout.md, quickstart.md

**Tests**: oui. AGENTS.md demande un test pour chaque règle et cas limite : jest-expo + Testing Library dans `mobile/__tests__/`, et un parcours Maestro par story de l'app (`mobile/.maestro/flows/`, tag `029-us<N>`) ou une ligne « story entière » dans `mobile/.maestro/exclusions.md`. Le site, le serveur et l'API ne changent pas.

**Organization**: une phase par user story, dans l'ordre des priorités (US1 P1, US2 P2, US3 P3, US4 P4). Le lanceur e2e sait reconnaître une tablette dès US1 (il faut jouer `029-us1` sur un iPad) ; les captures des stores restent en US4.

**Vérifications d'un commit** (« verts » ci-dessous) : `npm --prefix mobile run lint`, `npm --prefix mobile run typecheck`, `npm --prefix mobile test`, et à la racine `npm run lint`, `npm run typecheck`, `npm test` (parité des clés `locales/fr` et `locales/en`, langue du code).

## Un commit par user story (règle du projet)

Chaque phase de user story se termine par une tâche **« Commit de la story »**, la dernière de la phase, avec le label de la story. Règles :

- Les phases Setup et Foundational n'ont pas de commit propre : elles entrent dans le commit de la première story (US1).
- Chaque commit est vert (lint, types, tests). Un test existant à adapter va dans le commit de la story qui rend l'adaptation nécessaire.
- Un fichier modifié par deux stories est commité en deux temps (seulement les changements de la story en cours).
- La phase Polish a son propre commit. Les corrections de la revue lancée par le hook `after_implement` forment un commit à part, `fix: corrections de la revue`, avec `review.md`.
- Message en anglais, préfixé `feat:`, `fix:` ou `chore:`, terminé par `(USn)`.
- Le commit se crée sans demander l'accord, sur la branche `029-tablet-layout` (jamais sur `staging` ni `main`). Seuls le push et le squash sur `main` attendent l'utilisatrice.

## Format: `[ID] [P?] [Story] Description`

- **[P]** : parallélisable (fichiers différents, pas de dépendance sur une tâche non finie)
- **[Story]** : US1 … US4
- Chemins relatifs à la racine du dépôt ; tout le code, les commentaires et les descriptions de tests en anglais.

---

## Phase 1: Setup

**Purpose**: branche, dépendance native, configuration des orientations (research R1)

- [X] T001 Créer la branche `029-tablet-layout` depuis `staging` (`git switch -c 029-tablet-layout staging`) ; `specs/029-tablet-layout/` et la modification locale de `next-env.d.ts` ne bloquent pas (ne pas commiter `next-env.d.ts`, généré)
- [X] T002 Installer `expo-screen-orientation` à la version du SDK 58 avec `npx --prefix mobile expo install expo-screen-orientation` (met à jour `mobile/package.json` et `mobile/package-lock.json`), puis vérifier le lockfile avec `npx npm@10 ci --dry-run --prefix mobile` (la CI est en npm 10) et lancer `npm --prefix mobile run licenses` (régénère `mobile/src/legal/licenses.json`)
- [X] T003 Dans `mobile/app.config.ts` : `orientation: "default"`, `ios.supportsTablet: true`, et dans `ios.infoPlist` `UISupportedInterfaceOrientations: ["UIInterfaceOrientationPortrait"]` et `"UISupportedInterfaceOrientations~ipad": ["UIInterfaceOrientationPortrait", "UIInterfaceOrientationPortraitUpsideDown", "UIInterfaceOrientationLandscapeLeft", "UIInterfaceOrientationLandscapeRight"]` ; pas de `UIRequiresFullScreen`. Mettre à jour le commentaire de `mobile/plugins/optional-hardware.js` (la contrainte « portrait » vient maintenant du verrouillage au lancement, plus de `orientation`)
- [X] T004 Lancer `npx --prefix mobile expo config --type introspect` et vérifier les deux clés de T003 dans l'`Info.plist` résolu. Si `UISupportedInterfaceOrientations` y vaut les quatre orientations (écrasé par `orientation`), créer `mobile/plugins/ipad-orientations.js` (`withInfoPlist`, pose les deux clés en dernier) et l'ajouter à la fin de `plugins` dans `mobile/app.config.ts`

---

## Phase 2: Foundational

**Purpose**: calcul de la mise en page, hook, orientations des fenêtres modales ; utilisés par toutes les stories

**⚠️ CRITICAL**: aucune story ne commence avant la fin de cette phase

- [X] T005 [P] Écrire `mobile/__tests__/layout/layout.test.ts` (doit échouer d'abord) d'après data-model.md : `kind` = `tablet` si `width ≥ 600` (599 → `phone`, 600 → `tablet`) ; `split` = `tablet` et `width ≥ 960` et `width > height` (959 × 600 → non, 960 × 600 → oui, 1024 × 1024 → non) ; `margin` 16 / 24 ; `columns` = 1 en `phone`, sinon `clamp(floor((utile + 16) / (300 × max(1, fontScale) + 16)), 1, 4)` avec `utile = min(width, 1280) − 2 × margin` : 744 → 2, 834 → 2, 1194 → 3, 1376 → 3 (plafond 1280), 683 → 2 ; `fontScale` 2 à 1194 → 1 ; jamais 0 ; `readingWidth` : `form` 448, `account` 512, `content` 768, `wide` 1280, `undefined` en `phone` ; `columnsFor(contentWidth, fontScale)` exporté pour la zone de droite du côte à côte
- [X] T006 [P] Créer `mobile/src/layout/layout.ts` (module pur, sans import React Native) : types `LayoutKind`, `ReadingWidth = "form" | "account" | "content" | "wide"`, `Layout { kind, split, margin, columns, readingWidth(w) }`, fonctions `layoutFor({ width, height, fontScale })` et `columnsFor(contentWidth, fontScale)`, constantes `TABLET_MIN_WIDTH = 600`, `SPLIT_MIN_WIDTH = 960`, `CARD_MIN_WIDTH = 300`, `MAX_COLUMNS = 4`, `WIDE_MAX = 1280`, `SPLIT_PANE_WIDTH = 400` ; T005 passe
- [X] T007 Créer `mobile/src/layout/useLayout.ts` : `useLayout()` = `layoutFor(useWindowDimensions())` mémoïsé sur `width`, `height`, `fontScale` ; c'est le seul accès des écrans et composants à la taille de la fenêtre
- [X] T008 [P] Créer `mobile/src/layout/orientation.ts` : `ALL_ORIENTATIONS` (`["portrait", "portrait-upside-down", "landscape-left", "landscape-right"]`, typé pour `Modal.supportedOrientations`) et `lockPhonePortrait()` : sur Android seulement, si `Math.min(Dimensions.get("screen").width, Dimensions.get("screen").height) < 600`, `ScreenOrientation.lockAsync(OrientationLock.PORTRAIT_UP)` (dimensions de l'**écran**, pas de la fenêtre ; erreurs ignorées) ; sur iOS ne fait rien (Info.plist)
- [X] T009 [P] Écrire `mobile/__tests__/layout/orientation.test.ts` : `lockPhonePortrait` verrouille un écran Android de 412 × 915, ne verrouille pas 800 × 1280, n'appelle rien sur iOS (mock de `expo-screen-orientation` et de `Platform.OS`)
- [X] T010 Ajouter `supportedOrientations={ALL_ORIENTATIONS}` à chaque `Modal` : `mobile/src/ui/ConfirmDialog.tsx` (`ModalCard`), `mobile/src/ui/Select.tsx`, `mobile/src/features/whats-new/WhatsNew.tsx`, `mobile/app/(app)/whats-new.tsx`, `mobile/app/legal/licenses.tsx` (vérifier avec `grep -rn "Modal" mobile/src mobile/app` qu'il n'y en a pas d'autre)
- [X] T011 [P] Écrire `mobile/__tests__/ui/modal-orientations.test.ts` : lit les sources de `mobile/src` et `mobile/app` et échoue si un fichier qui importe `Modal` de `react-native` ne passe pas `supportedOrientations={ALL_ORIENTATIONS}` (garde contre un futur oubli)

**Checkpoint** : `useLayout()` disponible, fenêtres modales sûres en paysage.

---

## Phase 3: User Story 1 - Plein écran sur tablette, sans rien de cassé (Priority: P1) 🎯 MVP

**Goal**: l'app occupe tout l'écran de la tablette dans les quatre orientations, le contenu a une largeur de lecture centrée, une rotation ne perd ni l'écran ni la saisie ; le téléphone reste en portrait.

**Independent Test**: quickstart.md, section US1, sur un simulateur iPad puis un iPhone.

### Tests for User Story 1

- [X] T012 [P] [US1] Écrire `mobile/__tests__/ui/Screen.test.tsx` : avec `useWindowDimensions` simulé, en 390 × 844 le contenu n'a pas de `maxWidth` et une marge de 16 (rendu identique à aujourd'hui) ; en 834 × 1194 `width="form"` → `maxWidth` 448 centré (`alignSelf: "center"`, `width: "100%"`), défaut `content` → 768, `account` → 512, `wide` → 1280, marge 24 ; idem pour `ScreenList`
- [X] T013 [P] [US1] Écrire `mobile/__tests__/screens/rotation.test.tsx` : rendre l'écran « Nouvelle idée » (`mobile/app/(app)/lists/[listId]/items/new.tsx`, avec les helpers existants de `mobile/__tests__/helpers/`) en 834 × 1194, taper un titre et une description, passer les dimensions à 1194 × 834 puis 834 × 1194 (re-render) : les champs gardent leur valeur, l'élément du champ titre est la même instance (pas de remontage), aucun appel `fetch` supplémentaire et la file hors ligne n'a pas changé ; même contrôle sur l'écran de connexion `mobile/app/(auth)/login.tsx`
- [X] T014 [P] [US1] Écrire `mobile/__tests__/layout/app-root.test.ts` : le module `mobile/app/_layout.tsx` appelle `lockPhonePortrait()` à son chargement (mock de `@/layout/orientation`)

### Implementation for User Story 1

- [X] T015 [US1] Appeler `lockPhonePortrait()` au niveau du module dans `mobile/app/_layout.tsx` (à côté de `SplashScreen.preventAutoHideAsync()`, avant le premier rendu)
- [X] T016 [US1] Dans `mobile/src/ui/Screen.tsx` : prop `width?: ReadingWidth` (défaut `"content"`) sur `Screen` et `ScreenList` ; lire `useLayout()` ; `contentContainerStyle` garde le style actuel en `phone` ; en `tablet` `padding` = `layout.margin`, et un `View` intérieur (toujours présent, même en `phone`, pour ne jamais changer l'arbre) reçoit `{ width: "100%", maxWidth: layout.readingWidth(width), alignSelf: "center", gap }` ; le `header` (bandeau hors ligne) suit la même largeur ; T012 passe
- [X] T017 [US1] Dans `mobile/src/ui/ConfirmDialog.tsx`, plafonner la carte de `ModalCard` à 448 de large (centrée) pour qu'elle ne s'étire pas sur tablette
- [X] T018 [P] [US1] Passer `width="form"` aux écrans de formulaire : `mobile/app/(auth)/login.tsx`, `register.tsx`, `forgot-password.tsx`, `mobile/app/change-password.tsx`, `mobile/app/(app)/lists/new.tsx`, `mobile/app/(app)/lists/[listId]/items/new.tsx`, `items/[itemId].tsx`, `items/transfer.tsx`, `mobile/app/guest/[readToken]/reserve.tsx`, `names.tsx`, et les écrans de `mobile/app/links/**` (vérifier si `mobile/src/features/account/AuthLayout.tsx` porte déjà le `Screen` des écrans d'authentification : alors y passer la prop une seule fois)
- [X] T019 [P] [US1] Passer `width="account"` à `mobile/app/(app)/account.tsx` et `mobile/app/(app)/delete-account.tsx` ; laisser le défaut `content` aux pages juridiques (`mobile/src/features/account/LegalScreen.tsx`), nouveautés, Partage et Réglages d'une liste, `mobile/app/(app)/share.tsx`, `mobile/app/(app)/shared/follow.tsx`, `mobile/app/gift/[token].tsx`
- [X] T020 [P] [US1] Vérifier les écrans plein écran hors `Screen` sur tablette : `mobile/src/ui/LiveGiftMark.tsx`, `mobile/src/features/account/UpgradeRequired.tsx`, `mobile/src/features/update/UpdatePrompt.tsx`, `mobile/src/features/whats-new/WhatsNew.tsx`, `mobile/src/features/follow/QrScanner.tsx` : contenu centré, sans largeur fixe d'iPhone, lisible dans les deux orientations ; corriger par `useLayout().readingWidth("content")` dans ces composants de `src/` si besoin
- [X] T021 [US1] Lanceur e2e, détection de la tablette (research R10) : dans `mobile/scripts/e2e/checks.cjs` (ou le module qui choisit l'appareil), exposer `isTablet(device)` : iOS, nom ou type du simulateur (`xcrun simctl list devices --json`) contenant « iPad » ; Android, côté court de `adb shell wm size` converti avec `adb shell wm density` ≥ 600 dp. Dans `mobile/scripts/e2e.mjs`, sur une tablette ne jouer que les parcours tagués `tablet` (`--include-tags tablet`), sur un téléphone les exclure (ajouter `tablet` aux tags exclus) ; ajouter les cas à `mobile/__tests__/e2e/runner.test.ts`
- [X] T022 [US1] Ajouter `"029": "specs/029-tablet-layout/spec.md"` à la table `specs` de `mobile/__tests__/e2e/coverage.test.ts`, et dans `mobile/.maestro/exclusions.md` la ligne `| 029-us4 | Story entière : captures des stores sur tablette | Ce n'est pas un parcours de l'app : les captures se produisent avec store-screenshots.mjs | [029 quickstart, US4](../../specs/029-tablet-layout/quickstart.md#us4--captures-et-parcours) |` (les lignes de US2 et US3 ne sont pas nécessaires : elles auront leurs parcours ; d'ici là le test de couverture échoue sur `029-us2`/`029-us3`, donc ajouter temporairement des lignes « story entière » pour 029-us2 et 029-us3 qui seront retirées par T037 et T056)
- [X] T023 [US1] Écrire `mobile/.maestro/flows/029-us1-tablet-fullscreen.yaml` (`name: 029 US1 — Full screen on a tablet, rotation keeps the input`, tags `029-us1` et `tablet`) : connexion par `subflows/login.yaml`, ouvrir une liste, « Ajouter une idée », saisir un titre et une description, `setOrientation: LANDSCAPE_LEFT`, vérifier le texte des champs, `setOrientation: PORTRAIT`, vérifier encore, ouvrir puis fermer une confirmation après rotation, ouvrir Compte ; les `id:` visés existent (`npm --prefix mobile test` le vérifie)
- [X] T024 [US1] Mettre à jour `mobile/.maestro/README.md` : simulateur iPad pour les parcours `tablet`, `--device` quand plusieurs simulateurs tournent, la suite téléphone exclut `tablet`
- [ ] T025 [US1] Parcours manuel quickstart.md section US1 sur un simulateur iPad (build Debug après `prebuild`, nouvelle dépendance native) et sur l'iPhone « Whishlist e2e » ; jouer `029-us1` sur l'iPad et la suite téléphone sur l'iPhone ; noter les écarts dans `specs/029-tablet-layout/quickstart.md` s'il y en a
- [X] T026 [US1] Commit de la story : vérifications vertes, puis créer le commit `feat: run the app full screen on tablets in every orientation, phones stay portrait (US1)` des fichiers de cette story et des phases 1-2 (avec `specs/029-tablet-layout/` sans `review.md`), sans demander

**Checkpoint** : l'app est native sur tablette ; le téléphone est inchangé.

---

## Phase 4: User Story 2 - Idées sur plusieurs colonnes (Priority: P2)

**Goal**: sur tablette, les idées d'une liste, ses archives et ses réservations, la liste invitée et l'accueil s'affichent en grille.

**Independent Test**: quickstart.md, section US2.

### Tests for User Story 2

- [X] T027 [P] [US2] Écrire `mobile/__tests__/ui/Grid.test.tsx` : en `phone` chaque enfant prend toute la largeur ; en 834 × 1194 deux colonnes (largeur de chaque enfant = `(utile − 16) / 2`), en 1194 × 834 trois ; changer les dimensions ne remonte aucun enfant (un enfant avec un état interne le garde) ; `contentWidth` passé en prop remplace la largeur de la fenêtre (pour la zone de droite du côte à côte)
- [X] T028 [P] [US2] Compléter les tests d'écran existants dans `mobile/__tests__/screens/` (liste, liste invitée, accueil) : en 1194 × 834 les cartes sont dans une `Grid` (`testID` `<écran>.grid`), l'ordre des idées et les titres de catégorie sont inchangés, les filtres de la liste invitée filtrent toujours

### Implementation for User Story 2

- [X] T029 [US2] Créer `mobile/src/ui/Grid.tsx` (research R4) : `Grid({ children, testID, contentWidth? })`, `View` en `flexDirection: "row"`, `flexWrap: "wrap"`, `gap: tokens.space[4]`, chaque enfant enveloppé dans un `View` de largeur calculée par `useLayout().columns` (ou `columnsFor(contentWidth, fontScale)`) ; enveloppes à `key` stable (celle de l'enfant) ; jamais de `FlatList` `numColumns` ; T027 passe
- [X] T030 [US2] `mobile/src/features/items/IdeasAccordion.tsx` : dans chaque catégorie ouverte, les `ItemCard` passent dans une `Grid` (titre et flèches de la catégorie gardent toute la largeur) ; vérifier que `ItemCard` (`mobile/src/features/items/ItemCard.tsx`) n'a pas de largeur fixe et pose son contenu en haut
- [X] T031 [P] [US2] `mobile/app/(app)/lists/[listId]/archives.tsx` et `reservations.tsx` : cartes dans une `Grid` ; les cadeaux communs de l'onglet Réservations restent une carte par cadeau
- [X] T032 [P] [US2] `mobile/app/guest/[readToken]/index.tsx` : `GuestItemCard` dans une `Grid` (`testID="guest.grid"`), filtres au-dessus sur toute la largeur ; `width="wide"` sur le `Screen` ; vérifier `mobile/src/features/guest/GuestItemCard.tsx` (pas de largeur fixe)
- [X] T033 [P] [US2] `mobile/app/(app)/index.tsx` : les cartes de « Mes listes » et des listes suivies dans une `Grid` par section (`testID` `home.grid-mine`, `home.grid-followed`), titres de section sur toute la largeur ; `width="wide"`
- [X] T034 [US2] `mobile/src/features/lists/ListScreen.tsx` : `width="wide"` pour les onglets Idées, Archives, Réservations ; `content` pour Partage et Réglages (prop transmise par l'onglet)
- [X] T035 [US2] Cas limites : liste vide ou une seule idée → largeur `content` centrée (pas de carte étirée) ; texte d'accessibilité très grand → moins de colonnes (déjà dans `columnsFor`) ; image en erreur → la boîte neutre suit la largeur de la carte ; mode surprise inchangé ; ajouter ces cas aux tests de T028
- [X] T036 [US2] Écrire `mobile/.maestro/flows/029-us2-tablet-grid.yaml` (tags `029-us2`, `tablet`) : connexion, accueil (grille visible), ouvrir la liste de démo, vérifier deux cartes sur la même rangée (`assertVisible` des deux), `setOrientation: LANDSCAPE_LEFT`, « Voir comme un invité », grille et filtre de catégorie, « Réserver ce cadeau » depuis une carte jusqu'au formulaire, retour
- [X] T037 [US2] Retirer de `mobile/.maestro/exclusions.md` la ligne temporaire `029-us2` ajoutée par T022
- [ ] T038 [US2] Parcours manuel quickstart.md section US2 (iPad 11", iPad mini, « Pixel Tablet » à la main, texte agrandi, mode avion sur Android) ; jouer `029-us2` sur l'iPad
- [X] T039 [US2] Commit de la story : vérifications vertes, puis `feat: show ideas and lists in a grid on tablets (US2)`, sans demander

**Checkpoint** : parcourir une liste sur tablette se fait en grille ; US1 intacte.

---

## Phase 5: User Story 3 - Liste et détail côte à côte en paysage (Priority: P3)

**Goal**: en paysage (`split`), une idée, l'ajout d'une idée, la réservation, la participation et le cadeau commun s'ouvrent à droite de la liste ; la rotation garde l'écran et la saisie.

**Independent Test**: quickstart.md, section US3.

### Tests for User Story 3

- [X] T040 [P] [US3] Écrire `mobile/__tests__/ui/SplitView.test.tsx` : avec `split` et `showPane`, le panneau (`split.pane`, 400 de large) est à gauche et le contenu (`split.detail`) à droite ; sans `split`, seul le contenu ; passer de l'un à l'autre ne remonte pas le contenu (un `TextInput` enfant garde sa valeur et son instance)
- [X] T041 [P] [US3] Écrire `mobile/__tests__/screens/split-list.test.tsx` : en 1194 × 834 sur `/lists/<id>`, le panneau montre les idées et la droite `list.detail-empty` avec « Ajouter une idée » ; toucher une idée → `router.replace` vers `items/<id>` et la carte porte `item.card.<id>.active` ; modifier le formulaire puis toucher une autre idée → `split.discard-confirm` ; « Continuer la saisie » garde le texte ; « Abandonner » ouvre l'autre idée ; enregistrer → la carte de gauche reflète le nouveau titre et la droite revient à l'état vide ; en 834 × 1194 sur `items/<id>` pas de panneau et le formulaire garde sa saisie ; Archives, Réservations, Partage, Réglages n'ont jamais de panneau
- [X] T042 [P] [US3] Écrire `mobile/__tests__/screens/split-guest.test.tsx` : en 1194 × 834 sur `/guest/<readToken>`, panneau = liste invitée avec filtres, droite = `guest.detail-empty` ; « Réserver ce cadeau » ouvre `reserve` à droite, après l'envoi la carte de gauche passe à « Réservé par vous » ; « Participer » / ouvrir un cadeau commun ouvre `guest/<readToken>/gift/<token>` à droite ; `names` n'a pas de panneau ; `/gift/<token>` (lien reçu) n'a jamais de panneau et ne lit jamais le `readToken`
- [X] T043 [P] [US3] Écrire `mobile/__tests__/features/GiftScreen.test.tsx` en déplaçant les tests existants de l'écran du cadeau commun (s'ils visent `app/gift/[token].tsx`) vers le composant extrait, et vérifier que les deux routes le rendent

### Implementation for User Story 3

- [X] T044 [US3] Ajouter à `locales/fr/mobile.json` et `locales/en/mobile.json` les clés `split.emptyTitle`, `split.emptyBody`, `split.emptyGuestBody`, `split.discardTitle`, `split.discardBody`, `split.discardConfirm`, `split.discardKeep` avec les textes de contracts/layout.md (français au vouvoiement ; `emptyGuestBody` : « Touchez une idée pour la voir ici. » / « Tap an idea to see it here. »)
- [X] T045 [US3] Créer `mobile/src/ui/SplitView.tsx` : `SplitView({ pane, showPane, children })` ; `View` en ligne, premier enfant `showPane && split ? <View testID="split.pane" style={{ width: SPLIT_PANE_WIDTH }}>{pane}</View> : null`, second enfant toujours `<View testID="split.detail" style={{ flex: 1 }}>{children}</View>` (même emplacement, research R5) ; séparateur `tokens` entre les deux ; `SafeAreaView` : bords gauche pour le panneau, droit pour le contenu ; T040 passe
- [X] T046 [US3] Créer `mobile/src/features/lists/SplitSelection.tsx` : contexte `{ activeId, setDirty(dirty), select(id, open) }` d'après data-model.md (`activeId`, `dirty`, `pendingId`) ; `select` appelle `open()` si `dirty` est faux, sinon pose `pendingId` et rend `ConfirmDialog` (`testID="split.discard-confirm"`, textes `mobile:split.discard*`, `destructive`) ; « Abandonner » → `open()` puis `dirty = false` ; `useSplitSelection()` renvoie un objet neutre hors du contexte (téléphone, portrait : `select` ouvre directement)
- [X] T047 [US3] `mobile/src/features/items/ItemForm.tsx` : prop `onDirtyChange?(dirty: boolean)` appelée quand le brouillon diffère ou redevient égal à `initial` ; `items/[itemId].tsx` et `items/new.tsx` la branchent sur `useSplitSelection().setDirty`, et remettent `dirty = false` après enregistrement ou suppression
- [X] T048 [US3] Extraire le contenu de l'onglet Idées de `mobile/app/(app)/lists/[listId]/index.tsx` dans `mobile/src/features/lists/IdeasPane.tsx` (`RejectedAlert`, « Ajouter une idée », `IdeasAccordion`) ; `index.tsx` rend `IdeasPane` dans `ListScreen` hors `split`, et en `split` l'état vide `list.detail-empty` (`Empty` avec `mobile:split.emptyTitle`, `emptyBody` et le bouton `list:addIdea`)
- [X] T049 [US3] `mobile/app/(app)/lists/[listId]/_layout.tsx` : envelopper le `Stack` dans `SplitSelection` puis `SplitView` ; `pane` = en-tête de la liste + `IdeasPane` dans un `Screen` en une colonne (`Grid` avec `contentWidth = SPLIT_PANE_WIDTH`) ; `showPane` vrai si la route active (`useSegments()`) est `index`, `items/[itemId]`, `items/new` ou `items/transfer` ; `activeId` = `itemId` de la route active
- [X] T050 [US3] `mobile/src/features/items/ItemCard.tsx` : en `split`, toucher la carte appelle `useSplitSelection().select(item.id, () => router.replace(...))` au lieu de `router.push` ; la carte active a une bordure épaisse (`tokens`) et le `testID` supplémentaire `item.card.<id>.active` ; `useItemSave` (`mobile/src/features/items/useItemSave.ts`) revient à `/lists/<id>` comme aujourd'hui (l'index montre l'état vide en `split`) ; archiver, transférer, supprimer idem
- [X] T051 [US3] Extraire l'écran du cadeau commun de `mobile/app/gift/[token].tsx` dans `mobile/src/features/group-gift/GiftScreen.tsx` (`GiftScreen({ token })`) ; `mobile/app/gift/[token].tsx` le rend ; créer `mobile/app/guest/[readToken]/gift/[token].tsx` qui le rend aussi (sans passer le `readToken` à ses appels) ; T043 passe
- [X] T052 [US3] Extraire le rendu de la liste invitée de `mobile/app/guest/[readToken]/index.tsx` dans `mobile/src/features/guest/GuestListView.tsx` (en-tête, filtres, `Grid` de `GuestItemCard`), avec l'état de filtre et le `reload` remontés au layout pour être partagés par le panneau et l'écran
- [X] T053 [US3] Créer `mobile/app/guest/[readToken]/_layout.tsx` : `Stack` imbriqué (mêmes adresses, `headerShown: false`), `SplitSelection` et `SplitView` ; `pane` = `GuestListView` en une colonne ; `showPane` pour `index`, `reserve`, `gift/[token]` ; `index.tsx` rend en `split` l'état vide `guest.detail-empty` (`split.emptyTitle`, `split.emptyGuestBody`) ; `names` sans panneau ; vérifier que les liens universels et `+native-intent.tsx` ouvrent toujours `guest/<readToken>` et `reserve`
- [X] T054 [US3] `mobile/src/features/guest/GuestItemCard.tsx` : « Participer » / voir le cadeau commun ouvre `guest/<readToken>/gift/<token>` ; « Réserver ce cadeau » passe par `useSplitSelection().select` en `split` (`replace`) ; carte active encadrée ; `mobile/app/guest/[readToken]/reserve.tsx` : après « Lancer un cadeau commun », `replace` vers `guest/<readToken>/gift/<token>` ; branchement de `setDirty` sur les formulaires de réservation et de participation ; après l'envoi, le `reload` du layout rafraîchit la liste de gauche
- [X] T055 [US3] Écrire `mobile/.maestro/flows/029-us3-tablet-split.yaml` (tags `029-us3`, `tablet`) : `setOrientation: LANDSCAPE_LEFT`, connexion, ouvrir la liste, `list.detail-empty` visible, toucher une idée (`split.detail` montre `item-form.screen`), modifier le titre, toucher une autre idée → `split.discard-confirm`, « Continuer la saisie », `setOrientation: PORTRAIT` (le formulaire garde la saisie, pas de `split.pane`), retour, `setOrientation: LANDSCAPE_LEFT`, « Voir comme un invité », « Réserver ce cadeau » à droite, envoyer, carte « Réservé par vous » à gauche, puis annuler la réservation pour remettre la démo dans son état
- [X] T056 [US3] Retirer de `mobile/.maestro/exclusions.md` la ligne temporaire `029-us3` ajoutée par T022
- [ ] T057 [US3] Parcours manuel quickstart.md section US3 (iPad en paysage, encoche à gauche et à droite pour les bords, lien de cadeau commun reçu) ; jouer `029-us1..3` sur l'iPad et la suite téléphone (inchangée) sur l'iPhone
- [X] T058 [US3] Commit de la story : vérifications vertes, puis `feat: list and detail side by side on tablets in landscape (US3)`, sans demander

**Checkpoint** : côte à côte en paysage ; US1 et US2 intactes ; téléphone inchangé.

---

## Phase 6: User Story 4 - Captures et parcours de test sur tablette (Priority: P4)

**Goal**: captures iPad (App Store) et tablette Android (Google Play) en français et en anglais, par le même procédé que les captures téléphone.

**Independent Test**: quickstart.md, section US4.

- [X] T059 [US4] Écrire `mobile/.maestro/screenshots/store-tablet.yaml` sur le modèle de `store.yaml` : mêmes écrans en portrait (accueil, liste, liste vue en invité, cadeau commun, nouvelle idée), puis `setOrientation: LANDSCAPE_LEFT` et la liste côte à côte avec une idée ouverte
- [X] T060 [US4] `mobile/scripts/store-screenshots.mjs` : option `--form phone|tablet` (défaut `phone`, sortie inchangée) ; en `tablet`, jouer `store-tablet.yaml` ; iOS : fichiers `ipad-NN-name.png` dans `<out>/ios/<locale>/` (simulateur « iPad Pro 13-inch (M4) », 2064 × 2752 ; contrôler la taille et échouer sinon) ; Android : `<out>/android/<locale>/images/tenInchScreenshots/NN-name.png` ; mettre à jour le commentaire d'en-tête (usage)
- [X] T061 [US4] Documenter dans `mobile/.maestro/README.md` (section captures) la commande `--form tablet`, les simulateurs attendus et les tailles acceptées par les stores
- [ ] T062 [US4] Produire les captures (quickstart.md US4) dans `tmp/store-screenshots/` (non versionné) en fr et en en, sur iPad 13" et « Pixel Tablet », et les relire à l'œil (fidélité au design, research R11)
- [X] T063 [US4] Commit de la story : vérifications vertes, puis `chore: store screenshots for iPad and Android tablets (US4)`, sans demander

---

## Phase 7: Polish & Cross-Cutting Concerns

- [ ] T064 [P] Repasser `grep -rn "useWindowDimensions\|Dimensions.get" mobile/src mobile/app` : seuls `mobile/src/layout/useLayout.ts` et `orientation.ts` lisent la taille ; aucun écran n'écrit de largeur en dur (`maxWidth`, `width:` numériques) hors de `mobile/src/ui/`
- [ ] T065 [P] Vérifier sur l'émulateur Android téléphone que l'écran de lancement tenu en paysage passe en portrait sans saut gênant (risque du plan) ; noter le résultat dans `specs/029-tablet-layout/quickstart.md`
- [ ] T066 Mettre à jour le ticket WISH-32 dans Plane (par l'agent `regis`) : état et lien vers la branche, sans changer sa priorité
- [ ] T067 Repasser tout quickstart.md (US1 à US4) sur iPad, « Pixel Tablet » et iPhone ; jouer la suite e2e complète sur l'iPhone et les parcours `tablet` sur l'iPad
- [ ] T068 Commit Polish (s'il y a des changements) : vérifications vertes, puis `chore: tablet layout polish`, sans demander

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)** : T001 d'abord ; T002 avant T008 (dépendance) ; T003 → T004.
- **Foundational (Phase 2)** : après Setup ; bloque toutes les stories.
- **US1 (Phase 3)** : après Foundational. T016 (`Screen`) avant T018–T019 ; T021–T022 avant T023.
- **US2 (Phase 4)** : après US1 (s'appuie sur `Screen` `width` et le lanceur e2e tablette).
- **US3 (Phase 5)** : après US2 (le panneau réutilise `Grid` avec `contentWidth`).
- **US4 (Phase 6)** : après US3 (les captures montrent le côte à côte) ; peut se faire après US2 seulement si US3 est reportée, en retirant l'écran paysage de `store-tablet.yaml`.
- **Polish** : après les stories voulues.

### Within Each User Story

- Tests d'abord (ils échouent), puis composants de `mobile/src/ui/`, puis écrans, puis parcours Maestro, puis parcours manuel, puis commit.
- Dans US3 : T044 (textes) et T045–T046 avant T047–T054 ; T051 avant T053–T054 ; T052 avant T053.

### Parallel Opportunities

- Phase 2 : T005, T006 (après T005), T008, T009, T011 sur des fichiers différents.
- US1 : T012, T013, T014 ensemble ; puis T018, T019, T020 ensemble après T016.
- US2 : T027, T028 ensemble ; T031, T032, T033 ensemble après T029.
- US3 : T040–T043 ensemble ; T051 et T052 en parallèle après T045–T046.

---

## Parallel Example: User Story 2

```bash
# Tests :
Task: "Grid tests in mobile/__tests__/ui/Grid.test.tsx"
Task: "Grid cases in the list, guest list and home screen tests of mobile/__tests__/screens/"

# Après Grid (T029) :
Task: "Archives and reservations in a Grid: mobile/app/(app)/lists/[listId]/archives.tsx, reservations.tsx"
Task: "Guest list in a Grid: mobile/app/guest/[readToken]/index.tsx"
Task: "Home in a Grid: mobile/app/(app)/index.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Setup + Foundational, puis US1 : l'app est native sur tablette, lisible, sans perte à la rotation.
2. **STOP et VALIDER** : quickstart US1 sur iPad et iPhone. À ce stade la version est publiable si on y joint des captures iPad (US4 réduite aux écrans en une colonne).

### Incremental Delivery

1. US1 → plein écran (MVP).
2. US2 → grilles.
3. US3 → côte à côte (peut être reporté, voir la question ouverte de la spec).
4. US4 → captures, avant l'envoi aux stores.

---

## Notes

- Le téléphone ne doit pas changer : chaque story rejoue la suite e2e téléphone avant son commit.
- Pas de `FlatList` `numColumns`, pas de `key` ni de choix de composant qui dépende de la mise en page autour d'un formulaire ou d'un `Stack` (research R8).
- Nouvelle dépendance native : un `prebuild` et un nouveau build de l'app sont nécessaires pour tester (pas de rechargement Metro seul) ; la version de l'app se décide à la sortie (research R12).
