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
4. Accueil : « Mes listes » et les listes suivies en grille.
5. Réglages iOS → Accessibilité → texte très grand : moins de colonnes, titres et prix lisibles.
6. Mode avion, archiver une idée : elle quitte la grille comme sur téléphone, badge en attente.
7. iPad mini portrait : 2 colonnes ; « Pixel Tablet » portrait et paysage : grilles.

**Attendu** : SC-003 (en paysage, au moins 6 idées visibles sans défiler sur une liste de 12).

## US3 : côte à côte en paysage

1. iPad paysage, ouvrir sa liste : idées à gauche, « Choisissez une idée » à droite.
2. Toucher une idée : son formulaire à droite, la carte encadrée à gauche. Toucher une autre : le panneau change en une touche (SC-004).
3. Modifier le titre sans enregistrer, toucher une autre idée : « Abandonner les modifications ? » ; « Continuer la saisie » garde le texte.
4. Enregistrer : la carte de gauche change aussitôt, la droite revient à l'état vide.
5. Avec une idée ouverte et une saisie en cours, tourner en portrait : l'idée en plein écran avec la saisie ; retour → la liste. Revenir en paysage sur l'idée : côte à côte.
6. Liste invitée en paysage : « Réserver ce cadeau » ouvre le formulaire à droite ; après l'envoi, la carte de gauche passe à « Réservé par vous ».
7. Sur une idée en cadeau commun, « Participer » puis ouvrir le cadeau : participants, reste, fil de messages à droite.
8. Ouvrir un lien de cadeau commun reçu : l'écran du cadeau seul, sans liste.

## US4 : captures et parcours

```sh
DEMO_PASSWORD=… node mobile/scripts/store-screenshots.mjs --platform ios --form tablet --device <udid iPad Pro 13">
DEMO_PASSWORD=… node mobile/scripts/store-screenshots.mjs --platform android --form tablet --device <id Pixel Tablet>
DEMO_PASSWORD=… npm --prefix mobile run e2e            # avec seul un iPad démarré : les parcours tablet seulement
DEMO_PASSWORD=… npm --prefix mobile run e2e            # avec seul un téléphone démarré : la suite habituelle, sans les parcours tablet
```

**Attendu** : `tmp/store-screenshots/ios/{fr-FR,en-US}/ipad-*.png` en 2064 × 2752 et `android/{fr-FR,en-US}/images/tenInchScreenshots/*.png` ; les parcours `029-us1..3` passent sur l'iPad ; la suite téléphone passe à l'identique (SC-005).
