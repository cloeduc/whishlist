# Quickstart : vérifier l'app sur tablette (029)

Parcours réels qui confirment chaque tranche (principe IV). Règles et `testID` : [contracts/layout.md](contracts/layout.md) ; seuils : [data-model.md](data-model.md).

## Prérequis

```sh
npm ci && npm --prefix mobile ci
DEMO_LANG=fr npm run demo:data -- tmp/demo-wishlist.json
DEMO_PASSWORD=… WISHLIST_DATA_PATH=tmp/demo-wishlist.json PORT=3010 npm run dev
```

- Simulateurs iOS : un iPad (« iPad Pro 11-inch (M4) » ou « iPad Air »), un iPad mini, et le téléphone habituel (« Whishlist e2e »).
- Émulateur Android : « Pixel Tablet » et un téléphone Pixel.
- Build Debug de l'app (nouvelle dépendance native : un `prebuild` est nécessaire) :

```sh
EXPO_PUBLIC_API_URL=http://localhost:3010 npm --prefix mobile run ios -- --device "iPad Pro 11-inch (M4)"
```

Contrôles automatiques avant les parcours : `npm --prefix mobile run lint && npm --prefix mobile run typecheck && npm --prefix mobile test`.

Config native : `npx --prefix mobile expo config --type introspect` montre `UISupportedInterfaceOrientations` = portrait seul et `UISupportedInterfaceOrientations~ipad` = quatre orientations, et `supportsTablet: true`.

## US1 : plein écran, rotation sans perte

1. iPad, portrait : l'app occupe tout l'écran, sans cadre d'iPhone. Se connecter avec un compte de démo.
2. Tourner en paysage (⌘→) : même écran, même position, rien de coupé.
3. Ouvrir une liste → « Ajouter une idée », taper un titre et une description, laisser le clavier ouvert. Tourner deux fois : le texte est là, le curseur dans le même champ, le champ visible au-dessus du clavier.
4. Sur une idée, « Supprimer » ouvre la confirmation ; tourner : la confirmation reste ouverte et répond.
5. Ouvrir Compte, Réglages, Partage, une page juridique : contenu centré, largeur de lecture, textes à la taille du téléphone.
6. Split View avec Safari, l'app en tiers d'écran : mise en page téléphone ; l'élargir à la moitié : mise en page tablette, sans perte de saisie.
7. Ouvrir un lien de liste depuis Safari (lien universel) : l'écran de la liste s'ouvre dans la mise en page tablette.
8. iPhone : tenir en paysage → l'app reste en portrait. Téléphone Android : idem.

**Attendu** : SC-001, SC-002 (répéter l'étape 3 vingt fois, rien n'est perdu).

## US2 : grilles

1. iPad 11" portrait, liste de démo de 12 idées ou plus : 2 colonnes par catégorie, titres de catégorie sur toute la largeur.
2. Paysage : 3 colonnes en `tablet` seul (fenêtre réduite à 2/3 en Split View) ; l'ordre est le même.
3. Ouvrir « Voir comme un invité » : grille, filtres (catégorie, qui, budget) ; « Réserver ce cadeau » depuis une carte marche.
4. Téléphone : accueil inchangé. iPad : l'accueil redirige vers une liste (US5) ; sa grille est celle de l'étape 1.
5. Réglages iOS → Accessibilité → texte très grand : moins de colonnes, titres et prix lisibles.
6. Mode avion, archiver une idée : elle quitte la grille comme sur téléphone, badge en attente.
7. iPad mini portrait : 2 colonnes ; « Pixel Tablet » portrait et paysage : grilles.

**Attendu** : SC-003 (en paysage, au moins 6 idées visibles sans défiler sur une liste de 12).

## US3 : côte à côte en paysage

