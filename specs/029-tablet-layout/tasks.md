---

description: "Tasks for feature 029: app mobile adaptée aux tablettes"
---

# Tasks: App mobile adaptée aux tablettes (iPad, Android)

**Input**: Design documents from `specs/029-tablet-layout/`

**Prerequisites**: plan.md, spec.md, research.md (R1–R19), data-model.md, contracts/layout.md, contracts/api-me-reservations.md, quickstart.md

**Mise à jour du 2026-12-02** : ajout des phases US5 (barre latérale), US6 (« Mes réservations ») et de la reprise de US4 (captures avec la barre), tâches T069 à T108, placées avant la phase Polish. Les tâches T001 à T068 gardent leurs numéros.

**Tests**: oui. AGENTS.md demande un test pour chaque règle et cas limite : jest-expo + Testing Library dans `mobile/__tests__/`, et un parcours Maestro par story de l'app (`mobile/.maestro/flows/`, tag `029-us<N>`) ou une ligne « story entière » dans `mobile/.maestro/exclusions.md`. Le site et la base ne changent pas ; l'US6 ajoute une route d'API en lecture, avec son test de domaine dans `tests/domain/`.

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
- **[Story]** : US1 … US6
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
- [X] T043 [P] [US3] Vérifier que les deux routes rendent l'écran du cadeau commun extrait : les tests existants de `mobile/__tests__/screens/group-gift.test.tsx` restent sur `app/gift/[token].tsx` ; `mobile/__tests__/screens/split-guest.test.tsx` vérifie la route invitée (dans le panneau) et le lien reçu `/gift/<token>` (jamais de panneau, aucun appel avec le `readToken`)

### Implementation for User Story 3

- [X] T044 [US3] Ajouter à `locales/fr/mobile.json` et `locales/en/mobile.json` les clés `split.emptyTitle`, `split.emptyBody`, `split.emptyGuestBody`, `split.discardTitle`, `split.discardBody`, `split.discardConfirm`, `split.discardKeep` avec les textes de contracts/layout.md (français au vouvoiement ; `emptyGuestBody` : « Touchez une idée pour la voir ici. » / « Tap an idea to see it here. »)
- [X] T045 [US3] Créer `mobile/src/ui/SplitView.tsx` : `SplitView({ pane, showPane, children })` ; `View` en ligne, premier enfant `showPane && split ? <View testID="split.pane" style={{ width: SPLIT_PANE_WIDTH }}>{pane}</View> : null`, second enfant toujours `<View testID="split.detail" style={{ flex: 1 }}>{children}</View>` (même emplacement, research R5) ; séparateur `tokens` entre les deux ; bords sûrs laissés à chaque écran (`Screen` et son `SafeAreaView` natif ne gardent que le recouvrement réel de leur propre cadre : le contenu de droite n'a pas d'inset gauche, revue du 2026-12-02) ; T040 passe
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
- [X] T062 [US4] Produire les captures (quickstart.md US4) dans `tmp/store-screenshots/` (non versionné) en fr et en en, sur iPad 13" et « Pixel Tablet », et les relire à l'œil (fidélité au design, research R11)
- [X] T063 [US4] Commit de la story : vérifications vertes, puis `chore: store screenshots for iPad and Android tablets (US4)`, sans demander

---

## Phase 7: User Story 5 - Naviguer entre ses listes par une barre latérale (Priority: P1, ajoutée le 2026-12-02)

**Goal**: sur tablette, une barre latérale (mes listes, listes suivies, « Mes réservations », « Compte », « Créer une liste », « Suivre une liste ») remplace l'accueil ; posée en paysage, repliée derrière un bouton en portrait et quand une idée est ouverte (research R13–R16, data-model « Zone principale et barre latérale »).

