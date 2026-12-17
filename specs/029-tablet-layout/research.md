# Research : App mobile adaptée aux tablettes (029)

Constat de départ, relevé dans le code le 2026-11-26 :

- `mobile/app.config.ts` : `orientation: "portrait"`, `ios.supportsTablet: false` ; le plugin `mobile/plugins/optional-hardware.js` marque déjà `android.hardware.screen.portrait` facultatif (l'app est donc déjà installable sur tablette Android, en portrait étiré).
- Aucun écran ne lit la taille de la fenêtre (`useWindowDimensions` n'est utilisé nulle part) : tout passe par `Screen` / `ScreenList` (`mobile/src/ui/Screen.tsx`), une colonne avec 16 de marge.
- Le site n'a **pas** de mise en page large : `components/site/root-shell.tsx` met toutes les pages dans une colonne `max-w-3xl` (768 px), les formulaires d'authentification et de création en `max-w-md` (448), le compte en `max-w-lg` (512). Pas de grille d'idées. La spec a été corrigée en ce sens.
- Les fenêtres modales passent par `Modal` de React Native : `mobile/src/ui/ConfirmDialog.tsx` (`ModalCard`), `mobile/src/ui/Select.tsx`, `mobile/src/features/whats-new/WhatsNew.tsx`. Aucune ne déclare `supportedOrientations`.
- Aucun écran ne demande confirmation avant de perdre une saisie (pas de `beforeRemove` / `usePreventRemove`).
- L'écran du cadeau commun est une route de premier niveau (`mobile/app/gift/[token].tsx`), ouverte depuis `GuestItemCard` et après « Lancer un cadeau commun » (`reserve.tsx`).
- Maestro 2.8.0 installé (commande `setOrientation` disponible).

## R1. Orientation selon l'appareil

**Decision** :

- `orientation: "default"` dans `app.config.ts`, `ios.supportsTablet: true`.
- **iOS** : clés statiques de l'`Info.plist` par `ios.infoPlist` : `UISupportedInterfaceOrientations` = portrait seul (iPhone), `UISupportedInterfaceOrientations~ipad` = les quatre orientations. Pas de code au lancement, pas de rotation fugitive sur iPhone. Les quatre orientations sur iPad sont aussi la condition du multitâche (Split View, Slide Over, Stage Manager) : ne pas mettre `UIRequiresFullScreen`.
- **Android** : le manifeste ne sait pas dire « portrait sur téléphone seulement ». Ajout de `expo-screen-orientation` (~58) ; au chargement du module racine (`mobile/app/_layout.tsx`, avant le premier rendu), si la plus petite dimension de l'**écran** est sous 600 dp, verrouillage `PORTRAIT_UP`. Sur tablette, rien n'est verrouillé.
- Vérification à la tâche : `npx expo config --type introspect` doit montrer les deux clés iOS (Expo écrit `UISupportedInterfaceOrientations` d'après `orientation` : l'`infoPlist` explicite doit avoir le dernier mot ; sinon un petit plugin `mobile/plugins/ipad-orientations.js` les pose avec `withInfoPlist`).
- L'activité Android d'Expo déclare déjà `configChanges` avec `orientation|screenSize|screenLayout` : une rotation ne recrée pas l'activité, donc ne remonte pas l'app.

**Rationale** : statique là où la plateforme le permet (iOS), un seul appel au lancement ailleurs. La plus petite dimension de l'écran (et non de la fenêtre) décide de l'appareil : un téléphone reste un téléphone même en multi-fenêtre.

**Alternatives considered** : un plugin qui modifie `MainActivity` pour appeler `setRequestedOrientation` d'après une ressource `sw600dp` (code natif à maintenir à chaque SDK : refusé) ; laisser le paysage aux téléphones (exclu par la spec).

## R2. Classes de mise en page et seuils

**Decision** : un module pur `mobile/src/layout/layout.ts` calcule la mise en page à partir de la **fenêtre** (`useWindowDimensions`, qui suit le multitâche) :

| Mise en page | Condition | Effet |
|--------------|-----------|-------|
| `phone` | largeur < 600 | comme aujourd'hui, une colonne, marges 16 |
| `tablet` | largeur ≥ 600 | marges 24, largeurs de lecture, grilles |
| `tablet` + `split` | largeur ≥ 960 **et** largeur > hauteur | en plus : liste et détail côte à côte |

- Largeurs de lecture reprises du site : `form` 448 (`max-w-md`), `account` 512 (`max-w-lg`), `content` 768 (`max-w-3xl`). Les grilles prennent toute la largeur, plafonnée à 1280.
- Colonnes d'une grille : `clamp(floor((largeur utile + gap) / (300 × facteurTexte + gap)), 1, 4)`, `facteurTexte = max(1, fontScale)` (FR-013). Exemples (gap 16) : iPad mini portrait 744 → 2 ; iPad 11" portrait 834 → 2, paysage 1194 → 3 ; iPad 13" paysage 1376 → 4 (plafond 1280 → 3) ; Split View moitié d'un 13" (683) → 2 ; un tiers (≈ 375) → `phone`.
- Panneau de gauche du côte à côte : 400 de large, une colonne.
- Hook `useLayout()` (`mobile/src/layout/useLayout.ts`) : le seul point d'entrée des écrans et des composants.

**Rationale** : 600 est le seuil des tablettes Android (`sw600dp`) et tombe sous l'iPad mini en portrait (744) ; 960 en paysage écarte les moitiés de Split View et tous les portraits. Un module pur se teste sans rendu (jest).

**Alternatives considered** : seuils du site (640 / 768, `sm` / `md` de Tailwind) : le site ne les emploie que pour des formulaires, pas pour une grille, et 640 laisserait des tablettes Android 7" en `phone` sans raison ; détecter le modèle (`Device.deviceType`) : faux en multitâche.

## R3. Largeur de lecture sans style dans les écrans

**Decision** : `Screen` et `ScreenList` reçoivent une prop `width?: "form" | "account" | "content" | "wide"` (par défaut `content`). Sur `phone` elle ne change rien ; sur `tablet` le contenu est centré avec `maxWidth`. Les écrans d'authentification et les formulaires passent `form`, le compte `account`, les listes et la liste invitée `wide`. Les fenêtres `ModalCard` gardent leur largeur actuelle, plafonnée à 448.

**Rationale** : un seul changement couvre tous les écrans sans mise en page propre (FR-006) ; la règle « un écran n'écrit aucun style en dur » est tenue, la largeur est un choix nommé.

**Alternatives considered** : un `maxWidth` par écran (styles en dur, contraire à la convention) ; centrer au niveau du `Stack` racine (empêcherait les grilles de prendre la largeur).

## R4. Grilles

**Decision** : composant `mobile/src/ui/Grid.tsx` : un `View` en `flexDirection: "row"`, `flexWrap: "wrap"`, `gap`, dont chaque enfant reçoit une largeur calculée d'après `useLayout().columns`. Sur `phone`, une colonne (rendu identique à aujourd'hui). Utilisé par `IdeasAccordion` (dans chaque catégorie), l'onglet Archives, l'onglet Réservations, la liste invitée (`guest/[readToken]/index.tsx`) et l'accueil (deux sections).

- Les clés et les parents des cartes ne dépendent jamais de la mise en page : une rotation change des largeurs, pas l'arbre. Une carte qui a un dialogue ouvert le garde (US1, scénario 4).
- Pas de `FlatList` avec `numColumns` : changer `numColumns` impose une nouvelle `key`, donc un remontage et la perte du défilement. Les écrans visés sont déjà des `ScrollView` (`Screen`).
- Hauteurs : Yoga étire les enfants à la hauteur de leur ligne (`alignItems: "stretch"` par défaut) ; les cartes posent leur contenu en haut.

**Alternatives considered** : regrouper les cartes par rangées (`chunk`) : change le parent de chaque carte à la rotation, donc remonte les cartes et ferme leurs dialogues.

## R5. Liste et détail côte à côte

**Decision** : le côte à côte se fait **dans les layouts**, sans nouvelle adresse :

- `mobile/app/(app)/lists/[listId]/_layout.tsx` rend `<SplitView pane={…} active={…}>{<Stack/>}</SplitView>`. `SplitView` (`mobile/src/ui/SplitView.tsx`) dessine `[panneau gauche | contenu]` en ligne quand `split` est vrai et que la route active est dans l'ensemble « détail » ; sinon seulement le contenu. Le `Stack` reste **toujours au même emplacement** de l'arbre (le panneau est un frère qui vaut `null` quand il est absent) : basculer ne remonte jamais l'écran de droite ni son formulaire (FR-004, FR-018).
- Ensemble « détail » d'une liste : l'onglet Idées (`index`), `items/[itemId]`, `items/new`, `items/transfer`. Les autres onglets (Archives, Réservations, Partage, Réglages) gardent toute la largeur. Panneau gauche : le contenu de l'onglet Idées (en-tête, onglets, `IdeasAccordion` en une colonne), extrait de `index.tsx` dans `mobile/src/features/lists/IdeasPane.tsx`. Sur `index`, en `split`, l'écran de droite montre l'état vide « Choisissez une idée » avec « Ajouter une idée » (`DetailEmpty`).
- Invité : nouveau `mobile/app/guest/[readToken]/_layout.tsx` (Stack imbriqué, mêmes adresses). Ensemble « détail » : `index`, `reserve`, et une nouvelle route imbriquée `guest/[readToken]/gift/[token]`. L'écran du cadeau commun est extrait de `app/gift/[token].tsx` dans `mobile/src/features/group-gift/GiftScreen.tsx`, rendu par les deux routes ; `GuestItemCard` et `reserve.tsx` ouvrent la route imbriquée, la route de premier niveau reste pour les liens reçus (qui ne portent pas la liste : FR-014 de la 028, jamais le `readToken` dans le cadeau). `names` garde toute la largeur.
- Sélection : en `split`, toucher une idée fait `router.replace` (pas de pile qui s'allonge) et la carte active est mise en évidence d'après `useLocalSearchParams` de la route de droite (bordure épaisse, comme le focus des cartes).
- Mise à jour de la liste de gauche : les deux côtés lisent la même source (`ListContext` / `useGuestList`), la liste se met donc à jour seule après une écriture (FR-017). Côté invité, le `reload` passé aux cartes est remonté dans le layout.

**Rationale** : les adresses ne changent pas (liens, parcours e2e, retour Android), la rotation ne touche que la présence du panneau. Pas de navigateur supplémentaire.

**Alternatives considered** : un écran « split » distinct poussé en paysage (remonte tout à la rotation, perd la saisie) ; un `Drawer` permanent d'Expo Router (navigation différente selon l'orientation, historique incohérent).

## R6. Confirmation avant de perdre une saisie (côte à côte)

**Decision** : `ItemForm` signale s'il est modifié (`onDirtyChange`), le layout de la liste garde l'état « sale » dans un petit contexte (`SplitSelection`), et un toucher sur une autre idée du panneau gauche ouvre `ConfirmDialog` (« Abandonner les modifications ? ») avant le `replace`. Même règle côté invité pour les formulaires de réservation et de participation. Le retour (bouton, geste, touche Android) ne change pas.

**Rationale** : FR-016 révisé ; aujourd'hui aucun écran n'a cette garde, on ne l'ajoute que là où le risque est nouveau.

## R7. Fenêtres modales et rotation

**Decision** : chaque `Modal` (`ModalCard`, `Select`, `WhatsNew`, `licenses`) déclare `supportedOrientations={["portrait", "portrait-upside-down", "landscape-left", "landscape-right"]}` via une constante de `mobile/src/layout/`. Sans elle, iOS n'accepte qu'un modal en portrait : sur iPad en paysage il s'ouvre mal ou force la rotation.

**Test** : un test jest qui rend chacun de ces composants et vérifie la prop (le contrôle ne dépend pas d'un simulateur).

## R8. Conservation de l'état à la rotation

**Decision** : règles de code, vérifiées par des tests jest (`useWindowDimensions` simulé qui change de valeur pendant le test) :

1. Aucune `key` ni aucun choix de composant ne dépend de `useLayout()` autour d'un formulaire ou d'un `Stack` (seul `SplitView` ajoute ou retire un frère).
2. Aucun rechargement sur changement de dimensions (pas de `useEffect` qui dépend de la largeur pour appeler l'API ou la file hors ligne).
3. Le clavier : `Screen` garde `automaticallyAdjustKeyboardInsets` (iOS) ; Android est en `adjustResize` (défaut Expo). Le focus survit puisque le champ n'est pas remonté.

Tests : saisie dans `ItemForm` puis changement de 834×1194 à 1194×834 et retour : même instance, même valeur ; `lists/[listId]/_layout` en `split` → portrait avec `items/[itemId]` : le formulaire garde sa valeur.

## R9. Captures des stores

**Decision** : `mobile/scripts/store-screenshots.mjs` prend `--form phone|tablet` (défaut `phone`). En `tablet` :

- iOS : simulateur « iPad Pro 13-inch (M4) » (2064 × 2752), accepté par App Store Connect pour l'iPad 13" ; fastlane `deliver` reconnaît l'iPad à la taille de l'image, les fichiers vont dans le même dossier `ios/<locale>/` avec un préfixe `ipad-`.
- Android : émulateur « Pixel Tablet », dossier `android/<locale>/images/tenInchScreenshots/`.
- Parcours : `.maestro/screenshots/store-tablet.yaml`, mêmes écrans que `store.yaml` en portrait, plus la liste en paysage côte à côte (`setOrientation: LANDSCAPE_LEFT`).

**Rationale** : même procédé et mêmes données de démo que les captures téléphone (commits récents `chore: take the store screenshots with Maestro`).

## R10. Parcours e2e

**Decision** :

- Trois parcours `mobile/.maestro/flows/029-us1-tablet-fullscreen.yaml`, `029-us2-tablet-grid.yaml`, `029-us3-tablet-split.yaml`, tag `029-us<N>` et tag `tablet`, avec `setOrientation` (portrait ↔ paysage) au milieu d'une saisie.
- `mobile/scripts/e2e.mjs` : sur un appareil tablette (iOS : nom ou modèle du simulateur contenant « iPad » ; Android : `wm size` ≥ 600 dp de côté court), il ne joue que les parcours `tablet` ; sur un téléphone il les exclut. La suite téléphone ne change pas (FR-020).
- US4 (captures) n'est pas un parcours de l'app : ligne dans `mobile/.maestro/exclusions.md`.
- Tablettes Android : pas dans la suite e2e (hypothèse de la spec) ; vérification à la main sur l'émulateur « Pixel Tablet » (quickstart).

## R11. Fidélité au design

**Decision** : cartes, couleurs, polices, boutons identiques au téléphone ; seule la disposition change. Référence de la largeur de lecture : le site affiché à 768 px. Les grilles et le côte à côte n'ont pas de référence sur le site : ils se relisent sur les captures tablette (US4) avant le commit de la story.

## R12. Sortie

**Decision** : la feature apporte une dépendance native (`expo-screen-orientation`) et change l'`Info.plist` : nouvelle version de l'app par les stores (pas de mise à jour à distance). Numéro de version décidé à la sortie, après 1.2.x (la feature n'y touche pas). L'App Store demande les captures iPad dès le premier envoi avec `supportsTablet: true`.

---

# Mise à jour du 2026-12-02 : barre latérale (US5) et « Mes réservations » (US6)

Constat relevé dans le code le 2026-12-02 :

- Les listes suivies s'ouvrent sur `guest/[readToken]`, une route **de premier niveau**, hors du groupe `(app)` ; le cadeau commun par lien est aussi de premier niveau (`gift/[token]`). Une barre posée dans `(app)/_layout.tsx` disparaîtrait donc en ouvrant une liste suivie.
- `Screen` et `ScreenList` posent leurs marges de sécurité avec le `SafeAreaView` natif de `react-native-safe-area-context`, qui mesure le recouvrement réel de la vue : une vue placée à droite d'une barre ou sous une bande n'a pas de marge gauche ou haute en double.
- La base locale a déjà une table `meta` (clé → valeur) et une table `snapshot` (réponses gardées pour le hors-ligne) ; `ensureUser` les vide quand un autre compte se connecte.
- Le site calcule « Mes réservations » par `listMyOffers(doc, userId, locale)` (`src/domain/offrir.ts`) et l'affiche dans `app/account/page.tsx` avec les textes `auth:account.offers*`. L'API n'a aucune route équivalente ; `MyOfferRow` ne porte pas l'identifiant de l'idée.
- Les cartes de la liste invitée n'ont pas d'écran de détail : une idée s'y lit et s'y réserve depuis sa carte.

## R13. Où vit la barre

**Decision** : un composant `mobile/src/ui/SidebarShell.tsx` enveloppe le `Stack` **racine** (`mobile/app/_layout.tsx`) : `[barre | Stack]` en ligne quand la barre est posée, `[Stack]` seul sinon, avec la barre en surimpression quand elle est ouverte. Le `Stack` reste toujours au même emplacement de l'arbre (la barre est un frère qui vaut `null` ou se place en `position: absolute`), même principe que `SplitView` (R5) : poser, replier ou ouvrir la barre ne remonte jamais l'écran affiché ni sa saisie (FR-004). Le contenu de la barre est `mobile/src/features/sidebar/Sidebar.tsx`.

La barre n'apparaît que si la personne est connectée et que la route affichée en fait partie : `(app)/*`, `guest/*` et `gift/*`. Elle est absente des écrans de connexion, de changement de mot de passe, des pages juridiques, des liens en cours de traitement (`links/*`) et pour un invité sans compte.

**Rationale** : une seule barre pour les listes, les listes suivies et le cadeau commun, sans déplacer de routes (les adresses, les liens universels et les parcours e2e ne changent pas).

**Alternatives considered** : le `Drawer` d'Expo Router (déjà écarté en R5 : il impose sa navigation et son historique, et ne couvre pas les routes de premier niveau sans les déplacer) ; déplacer `guest/` et `gift/` dans `(app)` (casse les liens publics ouverts sans compte) ; une barre par écran (dupliquée, remontée à chaque navigation).

## R14. Modes de la barre et largeur de la zone principale

**Decision** : une fonction pure `sidebarMode(layout, { signedIn, route, detailOpen })` dans `mobile/src/layout/sidebar.ts` rend :

| Mode | Condition | Effet |
|------|-----------|-------|
| `none` | `phone`, ou pas connecté, ou route hors barre (R13) | comme aujourd'hui |
| `docked` | `tablet` et `split` (≥ 960, paysage) et aucune idée ouverte | barre de 320 à gauche, zone principale à droite |
| `collapsed` | `tablet`, sinon | zone principale sur toute la largeur, bande du haut avec le bouton qui ouvre la barre par-dessus |

`detailOpen` est vrai sur `lists/[listId]/items/*` et `guest/[readToken]/{reserve,gift/[token]}` (le même ensemble « détail » que `detailRoute`, R5, sans l'onglet Idées). Une idée ouverte en paysage replie donc la barre (FR-018b) ; la fermer la repose.

La largeur de la zone principale (fenêtre − 320 quand la barre est posée) est transmise par un contexte `MainWidth` que lit `useLayout()` : les grilles, les largeurs de lecture et le côte à côte se calculent sur la zone principale et non sur la fenêtre. Exemples : iPad 11" paysage (1194) → zone de 874, 2 colonnes ; iPad 13" paysage (1376) → 1056, 3 colonnes ; portrait 834 → barre repliée, 2 colonnes.

Barre en surimpression (`collapsed`, ouverte) : 320 de large, voile sur le reste ; elle se ferme au choix d'un élément, au toucher du voile, ou en passant en `docked` (rotation). Pas de `Modal` (la barre reste dans l'arbre, R7 ne s'applique pas).

Bande du haut (`collapsed`) : 44 de haut, bouton `sidebar.open` à gauche, posée par `SidebarShell` au-dessus du `Stack`. Les écrans n'ont rien à ajouter.

Toutes les tablettes ont la barre (posée ou repliée) : il n'existe pas de largeur de tablette (≥ 600) sans barre. L'accueil en grille ne sert donc plus qu'en `phone`, et sur tablette seulement à l'état vide (R16). FR-021 (« fenêtre trop étroite ») correspond à `phone`.

**Rationale** : même seuil que le côte à côte (une barre posée sous 960 laisserait moins de 640 à la zone principale) ; la règle de FR-018b se lit dans la fonction pure, testée sans rendu.

**Alternatives considered** : barre posée aussi en portrait sur iPad 13" (1032 de large) : zone principale de 712, une grille de 2 serrée, et un comportement différent selon la taille d'iPad pour la même orientation ; trois colonnes (écarté par l'utilisatrice).

## R15. Navigation depuis la barre et mise en évidence

**Decision** :

- Toucher un élément de la barre **remet la pile à zéro** sur sa cible (`router.dismissAll()` puis `router.replace(cible)`) : une liste `/lists/<id>`, une liste suivie `/guest/<readToken>`, `/reservations`, `/account`. L'historique ne s'allonge pas d'une liste à l'autre ; les écrans ouverts depuis une liste (réglages, partage, archives, idée en portrait) s'empilent au-dessus, comme aujourd'hui.
- « Créer une liste » et « Suivre une liste » poussent `/lists/new` et `/shared/follow` dans la zone principale ; après la création ou l'abonnement, ces écrans font déjà un `replace` vers la liste, que la barre met alors en évidence.
- Avec une saisie non enregistrée dans la zone principale (`SplitSelection.dirty`, R6), toucher un autre élément de la barre ouvre `split.discard-confirm` d'abord (US3, scénario 10).
- Élément mis en évidence : déduit de la route (`useSegments` + paramètres), jamais gardé à part : `lists/[listId]/*` → la liste, `guest/[readToken]/*` → la liste suivie (si elle l'est), `reservations` → « Mes réservations », `account` → « Compte ».
- Contenu de la barre : `useMyLists()` (même source que l'accueil, donc mêmes mises à jour, même hors-ligne, mêmes badges d'attente), plus « Mes réservations », « Compte », « Créer une liste » (désactivé sans adresse confirmée, comme l'accueil), « Suivre une liste ». Les listes défilent seules ; « Mes réservations », « Compte » et les deux actions restent en bas de la barre.
- Une ligne de liste : `ListCover` en petit, titre sur deux lignes au plus, propriétaire pour une liste suivie (`followedDisplay`, comme l'accueil).

**Rationale** : un seul toucher change de liste (SC-007) ; la mise en évidence ne peut pas se désynchroniser de l'écran.

## R16. Accueil sur tablette et dernière liste ouverte

**Decision** :

- `(app)/index.tsx` sur `tablet` : dès que les listes sont chargées (ou lues du hors-ligne), `Redirect` vers la cible de FR-024, calculée par une fonction pure `homeTarget({ lastRoute, lists, subscriptions })` dans `mobile/src/layout/sidebar.ts` : la dernière liste ouverte si elle existe encore, sinon la première de ses listes, sinon la première liste suivie, sinon `null` → l'accueil actuel s'affiche (état vide avec « Créer une liste » et « Suivre une liste »).
- Dernière liste ouverte : `SidebarShell` écrit `meta.lastListRoute` (`/lists/<id>` ou `/guest/<readToken>`) quand la route affichée est une liste ou une liste suivie. `ensureUser` vide `meta` à la connexion d'un autre compte ; la déconnexion l'efface aussi (`removeMeta`), pour l'écran de connexion suivant.
- Liste choisie qui disparaît (FR-025) : la barre se met à jour par `useMyLists` ; l'écran de la liste supprimée ou quittée fait déjà un retour à l'accueil, qui redirige alors vers la nouvelle cible.

## R17. « Mes réservations » : API

**Decision** :

- Nouvelle opération `GET /me/reservations` (`getMyReservations`), décrite d'abord dans `specs/004-mobile-api/contracts/openapi.yaml` (voir `contracts/api-me-reservations.md`), route `app/api/v1/me/reservations/route.ts` : `withApi` → commande `listMyReservations(ctx)` dans `src/server/commands/account.ts` (`activeUser`, pas de limite de débit : lecture) → `apiJson({ reservations })`.
- La commande appelle `listMyOffers(doc, user.id, intlLocale(ctx.lang))` : mêmes lignes, même ordre, même prix formaté que le site (FR-027, SC-009). `MyOfferRow` gagne `itemId` (utile au site pour rien, mais sans effet sur lui) pour ouvrir l'idée depuis l'app (FR-029).
- Droits : seules les réservations dont `userId` est le compte (déjà la règle de `listMyOffers`), donc le mode « Ne pas voir les cadeaux réservés » (020) est respecté sans rien ajouter. Pas de `readToken` d'une liste inaccessible : `listReadToken` est vide si la liste a été supprimée, et l'app n'ouvre alors rien.
- Tests de domaine : `tests/domain/my-reservations.test.ts` (compte requis, compte inactif refusé, ne renvoie que ses réservations, cadeau commun avec part et reste, liste supprimée), et `tests/domain/api-contract.test.ts` vérifie la route.

**Alternatives considered** : calculer la liste dans l'app à partir des listes suivies (l'app ne connaît pas les réservations faites sur des listes non suivies ni par le site) ; ajouter les réservations à `GET /me` (alourdit chaque lecture du compte).

## R18. « Mes réservations » : app

**Decision** :

- Composant `mobile/src/features/account/MyReservations.tsx`, une carte par réservation, mêmes informations et mêmes textes que la section du site (`auth:account.offers*`, déjà dans `locales/`), cartes de `mobile/src/ui/`.
- Tablette : route `mobile/app/(app)/reservations.tsx` (écran complet, largeur `content`), entrée de la barre. Téléphone : section en bas de `(app)/account.tsx`, comme sur le site (FR-028). La route existe aussi sur téléphone mais aucun bouton n'y mène.
- Données : `mobile/src/data/reservations.ts` lit `GET /me/reservations` et garde la réponse dans `snapshot` (`me/reservations`) ; hors-ligne, la dernière réponse s'affiche avec la bannière hors-ligne habituelle, ou `mobile:reservations.offline` s'il n'y en a pas.
- Toucher une réservation (FR-029) : cadeau commun → `/guest/<readToken>/gift/<token>` ; sinon → `/guest/<readToken>?item=<itemId>` : la liste invitée fait défiler jusqu'à la carte et la met en évidence avec le repère existant de la carte active (`guest.item-<index>-active`). Liste inaccessible : l'écran d'accès refusé (026) s'affiche, comme pour tout lien.

## R19. Retouches des tranches faites

- **US2** : l'accueil garde sa `Grid` (sans effet en `phone`) ; le parcours `029-us2` ne vérifie plus `home.grid-*` sur iPad (l'accueil y redirige vers une liste) mais la grille de la liste choisie.
- **US3** : rien à changer dans `SplitView` ni `detailRoute`. Comme `useLayout()` lit la largeur de la zone principale (R14), une liste ouverte avec la barre posée a une zone de 874 sur un iPad 11" : `split` est faux, la grille s'affiche seule, sans panneau ni état vide. Ouvrir une idée replie la barre : la zone reprend toute la fenêtre, `split` redevient vrai et le côte à côte de R5 s'affiche. Enregistrer ou fermer l'idée ramène à l'onglet Idées, la barre se repose. L'état vide « Choisissez une idée » ne s'affiche donc plus que sans barre : invité sans compte en paysage. Le bouton de la bande du haut rouvre la barre par-dessus le côte à côte.
- **US4** : `store-tablet.yaml` refait les captures avec la barre (accueil = barre + liste, liste et idée côte à côte, « Mes réservations », liste invitée, cadeau commun) ; les captures tablette déjà produites sont remplacées. Parcours nouveaux `029-us5-tablet-sidebar.yaml` (tags `029-us5`, `tablet`) et `029-us6-my-reservations.yaml` (tag `029-us6`, joué sur téléphone : section du compte) plus `029-us6-tablet-reservations.yaml` (tags `029-us6`, `tablet`).