1. iPad paysage, ouvrir sa liste depuis la barre : barre à gauche, idées en grille à droite (pas d'état vide). Invité sans compte (lien public, déconnecté) : idées à gauche, « Choisissez une idée » à droite.
2. « Modifier » sur une idée : la barre se replie, la liste à gauche, le formulaire à droite, la carte encadrée. « Modifier » sur une autre : le panneau change en une touche (SC-004). « Afficher les listes » rouvre la barre par-dessus.
3. Modifier le titre sans enregistrer, « Modifier » sur une autre idée : « Abandonner les modifications ? » ; « Continuer la saisie » garde le texte.
4. Enregistrer : la carte change aussitôt, l'idée se ferme et la barre se repose à gauche de la grille.
5. Avec une idée ouverte et une saisie en cours, tourner en portrait : l'idée en plein écran avec la saisie ; retour → la liste. Revenir en paysage sur l'idée : côte à côte.
6. Liste invitée en paysage : « Réserver ce cadeau » ouvre le formulaire à droite ; après l'envoi, la carte de gauche passe à « Réservé par vous ».
7. Sur une idée en cadeau commun, « Participer » puis ouvrir le cadeau : participants, reste, fil de messages à droite.
8. Ouvrir un lien de cadeau commun reçu : l'écran du cadeau seul, sans liste.

## US5 : barre latérale

1. iPad paysage, se connecter avec `alex@example.test` : la barre à gauche (Mes listes, Listes suivies, Mes réservations, Compte, Créer une liste, Suivre une liste), la zone principale montre sa liste, mise en évidence dans la barre.
2. Toucher « Les idées de Sam » : la liste suivie s'affiche, en grille, en un toucher (SC-007) ; puis « Compte », puis « Mes réservations ».
3. Ouvrir les réglages de sa liste : ils s'ouvrent dans la zone principale, la barre reste ; retour → la liste.
4. Tourner en portrait : la barre se replie, « Afficher les listes » l'ouvre par-dessus ; choisir une liste la ferme ; toucher le voile la ferme aussi.
5. Barre ouverte en portrait, tourner en paysage : la barre est posée, même liste affichée.
6. Ouvrir une idée, modifier le titre sans enregistrer, rouvrir la barre et toucher une autre liste : « Abandonner les modifications ? ».
7. « Créer une liste » : le formulaire dans la zone principale ; après création, la liste est dans la barre, choisie.
7a. Liste choisie qui disparaît (FR-025) : ne plus suivre « Les idées de Sam » depuis son écran, puis, sur le site, supprimer une liste créée à l'étape 7 pendant qu'elle est affichée sur l'iPad et tirer pour rafraîchir. Chaque fois, l'entrée quitte la barre et la zone principale passe à la liste suivante.
7b. Lien reçu (scénario 9) : depuis Notes ou Safari, ouvrir le lien d'une liste puis celui d'une idée (`ohyoushouldnt://lists/demo-list`, puis une idée de cette liste) : la liste ou l'idée s'ouvre dans la zone principale, son entrée en surbrillance dans la barre.
8. Quitter l'app sur la liste suivie, la relancer : la liste suivie s'affiche. Se déconnecter, se connecter avec `camille@example.test` : sa première liste, pas celle d'Alex.
9. Mode avion : la barre montre les listes connues.
10. Split View, l'app au tiers : mise en page téléphone, accueil habituel, sans barre.
11. iPhone : accueil et navigation inchangés.

**Attendu** : SC-007, SC-008 (au lancement en paysage, moins d'un tiers de l'écran vide).

## US6 : « Mes réservations »

1. Sur le site (`localhost:3010`), connecté avec `alex@example.test`, noter la section « Mes réservations » de la page compte.
2. iPad, « Mes réservations » dans la barre : les mêmes réservations, dans le même ordre, avec prix, type, « Offert en tant que… », cadeau commun avec la part et le reste (SC-009).
3. Toucher une réservation simple : la liste invitée s'ouvre, défile jusqu'à la carte et la met en évidence ; toucher une participation à un cadeau commun : l'écran du cadeau.
4. iPhone : Compte → section « Mes réservations » en bas, même contenu.
5. Mode avion, rouvrir « Mes réservations » : la dernière liste connue, avec la bannière hors-ligne. Avec `camille@example.test`, qui n'a rien réservé avec son compte dans la démo : l'état vide du site.

```sh
npm test                                   # dont tests/domain/my-reservations.test.ts et api-contract.test.ts
curl -s -H "Authorization: Bearer <jeton>" -H "Accept-Language: fr" http://localhost:3010/api/v1/me/reservations
```

## US4 : captures et parcours

```sh
DEMO_PASSWORD=… node mobile/scripts/store-screenshots.mjs --platform ios --form tablet --device <udid iPad Pro 13">
DEMO_PASSWORD=… node mobile/scripts/store-screenshots.mjs --platform android --form tablet --device <id Pixel Tablet>
DEMO_PASSWORD=… npm --prefix mobile run e2e            # avec seul un iPad démarré : les parcours tablet seulement
DEMO_PASSWORD=… npm --prefix mobile run e2e            # avec seul un téléphone démarré : la suite habituelle, sans les parcours tablet
```

**Attendu** : `tmp/store-screenshots/ios/{fr-FR,en-US}/ipad-*.png` en 2064 × 2752 et `android/{fr-FR,en-US}/images/tenInchScreenshots/*.png`, avec la barre latérale (barre et liste, liste et idée côte à côte, « Mes réservations », liste invitée, cadeau commun) ; les parcours `029-us1..3`, `029-us5` et `029-us6` (tablette) passent sur l'iPad ; la suite téléphone, avec `029-us6-my-reservations`, passe (SC-005).

## Sortie

L'app 1.3.0 demande l'API 1.12.0 (« Mes réservations », `GET /me/reservations`) : déployer le site avant d'envoyer l'app à l'examen des stores. À vérifier sur `https://ohyoushouldnt.app/api/v1/capabilities`.
