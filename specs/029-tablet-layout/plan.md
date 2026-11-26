# Implementation Plan: App mobile adaptée aux tablettes (iPad, Android)

**Branch**: `029-tablet-layout` (à créer depuis `staging` avant le premier commit) | **Date**: 2026-11-26 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/029-tablet-layout/spec.md` (ticket WISH-32)

## Summary

L'app se déclare compatible tablette : iPad et tablettes Android en plein écran, quatre orientations ; les téléphones restent en portrait (Info.plist par type d'appareil sur iOS, verrouillage au lancement sur Android). Un module pur calcule la mise en page à partir de la fenêtre : `phone` (< 600, comme aujourd'hui), `tablet` (largeurs de lecture reprises du site, grilles d'idées de 2 à 4 colonnes), `tablet` + `split` (≥ 960 en paysage : liste et détail côte à côte). Le côte à côte se fait dans les layouts de la liste et de la liste invitée, sans nouvelle adresse et sans jamais déplacer le `Stack`, ce qui garde l'écran et la saisie à la rotation. Les captures des stores et la suite Maestro gagnent un mode tablette.

Rien ne change côté serveur, API, base ou site.

## Technical Context

**Language/Version**: TypeScript 6 ; app Expo SDK 58 (React Native 0.88, React 19.3), Expo Router 58

**Primary Dependencies**: `react-native` (`useWindowDimensions`, `Modal`), `react-native-safe-area-context`, Expo Router (`Stack`, layouts imbriqués), `mobile/src/ui/`, i18next. **Nouvelle** : `expo-screen-orientation` (~58), pour verrouiller le portrait sur les téléphones Android (research R1).

**Storage**: aucun changement (ni serveur, ni base locale, ni file hors ligne).

**Testing**: jest-expo + Testing Library dans `mobile/__tests__/` : `layout/layout.test.ts` (seuils, colonnes, taille de texte), `ui/Grid.test.tsx`, `ui/SplitView.test.tsx` (le contenu n'est pas remonté quand le panneau apparaît ou disparaît), `screens/rotation.test.tsx` (saisie conservée en changeant les dimensions), `ui/modal-orientations.test.tsx`, `screens/split-*.test.tsx` (sélection, confirmation, état vide). Maestro : `029-us1..3` (tag `tablet`, `setOrientation`). Parcours à la main : quickstart.md.

**Target Platform**: iOS (iPhone portrait, iPad toutes orientations et multitâche), Android (téléphones portrait, tablettes toutes orientations).

**Project Type**: app mobile cliente (`mobile/`), seule touchée.

**Performance Goals**: une rotation se réorganise sans rechargement réseau ni remontage d'écran ; les grilles restent dans le `ScrollView` existant (pas de liste virtualisée de plus).

**Constraints**: pas de style en dur dans les écrans (largeurs passées par `Screen`, colonnes par `Grid`) ; apparence identique au téléphone ; téléphone strictement inchangé (suite e2e téléphone sans modification) ; textes FR/EN ; code et commentaires en anglais.

**Scale/Scope**: 1 dépendance ; 1 module pur + 1 hook ; 2 composants nouveaux (`Grid`, `SplitView`) et 3 touchés (`Screen`, `ModalCard`, `Select`) ; 2 layouts (1 nouveau) ; 1 route nouvelle (`guest/[readToken]/gift/[token]`) et l'écran du cadeau extrait ; ~8 écrans qui passent une largeur ou une grille ; 6 clés i18n par langue ; 3 parcours Maestro ; 1 script de captures étendu.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principe | Vérification | État |
|----------|--------------|------|
| I. Données personnelles hors dépôt | Captures et parcours sur les comptes de démo `@example.test`. | ✅ |
| II. Lecture sans compte, écriture par les membres | Aucun droit ne change ; le panneau montre les mêmes écrans avec les mêmes contrôles. La nouvelle route du cadeau commun sous la liste invitée ne passe jamais le `readToken` au serveur du cadeau (les appels restent ceux de `GiftScreen`, par jeton du cadeau). | ✅ |
| III. Réservation sans collision | Inchangé : mêmes commandes, mêmes refus. | ✅ |
| IV. Tranches testables | Quatre stories livrables seules (plein écran, grilles, côte à côte, captures) ; chacune a son parcours Maestro sur iPad ou son exclusion, et son parcours manuel dans quickstart.md. | ✅ |
| V. Simplicité | Pas de mécanisme nouveau côté produit : une disposition. Une seule dépendance, justifiée (R1). Pas de navigateur nouveau, pas de nouvelle adresse publique. | ✅ |
| Hébergement Docker | Serveur non touché. | ✅ |

Re-check après Phase 1 : inchangé. La confirmation « Abandonner les modifications ? » est limitée au côte à côte (FR-016 révisé), sans nouveau mécanisme ailleurs.

## Project Structure

### Documentation (this feature)

```text
specs/029-tablet-layout/
├── spec.md
├── plan.md              # ce fichier
├── research.md          # R1–R12
├── data-model.md        # états de mise en page (aucune donnée)
├── quickstart.md        # parcours sur iPad, tablette Android, téléphone
├── contracts/
│   └── layout.md        # écrans × mises en page, invariants, testID, textes
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
mobile/
├── app.config.ts                          # orientation "default", supportsTablet, Info.plist ~ipad
├── plugins/ipad-orientations.js           # seulement si l'introspection montre que infoPlist ne suffit pas (R1)
├── app/
│   ├── _layout.tsx                        # verrouillage portrait des téléphones Android
│   ├── (app)/index.tsx                    # accueil en Grid
│   ├── (app)/lists/[listId]/_layout.tsx   # SplitView + SplitSelection
│   ├── (app)/lists/[listId]/index.tsx     # état vide en split ; contenu extrait dans IdeasPane
│   ├── (app)/lists/[listId]/archives.tsx, reservations.tsx   # Grid
│   ├── (app)/lists/[listId]/items/*.tsx   # width="form", signale la saisie en cours
│   ├── guest/[readToken]/_layout.tsx      # NOUVEAU : Stack imbriqué + SplitView
│   ├── guest/[readToken]/index.tsx        # Grid ; état vide en split
│   ├── guest/[readToken]/reserve.tsx      # width="form" ; ouvre la route imbriquée du cadeau
│   ├── guest/[readToken]/gift/[token].tsx # NOUVEAU : rend GiftScreen
│   ├── gift/[token].tsx                   # rend GiftScreen (lien reçu)
│   └── (auth)/*, account.tsx, legal/*, …  # width="form" | "account" | "content"
├── src/
│   ├── layout/layout.ts                   # NOUVEAU, pur : phone/tablet/split, colonnes, largeurs
│   ├── layout/useLayout.ts                # NOUVEAU : useWindowDimensions → layout
│   ├── layout/orientation.ts              # NOUVEAU : verrouillage Android, ALL_ORIENTATIONS des Modal
│   ├── ui/Screen.tsx                      # prop width, marges tablette
│   ├── ui/Grid.tsx                        # NOUVEAU
│   ├── ui/SplitView.tsx                   # NOUVEAU
│   ├── ui/ConfirmDialog.tsx, Select.tsx   # supportedOrientations
│   ├── features/lists/IdeasPane.tsx       # NOUVEAU (extrait de index.tsx)
│   ├── features/lists/SplitSelection.tsx  # NOUVEAU : contexte activeId / dirty / confirmation
│   ├── features/items/IdeasAccordion.tsx, ItemCard.tsx, ItemForm.tsx  # Grid, carte active, onDirtyChange
│   ├── features/guest/GuestItemCard.tsx, GuestListView.tsx (extrait)  # route imbriquée, carte active
│   ├── features/group-gift/GiftScreen.tsx # NOUVEAU (extrait de app/gift/[token].tsx)
│   └── features/whats-new/WhatsNew.tsx    # supportedOrientations
├── scripts/store-screenshots.mjs          # --form tablet
├── scripts/e2e.mjs (+ scripts/e2e/*)      # détection tablette, tag tablet
├── .maestro/flows/029-us{1,2,3}-*.yaml    # NOUVEAUX
├── .maestro/screenshots/store-tablet.yaml # NOUVEAU
├── .maestro/exclusions.md                 # US4
└── __tests__/layout/, ui/, screens/       # tests ci-dessus
locales/{fr,en}/mobile.json                # clés split.*
mobile/.maestro/README.md                  # simulateur iPad, --form tablet
```

**Structure Decision** : app mobile seule. Le calcul de la mise en page est un module pur (`src/layout/`), la disposition vit dans les composants de `src/ui/` (`Screen`, `Grid`, `SplitView`), et le côte à côte dans les layouts Expo Router de la liste et de la liste invitée. Les écrans ne font que choisir une largeur nommée ou envelopper leurs cartes dans `Grid`.

## Ordre de réalisation (une story par commit)

1. **US1** : config (R1), `layout` + `useLayout`, `Screen` `width`, `Modal` (R7), largeurs de tous les écrans, tests de rotation (R8), parcours `029-us1`.
2. **US2** : `Grid`, grilles des écrans d'idées, de l'accueil, des archives, des réservations, de la liste invitée, parcours `029-us2`.
3. **US3** : `SplitView`, `SplitSelection`, `IdeasPane`, layout invité, route imbriquée et `GiftScreen`, confirmation, textes, parcours `029-us3`.
4. **US4** : captures tablette (R9), détection tablette dans `e2e` (R10, nécessaire dès US1 pour jouer `029-us1` : la partie `e2e.mjs` se fait en US1), exclusion, README Maestro.

## Risques

- **Info.plist** : si `ios.infoPlist` ne remplace pas la clé que pose `orientation`, le petit plugin prend le relais (vérifié par `expo config --type introspect`, tâche de US1).
- **Verrouillage Android au lancement** : un téléphone tenu en paysage peut afficher l'écran de lancement en paysage un instant avant le verrouillage. Acceptable (l'écran de lancement est centré) ; à vérifier sur l'émulateur.
- **Panneau et `SafeAreaView`** : chaque côté garde ses `edges` (gauche pour le panneau, droite pour le contenu) ; à vérifier sur iPad avec l'encoche de la caméra en paysage.
- **Revue App Store** : la première version avec `supportsTablet: true` est relue sur iPad ; prévoir les captures iPad (US4) avant l'envoi.

## Complexity Tracking

Aucune violation de la constitution.