**Independent Test**: quickstart.md, section US5. L'entrée « Mes réservations » mène à un écran qui arrive en US6 : tant qu'il n'existe pas, la tâche T077 ne pose pas l'entrée (elle s'ajoute en T096).

### Tests for User Story 5

- [X] T069 [P] [US5] Tests de `mobile/src/layout/sidebar.ts` dans `mobile/__tests__/layout/sidebar.test.ts` : `sidebarMode` (téléphone → `none` ; non connecté sur `guest/*` → `none` ; `(auth)/*`, `links/*`, `legal/*`, `change-password` → `none` ; tablette portrait 834×1194 → `collapsed` ; paysage 1194×834 sans idée → `docked` ; même paysage sur `lists/[listId]/items/[itemId]`, `items/new`, `items/transfer`, `guest/[readToken]/reserve`, `guest/[readToken]/gift/[token]` → `collapsed`) ; `mainWidth` (1194 en `docked` → 874, puis `layoutFor` sur 874 → `split` faux et 2 colonnes ; 1376 → 1056 et 3 colonnes ; `collapsed` → largeur de la fenêtre) ; `homeTarget` (« `lastRoute` si la liste ou la liste suivie est encore dans `lists` / `subscriptions`, sinon `/lists/<première liste>`, sinon `/guest/<première liste suivie>`, sinon `null` » ; `lastRoute` d'une liste supprimée ignorée) ; `sidebarSelection` (route → élément mis en évidence : `lists/[listId]/*` → la liste, `guest/[readToken]/*` → la liste suivie si elle l'est, sinon rien, `reservations`, `account`)
- [X] T070 [P] [US5] Tests de `SidebarShell` dans `mobile/__tests__/ui/SidebarShell.test.tsx` : l'enfant (un champ avec une saisie) garde la même instance et sa valeur en passant `docked` → `collapsed` → barre ouverte → `docked` (dimensions simulées comme dans `mobile/__tests__/screens/rotation.test.tsx`) ; `sidebar.open` ouvre la barre, `sidebar.scrim` la ferme ; passer en `docked` ferme la surimpression ; en `none`, ni barre ni bande ; `useLayout()` d'un enfant reçoit la largeur de la zone principale
- [X] T071 [P] [US5] Tests de la barre dans `mobile/__tests__/features/sidebar.test.tsx` (faux `fetch` de `__tests__/helpers/fetch.ts`, base en mémoire) : sections et lignes d'après `useMyLists` (titres, propriétaire d'une liste suivie par `followedDisplay`), repère `-active` de l'élément de la route, toucher une liste → `dismissAll` puis `replace('/lists/<id>')`, liste suivie → `/guest/<readToken>`, « Compte » → `/account`, « Créer une liste » désactivé sans adresse confirmée et `push('/lists/new')` sinon, « Suivre une liste » → `push('/shared/follow')` ; avec `SplitSelection.dirty`, toucher une liste ouvre `split.discard-confirm` et « Continuer la saisie » ne navigue pas ; hors-ligne, les listes connues s'affichent
- [X] T072 [P] [US5] Adapter `mobile/__tests__/screens/lists.test.tsx` : sur tablette, l'accueil redirige vers `homeTarget` (dernière liste lue dans `meta`, puis première liste, puis première liste suivie) et garde l'état vide sans liste ; sur téléphone, rien ne change ; la déconnexion efface `meta.lastListRoute`

### Implementation for User Story 5

