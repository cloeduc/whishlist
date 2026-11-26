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