- [X] T073 [US5] Créer `mobile/src/layout/sidebar.ts` (pur, sans import de React Native) : `SIDEBAR_WIDTH = 320`, `SIDEBAR_BAR_HEIGHT = 44`, `type SidebarMode = "none" | "docked" | "collapsed"`, `sidebarMode(layout, { signedIn, segments })` (routes avec barre : `(app)/*`, `guest/*`, `gift/*` ; `detailOpen` : `lists/[listId]/items/*`, `guest/[readToken]/reserve`, `guest/[readToken]/gift/[token]`), `mainWidth(window, mode)`, `homeTarget({ lastRoute, lists, subscriptions })`, `sidebarSelection(segments, params, subscriptions)` ; en-tête de doc qui renvoie à research R14–R16
- [X] T074 [US5] `mobile/src/layout/useLayout.ts` : contexte `MainWidth` (`number | undefined`, exporté avec son provider) ; `useLayout()` calcule `layoutFor` sur `{ width: mainWidth ?? window.width, height, fontScale }`, `kind` restant celui de la fenêtre (une zone de 874 sur un iPad reste `tablet`) ; ajuster `mobile/src/layout/layout.ts` si `layoutFor` doit recevoir `kind` à part
- [X] T075 [US5] Ajouter les clés de `contracts/layout.md` (« Textes nouveaux » de la barre) à `locales/fr/mobile.json` et `locales/en/mobile.json` : `sidebar.open` « Afficher les listes » / « Show lists », `sidebar.close` « Masquer les listes » / « Hide lists »
- [X] T076 [US5] Créer `mobile/src/ui/SidebarShell.tsx` : props `sidebar` (le contenu), `mode`, `children` (le `Stack`) ; `docked` → `[barre 320 | MainWidth.Provider(children)]` en ligne ; `collapsed` → bande de 44 avec le bouton `sidebar.open` (icône et libellé accessible `mobile:sidebar.open`) au-dessus de `children`, barre en `position: absolute` de 320 avec voile `sidebar.scrim` quand elle est ouverte ; `none` → `children` seul ; `children` toujours au même emplacement de l'arbre (research R13, invariant 5) ; état `overlayOpen` remis à `false` au passage en `docked` ou `none`, et exposé par un contexte `useSidebar()` (`close()`) pour que la barre se ferme au choix d'un élément ; marges de sécurité : la barre prend `left` et `top`, la bande prend `top`, sans rien ajouter aux écrans ; couleurs et bordures des tokens de `mobile/src/theme/tokens.ts`, comme les cartes
- [X] T077 [US5] Créer `mobile/src/features/sidebar/Sidebar.tsx` (`testID="sidebar"`) : marque `GiftMark` et nom de l'app en tête ; « Mes listes » (`home:mine.title`) puis ses listes, « Listes suivies » (`home:followed.title`) puis les listes suivies, dans une zone qui défile seule ; en bas, « Compte », « Créer une liste » (`home:mine.newList`, désactivé si `useEmailUnverified()`), « Suivre une liste » ; ligne : `ListCover` en petit, titre sur deux lignes au plus (`numberOfLines={2}`), propriétaire d'une liste suivie (`followedDisplay`), `PendingBadge` comme l'accueil ; `testID` de `contracts/layout.md` (`sidebar.list-<listId>`, `sidebar.shared-<readToken>`, suffixe `-active`, `sidebar.account`, `sidebar.new-list`, `sidebar.follow`) ; navigation de research R15 (`router.dismissAll()` puis `router.replace`, `push` pour les deux actions), `useSidebar().close()` après le choix ; avec `SplitSelection.dirty`, `ConfirmDialog` `split.discard-confirm` (textes `split.discard*` existants) avant de naviguer. Si `SplitSelection` n'est pas accessible hors du layout de la liste, remonter l'état `dirty` dans un contexte posé par `SidebarShell` et le faire écrire par `SplitSelectionProvider`
- [X] T078 [US5] `mobile/app/_layout.tsx` : envelopper le `Stack` racine dans `SidebarShell` avec `<Sidebar />` et `sidebarMode(useLayout de la fenêtre, { signedIn, segments: useSegments() })` ; `WhatsNew` et `UpdatePrompt` restent au-dessus, hors de la barre
- [X] T079 [US5] Dernière liste ouverte : dans `SidebarShell` (ou un petit hook `mobile/src/features/sidebar/useLastListRoute.ts`), écrire `setMeta("lastListRoute", "/lists/<listId>" | "/guest/<readToken>")` quand la route affichée est `lists/[listId]/*` ou une liste suivie `guest/[readToken]/*` ; l'effacer à la déconnexion dans `mobile/src/auth/session.ts` (ajouter `removeMeta` à `mobile/src/offline/snapshot.ts` s'il n'existe pas) ; `ensureUser` vide déjà `meta` pour un autre compte
- [X] T080 [US5] `mobile/app/(app)/index.tsx` : sur `tablet`, dès que les listes sont chargées (ou lues du hors-ligne), `Redirect` vers `homeTarget(...)` s'il n'est pas `null` ; sinon l'accueil actuel (état vide) ; téléphone inchangé ; la `Grid` de l'accueil reste (research R19)
- [X] T081 [US5] Vérifier que les écrans ouverts depuis une liste (réglages, partage, archives, réservations de la liste, idée en portrait), « Créer une liste » et « Suivre une liste » s'ouvrent dans la zone principale et qu'après création ou abonnement la nouvelle liste est mise en évidence ; corriger `mobile/app/(app)/lists/new.tsx` ou `mobile/app/(app)/shared/follow.tsx` seulement s'ils font un `push` au lieu d'un `replace` vers la liste créée
- [X] T082 [US5] Parcours Maestro `mobile/.maestro/flows/029-us5-tablet-sidebar.yaml` (tags `029-us5`, `tablet`) : connexion, `sidebar` visible en paysage avec la liste choisie (`sidebar.list-demo-list-active`), toucher la liste suivie puis « Compte », ouvrir une idée (la barre se replie, `sidebar.open` visible), `setOrientation: PORTRAIT`, `sidebar.open` → choisir une liste → la barre se ferme, retour en paysage
- [X] T083 [US5] Retoucher `mobile/.maestro/flows/029-us2-tablet-grid.yaml` (research R19) : ne plus attendre `home.grid-mine` sur iPad, vérifier la grille de la liste choisie par la barre ; et `029-us3-tablet-split.yaml` si l'état vide `list.detail-empty` y est attendu avec un compte connecté (il ne s'affiche plus que sans barre)
- [ ] T084 [US5] *(2026-12-02 : portrait vérifié sur l'iPad 11" — barre repliée, barre ouverte par-dessus, bords et « Retour » corrigés ; paysage, iPad mini, iPhone et parcours Maestro restent à jouer : pas d'app Simulateur sur la machine pour tourner l'iPad, mot de passe de démo nécessaire.)* Parcours manuel quickstart.md US5 sur l'iPad 11" (portrait et paysage), l'iPad mini et l'iPhone ; relire la barre à l'œil (fidélité au design, research R11) ; jouer `029-us1..3` et `029-us5` sur l'iPad et la suite téléphone sur l'iPhone
- [X] T085 [US5] Commit de la story : vérifications vertes, puis `feat: navigate between lists with a sidebar on tablets (US5)`, sans demander

**Checkpoint** : barre latérale sur tablette ; US1 à US3 intactes ; téléphone inchangé.

---

## Phase 8: User Story 6 - Retrouver ses réservations dans l'app (Priority: P3, ajoutée le 2026-12-02)

**Goal**: « Mes réservations » du compte du site dans l'app : entrée de la barre sur tablette, section du compte sur téléphone, par `GET /me/reservations` (research R17–R18, `contracts/api-me-reservations.md`).

**Independent Test**: quickstart.md, section US6.

### Tests for User Story 6

- [X] T086 [P] [US6] Test de domaine `tests/domain/my-reservations.test.ts` (base temporaire par `withStore`, `closeStore()` avant de supprimer le dossier) pour `listMyReservations(ctx)` : sans compte → erreur ; compte inactif → refus d'`activeUser` ; ne rend que les réservations dont `userId` est le compte (pas celles d'un autre compte sur la même liste, pas celles faites sans connexion) ; ordre identique à `listMyOffers` ; `itemId` présent ; participation à un cadeau commun avec `groupGift.token`, `status`, `amountCents` (sa part) et `remainingCents` ; prix formaté selon la langue du contexte ; liste dont il ne reste rien → `listReadToken` vide ; mode « Ne pas voir les cadeaux réservés » (020) sur une liste du compte : rien d'autre que ses propres réservations
- [X] T087 [P] [US6] Tests de l'app dans `mobile/__tests__/features/my-reservations.test.tsx` : lignes (nom de l'idée, liste, prix, type, `auth:account.offeredAs`, marque `auth:account.offersGroupGift`, `offersAmount`, `offersRemaining` ou `offersGoalReached`), état vide (`auth:account.offersEmpty`), hors-ligne avec un `snapshot` → dernière réponse et bannière, sans `snapshot` → `reservations.offline` ; toucher une réservation → `/guest/<readToken>?item=<itemId>`, un cadeau commun → `/guest/<readToken>/gift/<token>`, `listReadToken` vide → rien ; adapter `mobile/__tests__/screens/account.test.tsx` (section `account.reservations` sur téléphone, absente sur tablette) et `mobile/__tests__/screens/guest-list.test.tsx` (`?item=` met la carte en évidence)

### Implementation for User Story 6

- [X] T088 [US6] Ajouter `/me/reservations` et le schéma `MyReservation` de `contracts/api-me-reservations.md` à `specs/004-mobile-api/contracts/openapi.yaml`, passer `info.version` de 1.11.0 à 1.12.0
- [X] T089 [US6] `src/domain/offrir.ts` : ajouter `itemId: string` à `MyOfferRow` et le remplir dans `listMyOffers` (la page compte du site ne l'affiche pas : sans effet sur elle)
- [X] T090 [US6] `src/server/commands/account.ts` : `listMyReservations(ctx: CommandContext)` → `activeUser`, puis `listMyOffers(doc, user.id, intlLocale(ctx.lang))` (ou le champ de langue du contexte), rend `{ ok: true, data: { reservations } } | { ok: false, error }` ; pas de limite de débit (lecture)
- [X] T091 [US6] Route `app/api/v1/me/reservations/route.ts` sur le modèle de `app/api/v1/me/export/route.ts` : `withApi` → `commandContext` → `listMyReservations` → `apiJson` / `apiError`, `OPTIONS = apiPreflight`, `runtime = "nodejs"` ; vérifier que `tests/domain/api-contract.test.ts` passe
- [X] T092 [US6] `npm --prefix mobile run api:types` (régénère `mobile/src/api/schema.d.ts`, fichier généré)
- [X] T093 [US6] Créer `mobile/src/data/reservations.ts` : `useMyReservations()` lit `GET /me/reservations` par le client existant de `mobile/src/api/`, garde la réponse dans `snapshot` sous la clé `me/reservations` et la relit hors-ligne (même modèle que les autres lectures de `mobile/src/data/`), avec `refresh`
- [X] T094 [US6] Ajouter `reservations.offline` (« Vos réservations s'afficheront au retour de la connexion. » / « Your reservations will show once you're back online. ») à `locales/fr/mobile.json` et `locales/en/mobile.json`
- [X] T095 [US6] Créer `mobile/src/features/account/MyReservations.tsx` : une carte par réservation avec les informations et les textes `auth:account.offers*` du site (`app/account/page.tsx`, section « Mes réservations »), composants de `mobile/src/ui/` (`Card`, `Badge`, `Text`, `Empty`), `testID` `reservations.item-<reservationId>`, `reservations.empty`, `reservations.offline` ; toucher une ligne ouvre la cible de data-model.md (« Réservation du compte ») ; montants par `mobile/src/domain/price` ou le module partagé déjà utilisé par l'app pour les prix
- [X] T096 [US6] Écran `mobile/app/(app)/reservations.tsx` (`testID="reservations.screen"`, `Screen width="content"`, titre `auth:account.offers` et indication `auth:account.offersHint`, tirer pour rafraîchir) ; entrée « Mes réservations » (`sidebar.reservations`) dans `mobile/src/features/sidebar/Sidebar.tsx`, entre les listes suivies et « Compte », et `reservations` dans `sidebarSelection` de `mobile/src/layout/sidebar.ts`
- [X] T097 [US6] `mobile/app/(app)/account.tsx` : section « Mes réservations » (`testID="account.reservations"`) en bas sur `phone` seulement, avec `MyReservations`
- [X] T098 [US6] `mobile/app/guest/[readToken]/index.tsx` : paramètre `item` → faire défiler jusqu'à la carte de l'idée et la mettre en évidence avec le repère de la carte active (`guest.item-<index>-active`) ; sans effet si l'idée n'est plus dans la liste
- [X] T099 [P] [US6] Parcours Maestro `mobile/.maestro/flows/029-us6-my-reservations.yaml` (tag `029-us6`, téléphone) : connexion avec un compte de démo qui a des réservations, Compte → `account.reservations`, une réservation visible, la toucher → la liste invitée ; si la base de démo n'a pas de réservation faite avec un compte, en ajouter une dans `scripts/create-demo-data.mjs` (comptes `@example.test` seulement)
- [X] T100 [P] [US6] Parcours Maestro `mobile/.maestro/flows/029-us6-tablet-reservations.yaml` (tags `029-us6`, `tablet`) : `sidebar.reservations` → `reservations.screen`, toucher une participation à un cadeau commun → l'écran du cadeau
- [ ] T101 [US6] Parcours manuel quickstart.md US6 (comparaison avec la page compte du site, SC-009) sur l'iPad et l'iPhone — non fait : sur le simulateur headless, le menu de développement du build Debug bloque les touchers ; parcours Maestro écrits mais non lancés (pas de DEMO_PASSWORD)
- [X] T102 [US6] Commit de la story : vérifications vertes, puis `feat: show my reservations in the app, in the sidebar on tablets and in the account on phones (US6)`, sans demander

**Checkpoint** : « Mes réservations » sur tablette et téléphone ; l'API passe en 1.12.0 (déployer le site avant l'app).

---

## Phase 9: User Story 4 (reprise) - Captures avec la barre latérale

**Goal**: les captures tablette montrent l'interface finale (research R19).

- [X] T103 [US4] `mobile/.maestro/screenshots/store-tablet.yaml` : en paysage, barre et liste ; liste et idée côte à côte ; « Mes réservations » ; liste vue en invité ; cadeau commun ; en portrait, la liste (barre repliée) et une nouvelle idée
- [X] T104 [US4] Mettre à jour la section captures de `mobile/.maestro/README.md` (écrans des captures tablette) et `mobile/.maestro/exclusions.md` si la ligne US4 nomme les écrans
- [X] T105 [US4] Refaire les captures (quickstart.md US4) dans `tmp/store-screenshots/`, en fr et en en, sur iPad 13" et « Pixel Tablet », et les relire à l'œil ; elles remplacent celles de T062
- [X] T106 [US4] Commit : vérifications vertes, puis `chore: retake the tablet store screenshots with the sidebar (US4)`, sans demander

---

## Phase 10: Polish & Cross-Cutting Concerns

- [X] T064 [P] Repasser `grep -rn "useWindowDimensions\|Dimensions.get" mobile/src mobile/app` : seuls `mobile/src/layout/useLayout.ts` et `orientation.ts` lisent la taille ; aucun écran n'écrit de largeur en dur (`maxWidth`, `width:` numériques) hors de `mobile/src/ui/`
- [ ] T065 [P] Vérifier sur l'émulateur Android téléphone que l'écran de lancement tenu en paysage passe en portrait sans saut gênant (risque du plan) ; noter le résultat dans `specs/029-tablet-layout/quickstart.md`
- [ ] T066 Mettre à jour le ticket WISH-32 dans Plane (par l'agent `regis`) : état et lien vers la branche, sans changer sa priorité
- [ ] T067 Repasser tout quickstart.md (US1 à US6) sur iPad, « Pixel Tablet » et iPhone ; jouer la suite e2e complète sur l'iPhone et les parcours `tablet` sur l'iPad
- [ ] T107 [P] Repasser le contrôle de T064 avec la barre : seuls `mobile/src/layout/useLayout.ts`, `orientation.ts` et `mobile/src/ui/SidebarShell.tsx` (par `useLayout`) lisent la taille ; aucune largeur en dur dans `mobile/src/features/sidebar/` ni dans les écrans
- [X] T108 Noter dans `README.md` ou la note de sortie que l'app 029 demande l'API 1.12.0 (site déployé avant l'envoi de l'app aux stores) *(Noté dans le quickstart, « Sortie ».)*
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
- **US5 (Phase 7)** : après US3 (la barre se replie pour le côte à côte, lit `SplitSelection`). T073 → T074 → T076 → T077 → T078 ; T079 et T080 après T073 ; T082–T083 après T078.
- **US6 (Phase 8)** : après US5 pour l'entrée de la barre (T096) ; la partie serveur (T086, T088–T091) peut commencer en parallèle de US5. T088 avec T091 (le test de contrat exige les deux) ; T092 après T088 ; T093 après T092 ; T095 après T093–T094.
- **US4 reprise (Phase 9)** : après US5 et US6.
- **Polish** : après les stories voulues.

### Within Each User Story

- Tests d'abord (ils échouent), puis composants de `mobile/src/ui/`, puis écrans, puis parcours Maestro, puis parcours manuel, puis commit.
- Dans US3 : T044 (textes) et T045–T046 avant T047–T054 ; T051 avant T053–T054 ; T052 avant T053.

### Parallel Opportunities

- Phase 2 : T005, T006 (après T005), T008, T009, T011 sur des fichiers différents.
- US1 : T012, T013, T014 ensemble ; puis T018, T019, T020 ensemble après T016.
- US2 : T027, T028 ensemble ; T031, T032, T033 ensemble après T029.
- US3 : T040–T043 ensemble ; T051 et T052 en parallèle après T045–T046.
- US5 : T069, T070, T071, T072 ensemble.
- US6 : T086 et T087 ensemble ; la partie serveur (T086, T088–T091) en parallèle de US5 ; T099 et T100 ensemble.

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
5. US5 → barre latérale : l'interface propre à l'iPad (mise à jour du 2026-12-02), prioritaire sur l'envoi aux stores.
6. US6 → « Mes réservations » (site déployé d'abord : API 1.12.0).
7. US4 reprise → captures avec la barre, puis envoi aux stores.

---

## Notes

- Le téléphone ne doit pas changer : chaque story rejoue la suite e2e téléphone avant son commit.
- Pas de `FlatList` `numColumns`, pas de `key` ni de choix de composant qui dépende de la mise en page autour d'un formulaire ou d'un `Stack` (research R8).
- Nouvelle dépendance native : un `prebuild` et un nouveau build de l'app sont nécessaires pour tester (pas de rechargement Metro seul) ; la version de l'app se décide à la sortie (research R12).
