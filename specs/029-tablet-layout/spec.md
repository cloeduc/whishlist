# Feature Specification: App mobile adaptée aux tablettes (iPad, Android)

**Feature Branch**: `029-tablet-layout`

**Created**: 2026-11-26

**Status**: Draft (mise à jour le 2026-12-02 : barre latérale et « Mes réservations », US5 et US6)

**Input**: User description: "le ticket du layout ipad". Ticket Plane WISH-32 « App mobile : interface adaptée aux tablettes (iPad, Android) » : avoir une UI tablette. L'app est pensée pour le téléphone seulement (portrait imposé, iPad non pris en charge : elle y tourne en mode compatibilité iPhone, agrandie). Objectif : une mise en page qui profite de la largeur (liste et détail côte à côte, idées sur plusieurs colonnes), portrait et paysage sur tablette avec la rotation sans perte d'état ni de saisie, le téléphone reste en portrait seulement. Points à traiter : écrans prioritaires (listes, idées d'une liste, liste partagée vue en invité, cadeau commun), points de rupture, changement d'orientation, fidélité au design du site, captures App Store iPad, parcours e2e sur simulateur iPad en portrait et en paysage. Priorité basse.

**Mise à jour du 2026-12-02** : après un essai sur iPad des tranches 1 à 4, l'accueil n'est que la mise en page du téléphone étirée (cartes sur la moitié gauche, boutons au bord droit, écran vide). L'utilisatrice veut une interface propre à l'iPad : une navigation par barre latérale, le modèle natif de l'iPad (Mail, Notes, Rappels). Ajout des user stories 5 (barre latérale) et 6 (« Mes réservations »), et retouche des tranches 2 à 4 qui en dépendent.

## Contexte

Aujourd'hui :

| Appareil | Ce qui se passe |
|----------|-----------------|
| Téléphone (iOS, Android) | L'app s'affiche en portrait, une colonne, écran par écran. C'est le design de référence, fidèle au site en largeur de téléphone (feature 005). |
| iPad | L'app est déclarée « iPhone seulement » : l'iPad l'affiche dans un cadre d'iPhone agrandi, en portrait, avec des bords noirs en paysage. Le texte et les images sont pixelisés ou démesurés. |
| Tablette Android | L'app s'étire sur toute la largeur en portrait seulement : les cartes d'idées font la largeur de l'écran, les formulaires aussi, et une grande partie de l'écran reste vide en bas. |

Le site, lui, garde une seule colonne centrée, limitée à une largeur de lecture (environ 770 px), et des formulaires plus étroits encore : sur une tablette, il ne s'étire pas d'un bord à l'autre. L'app reprend ces largeurs de lecture ; les grilles d'idées et le côte à côte sont propres à la tablette (le site ne les a pas), avec les mêmes cartes.

Cette feature rend l'app **native sur tablette** : elle occupe tout l'écran de l'iPad et des tablettes Android, tourne en portrait et en paysage, et adapte la mise en page à la largeur disponible. Le téléphone ne change pas.

## Clarifications

### Session 2026-11-26

- Les écrans prioritaires sont ceux du ticket : les listes (accueil), les idées d'une liste, la liste partagée vue en invité, le cadeau commun. Les autres écrans (compte, réglages, partage, formulaires, pages juridiques) doivent seulement rester lisibles et bien proportionnés sur tablette, sans mise en page propre.
- Le téléphone reste en portrait seulement, même s'il est tenu en paysage.

### Session 2026-12-02

- Sur tablette, l'accueil en grille (FR-011) est remplacé par une barre latérale : mes listes, listes suivies, « Mes réservations », « Compte », et les actions « Créer une liste » et « Suivre une liste ». La zone principale affiche la liste choisie ; on passe d'une liste à l'autre en un toucher.
- En paysage, ouvrir une idée replie la barre (comme Mail) : la liste et l'idée s'affichent côte à côte (tranche 3), et un bouton rouvre la barre par-dessus la liste. Fermer l'idée réaffiche la barre.
- En portrait, la barre est repliée et s'ouvre par un bouton.
- « Mes réservations » entre dans la feature : l'app reprend la section « Mes réservations » du compte du site (toutes les réservations faites avec le compte, sur toutes les listes), sur tablette dans la barre et sur téléphone depuis le compte.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Utiliser l'app en plein écran sur tablette, sans rien de cassé (Priority: P1)

Une personne installe l'app sur son iPad (ou sa tablette Android). L'app occupe tout l'écran, en portrait comme en paysage, à la résolution de la tablette. Chaque écran de l'app reste utilisable : les textes et les boutons gardent leur taille de téléphone (pas d'agrandissement), les contenus ne s'étirent pas d'un bord à l'autre (formulaires, textes et cartes ont une largeur de lecture limitée et sont centrés), rien n'est coupé ni superposé, le clavier ne masque pas le champ en cours de saisie. Elle tourne la tablette : l'écran se réorganise sans revenir en arrière, sans recharger, et sans perdre ce qu'elle était en train de taper.

**Why this priority**: c'est la base de toute la feature et ce qui permet de déclarer l'app compatible tablette sur les stores. Sans elle, l'iPad garde le cadre d'iPhone agrandi. Elle a de la valeur seule : l'app devient confortable sur tablette même sans mise en page à plusieurs colonnes.

**Independent Test**: sur un simulateur iPad avec la base de démo, se connecter, parcourir chaque écran de l'app en portrait puis en paysage ; ouvrir « Nouvelle idée », taper un titre et une description, tourner l'appareil : le formulaire est toujours là, rempli. Sur un téléphone, tourner l'appareil : l'app reste en portrait.

**Acceptance Scenarios**:

1. **Given** l'app installée sur un iPad, **When** elle s'ouvre, **Then** elle occupe tout l'écran, sans cadre d'iPhone ni bords noirs, en portrait comme en paysage.
2. **Given** l'app ouverte sur une tablette, **When** la personne tourne l'appareil, **Then** l'écran affiché reste le même (même liste, même idée, même onglet, même position de défilement approximative) et se réorganise pour la nouvelle orientation.
3. **Given** un formulaire en cours de saisie (connexion, inscription, nouvelle idée, modification d'une idée, réservation, participation à un cadeau commun, message), **When** la personne tourne la tablette, **Then** les champs gardent leur contenu, le champ actif garde le focus, et le clavier ne masque pas le champ actif.
4. **Given** une fenêtre modale ou une feuille de confirmation ouverte (par exemple « Annuler la réservation ? »), **When** la personne tourne la tablette, **Then** elle reste ouverte et utilisable.
5. **Given** l'app sur un téléphone, **When** la personne tient le téléphone en paysage, **Then** l'app reste en portrait, comme aujourd'hui.
6. **Given** un écran sans mise en page propre à la tablette (compte, réglages de la liste, partage, pages juridiques, nouveautés), **When** il s'affiche sur tablette, **Then** son contenu a une largeur de lecture limitée, est centré, et les textes et boutons gardent leur taille de téléphone.
7. **Given** l'app sur iPad en multitâche (Split View ou Slide Over) avec une largeur de fenêtre de téléphone, **When** elle s'affiche, **Then** elle prend la mise en page du téléphone.
8. **Given** la tablette, **When** l'app est ouverte depuis un lien (lien de liste, invitation, cadeau commun, confirmation d'adresse) ou depuis l'extension de partage, **Then** l'écran visé s'ouvre comme sur téléphone, dans la mise en page de la tablette.

---

### User Story 2 - Voir les idées d'une liste sur plusieurs colonnes (Priority: P2)

Sur tablette, les écrans où l'on parcourt des idées les affichent en grille, sur plusieurs colonnes selon la largeur, comme le site : les idées de sa liste (et ses archives), la liste partagée vue en invité (lien public ou liste suivie), et ses réservations. *(L'accueil en grille est remplacé sur tablette par la barre latérale, user story 5.)* Les cartes gardent leur contenu et leurs actions de téléphone (image, titre, prix, priorité, statut, « Réserver ce cadeau », « Participer », marque « Cadeau commun »).

**Why this priority**: c'est ce qui rend la tablette utile pour parcourir une liste, l'usage principal d'un invité. Elle s'appuie sur la tranche 1 (l'app en plein écran) mais se vérifie seule.

**Independent Test**: sur un simulateur iPad avec la base de démo, ouvrir une liste de 10 idées ou plus en portrait puis en paysage : les idées s'affichent sur plusieurs colonnes, plus en paysage qu'en portrait ; ouvrir le lien public de la même liste en invité : même grille, et « Réserver ce cadeau » marche depuis une carte.

**Acceptance Scenarios**:

1. **Given** une liste avec plusieurs idées, **When** un membre l'ouvre sur tablette en portrait, **Then** les idées s'affichent sur au moins 2 colonnes.
2. **Given** la même liste, **When** la tablette passe en paysage sur un écran sans côte à côte (archives, réservations, fenêtre partagée trop étroite), **Then** les idées s'affichent sur au moins autant de colonnes qu'en portrait ; en côte à côte, elles passent dans le panneau de gauche, sur une colonne ; dans les deux cas l'ordre des idées (catégories, priorités) reste le même, lu de gauche à droite puis de haut en bas.
3. **Given** une liste regroupée par catégories, **When** elle s'affiche en grille, **Then** chaque catégorie garde son titre sur toute la largeur et sa propre grille en dessous.
4. **Given** la liste partagée vue en invité (lien public ou liste suivie), **When** elle s'affiche sur tablette, **Then** ses idées sont en grille, avec les mêmes filtres, statuts et actions que sur téléphone (réserver, participer, « Réservé par vous », « Vous participez »).
5. *(Remplacé le 2026-12-02 par la user story 5 : sur tablette, l'accueil devient la barre latérale.)* Sur une fenêtre de tablette trop étroite pour la barre latérale (voir FR-021), l'accueil garde ses cartes de listes sur plusieurs colonnes, chaque section gardant son titre.
6. **Given** des cartes d'idées de hauteurs différentes (avec ou sans image, description longue ou courte), **When** elles s'affichent sur une même rangée, **Then** aucune ne chevauche l'autre et aucun texte n'est coupé au milieu d'un mot sans points de suspension.
7. **Given** une liste vide ou une seule idée, **When** elle s'affiche sur tablette, **Then** l'état vide (ou l'unique carte) garde une largeur de lecture limitée, sans s'étirer sur tout l'écran.
8. **Given** une grille affichée, **When** la personne ajoute, modifie, réserve ou archive une idée (y compris hors ligne), **Then** la grille se met à jour comme la liste sur téléphone.

---

### User Story 3 - Liste et détail côte à côte en paysage (Priority: P3)

Sur tablette en paysage, ouvrir une idée d'une liste (la sienne, ou une liste partagée vue en invité) l'affiche dans un panneau à côté de la liste, au lieu de remplacer l'écran : la liste reste visible à gauche, l'idée choisie est mise en évidence, et son détail (ou son formulaire de modification, ou le formulaire de réservation ou de participation à un cadeau commun) s'affiche à droite. En portrait, l'idée s'ouvre en plein écran, comme sur téléphone.

Avec la barre latérale (user story 5) : ouvrir une idée en paysage replie la barre, comme dans Mail, pour laisser la place à la liste et à l'idée ; un bouton en haut de la liste rouvre la barre par-dessus, et fermer l'idée (ou n'en avoir aucune d'ouverte) réaffiche la barre.

**Why this priority**: c'est le gain le plus fort sur grand écran, mais il demande plus de travail et n'est utile qu'en paysage ; la grille (tranche 2) suffit déjà à parcourir une liste confortablement.

**Independent Test**: sur un simulateur iPad en paysage avec la base de démo, ouvrir sa liste, toucher une idée : son détail s'ouvre à droite, la liste reste à gauche ; toucher une autre idée : le panneau change. Tourner en portrait : l'idée ouverte s'affiche en plein écran ; revenir : la liste s'affiche seule.

**Acceptance Scenarios**:

1. **Given** sa liste ouverte sur tablette en paysage, **When** un membre touche une idée, **Then** le détail de l'idée (modifiable) s'affiche dans un panneau à droite, la liste reste visible à gauche et l'idée choisie y est mise en évidence.
2. **Given** le panneau ouvert, **When** le membre touche une autre idée, **Then** le panneau affiche cette idée ; si une modification était en cours et non enregistrée, l'app demande confirmation avant de la perdre (le téléphone n'a pas cette confirmation au retour : un toucher dans la liste de gauche est plus facile à faire par mégarde).
3. **Given** le panneau ouvert, **When** le membre enregistre, archive, transfère ou supprime l'idée, **Then** la liste à gauche se met à jour aussitôt et le panneau se ferme ou passe à l'état vide.
4. **Given** sa liste en paysage sans idée choisie, **When** elle s'affiche, **Then** le panneau de droite montre un état vide qui invite à choisir une idée ou à en ajouter une ; « Nouvelle idée » s'ouvre dans ce panneau.
5. **Given** la liste partagée vue en invité en paysage, **When** l'invité touche « Réserver ce cadeau » ou « Participer » sur une idée, **Then** le formulaire de réservation ou de participation s'ouvre dans le panneau de droite, et la liste à gauche se met à jour après l'envoi.
6. **Given** un cadeau commun ouvert dans le panneau, **When** un participant le consulte, **Then** il voit les participants, les montants, ce qu'il reste, le fil de messages et ses actions, comme sur l'écran du cadeau commun du téléphone.
7. **Given** une idée ouverte dans le panneau (avec ou sans saisie en cours), **When** la tablette passe en portrait, **Then** l'idée s'affiche en plein écran avec sa saisie, et le retour ramène à la liste ; **When** la tablette repasse en paysage, **Then** la liste et l'idée s'affichent de nouveau côte à côte.
8. **Given** un lien qui ouvre directement une idée ou un cadeau commun, **When** il s'ouvre sur tablette en paysage, **Then** la liste de l'idée s'affiche à gauche et l'idée à droite (si la liste est accessible à la personne) ; sinon l'écran s'ouvre seul, comme sur téléphone.
9. **Given** une liste choisie dans la barre latérale en paysage, **When** la personne ouvre une idée, **Then** la barre se replie, la liste et l'idée s'affichent côte à côte, et un bouton en haut de la liste rouvre la barre par-dessus ; **When** elle ferme l'idée, **Then** la barre réapparaît à gauche de la liste.
10. **Given** une idée ouverte avec une modification non enregistrée, **When** la personne rouvre la barre et choisit une autre liste, **Then** l'app demande confirmation avant de perdre la modification, comme pour une autre idée (FR-016).

---

### User Story 4 - Captures et parcours de test sur tablette (Priority: P4)

Pour publier la version compatible tablette, l'App Store exige des captures d'écran d'iPad, et Google Play accepte des captures de tablette. L'équipe produit ces captures avec les mêmes données de démo et le même procédé que les captures téléphone, en français et en anglais. La suite de parcours e2e de l'app tourne aussi sur un simulateur d'iPad, en portrait et en paysage.

**Why this priority**: indispensable avant de publier la version sur l'App Store, mais sans valeur pour la personne qui utilise l'app ; vient en dernier, une fois l'apparence finale arrêtée.

**Independent Test**: lancer la production des captures sur un simulateur d'iPad : elle écrit les captures iPad attendues par l'App Store, en français et en anglais ; lancer les parcours e2e tablette sur un simulateur d'iPad : ils passent en portrait et en paysage.

**Acceptance Scenarios**:

1. **Given** la base de démo et un simulateur d'iPad, **When** l'équipe lance la production des captures, **Then** elle obtient les captures iPad aux dimensions exigées par l'App Store, en français et en anglais, des mêmes écrans que les captures téléphone (au moins l'accueil, une liste, la liste vue en invité, le cadeau commun).
2. **Given** un émulateur de tablette Android, **When** l'équipe lance la production des captures, **Then** elle obtient les captures tablette pour Google Play, en français et en anglais.
3. **Given** un simulateur d'iPad, **When** l'équipe lance les parcours e2e propres à la tablette, **Then** ils vérifient chacune des tranches 1 à 3 en portrait et en paysage, rotation comprise, et passent.
4. **Given** un téléphone, **When** l'équipe lance la suite e2e existante, **Then** elle passe sans changement de ses parcours.
5. **Given** la barre latérale livrée (user stories 5 et 6), **When** l'équipe refait les captures iPad et tablette Android, **Then** elles montrent la nouvelle interface (barre latérale et liste, liste et idée côte à côte, « Mes réservations »), et les parcours e2e tablette couvrent aussi les tranches 5 et 6. Les captures déjà produites avec l'accueil en grille sont remplacées.

---

### User Story 5 - Naviguer entre ses listes par une barre latérale (Priority: P1, ajoutée le 2026-12-02)

Sur tablette, l'app ne commence plus par l'accueil du téléphone étiré : elle adopte la navigation des apps de l'iPad (Mail, Notes, Rappels). Une barre à gauche présente, dans l'ordre : « Mes listes » (ses listes), « Listes suivies », puis « Mes réservations » et « Compte », et les actions « Créer une liste » et « Suivre une liste ». La zone principale, à droite, affiche ce qui est choisi dans la barre : une liste et ses idées en grille (tranche 2), la liste suivie vue en invité, ses réservations ou son compte. L'élément choisi est mis en évidence dans la barre ; passer d'une liste à une autre se fait en un toucher, sans revenir à un accueil. En paysage, la barre est toujours visible (sauf quand une idée est ouverte, tranche 3) ; en portrait, elle est repliée et s'ouvre par un bouton en haut de la zone principale, par-dessus le contenu, et se referme dès qu'on choisit un élément. Le téléphone ne change pas.

**Why this priority**: c'est ce qui fait de l'app une vraie app iPad, et non l'app du téléphone agrandie ; c'est le premier écran que voit la personne. Elle remplace l'accueil en grille des tranches 2 et 4 et passe donc avant la fin de la feature.

**Independent Test**: sur un simulateur iPad en paysage avec la base de démo, se connecter : la barre s'affiche à gauche avec ses listes et ses listes suivies, et la zone principale montre une liste ; toucher une autre liste dans la barre : la zone principale change aussitôt ; toucher « Compte » puis une liste suivie. Tourner en portrait : la barre se replie, le bouton la rouvre par-dessus, choisir une liste la referme.

**Acceptance Scenarios**:

1. **Given** une personne connectée sur tablette en paysage, **When** l'app s'ouvre, **Then** la barre latérale s'affiche à gauche (mes listes, listes suivies, « Mes réservations », « Compte », « Créer une liste », « Suivre une liste ») et la zone principale montre la dernière liste ouverte sur cet appareil, sinon sa première liste, sinon sa première liste suivie.
2. **Given** la barre affichée, **When** la personne touche une de ses listes, une liste suivie, « Mes réservations » ou « Compte », **Then** la zone principale l'affiche aussitôt, l'élément est mis en évidence dans la barre, et la barre ne bouge pas.
3. **Given** une liste choisie, **When** la personne ouvre les réglages, le partage, les archives ou les réservations de cette liste, **Then** l'écran s'ouvre dans la zone principale, avec un retour vers la liste, et la barre reste en place.
4. **Given** la personne sans aucune liste ni liste suivie, **When** l'app s'ouvre, **Then** la zone principale montre l'état vide de l'accueil du téléphone (« Créer une liste », « Suivre une liste »), et la barre ses sections vides.
5. **Given** la barre, **When** la personne touche « Créer une liste » ou « Suivre une liste », **Then** le formulaire s'ouvre dans la zone principale ; après la création ou l'abonnement, la nouvelle liste apparaît dans la barre et s'affiche, sélectionnée. Les mêmes règles que sur téléphone s'appliquent (création bloquée tant que l'adresse n'est pas confirmée).
6. **Given** la tablette en portrait, **When** l'écran s'affiche, **Then** la barre est repliée, la zone principale prend toute la largeur, et un bouton en haut de la zone principale ouvre la barre par-dessus le contenu ; choisir un élément ou toucher hors de la barre la referme.
7. **Given** la barre ouverte en portrait, **When** la tablette passe en paysage, **Then** la barre s'affiche en permanence ; **When** elle repasse en portrait, **Then** la barre se replie ; dans les deux cas l'élément choisi et l'écran de la zone principale restent les mêmes.
8. **Given** la liste choisie, **When** elle est supprimée, quittée ou n'est plus suivie (sur cet appareil ou ailleurs), **Then** elle disparaît de la barre et la zone principale passe à la liste suivante selon la règle du scénario 1, ou à l'état vide.
9. **Given** un lien qui ouvre une liste, une liste suivie ou une idée, **When** il s'ouvre sur tablette, **Then** l'élément correspondant est choisi dans la barre et affiché dans la zone principale.
10. **Given** l'app hors ligne, **When** la barre s'affiche, **Then** elle montre les listes connues de l'appareil, comme l'accueil du téléphone hors ligne.
11. **Given** une fenêtre d'iPad trop étroite pour la barre et la zone principale (multitâche), **When** l'app s'affiche, **Then** elle prend la mise en page du téléphone ou de la tablette sans barre (FR-021), sans perdre l'écran affiché.
12. **Given** un téléphone, **When** l'app s'ouvre, **Then** l'accueil et la navigation sont ceux d'aujourd'hui.

---

### User Story 6 - Retrouver ses réservations dans l'app (Priority: P3, ajoutée le 2026-12-02)

Le site montre, dans le compte, une section « Mes réservations » : les cadeaux réservés avec le compte, sur toutes les listes (nom de l'idée, liste, prix, type, « Offert en tant que… », cadeau commun avec sa part et ce qu'il reste). L'app ne l'a pas. Elle la reprend : sur tablette, « Mes réservations » est une entrée de la barre latérale ; sur téléphone, la section s'affiche dans l'écran du compte, comme sur le site. Les textes sont ceux du site.

**Why this priority**: c'est une entrée de la barre latérale, qu'il faut remplir ; elle comble aussi un écart entre le site et l'app. Elle vient après la barre elle-même, qui se vérifie sans elle (l'entrée peut manquer tant que la tranche 6 n'est pas faite).

**Independent Test**: avec la base de démo, se connecter avec un compte qui a réservé des cadeaux sur le site (dont un cadeau commun) ; sur tablette, toucher « Mes réservations » dans la barre ; sur téléphone, ouvrir le compte : la liste des réservations est la même que sur la page compte du site.

**Acceptance Scenarios**:

1. **Given** un compte qui a réservé des cadeaux sur plusieurs listes, **When** il ouvre « Mes réservations », **Then** il voit chaque réservation faite avec ce compte, avec les mêmes informations et dans le même ordre que la section du site.
2. **Given** une participation à un cadeau commun, **When** elle s'affiche, **Then** elle montre la marque « Cadeau commun », la part de la personne, ce qu'il reste ou « Montant atteint », comme sur le site.
3. **Given** aucune réservation faite avec le compte, **When** la section s'affiche, **Then** elle montre l'état vide du site (« Vous n'avez pas encore réservé de cadeau avec ce compte. »).
4. **Given** une réservation, **When** la personne la touche, **Then** l'app ouvre l'idée dans sa liste (liste suivie ou lien public), là où elle peut annuler sa réservation, si la liste lui est encore accessible.
5. **Given** l'app hors ligne, **When** la personne ouvre « Mes réservations », **Then** elle voit les dernières réservations connues de l'appareil, ou un message qui dit que la liste n'est pas disponible hors ligne.
6. **Given** le mode « Ne pas voir les cadeaux réservés » (feature 020) sur une de ses listes, **When** « Mes réservations » s'affiche, **Then** il ne montre que les réservations faites par la personne, comme le site, sans révéler celles des autres sur ses propres listes.

---

### Edge Cases

- **Rotation pendant un envoi** : la personne tourne la tablette pendant l'enregistrement d'une idée ou l'envoi d'une réservation. L'envoi aboutit une seule fois, et le résultat (succès ou erreur) s'affiche dans la nouvelle orientation.
- **Rotation hors ligne** : une modification attend dans la file hors ligne ; la rotation ne la perd ni ne la duplique.
- **Rotation avec le clavier ouvert** : le clavier se referme ou se repositionne, mais le champ actif reste visible et garde son contenu.
- **Fenêtre redimensionnée sur iPad** (Split View, Slide Over, Stage Manager) : la mise en page suit la largeur réelle de la fenêtre, pas la taille de l'écran ; en dessous de la largeur de bascule, c'est celle du téléphone. Un redimensionnement se traite comme une rotation (état et saisie conservés).
- **Grand téléphone en paysage** : le téléphone ne passe jamais en paysage, quelle que soit sa taille.
- **Petite tablette** (tablette Android de 7 pouces, iPad mini en portrait) : si la largeur est sous le seuil de la grille, l'app garde une colonne, avec une largeur de lecture limitée.
- **Taille de texte agrandie** (réglages d'accessibilité) : le nombre de colonnes diminue plutôt que de couper le texte des cartes.
- **Panneau de détail et idée supprimée ailleurs** : l'idée ouverte dans le panneau est supprimée ou réservée par quelqu'un d'autre pendant qu'elle est affichée ; au rafraîchissement, le panneau affiche le message habituel (idée introuvable, déjà réservée) et la liste se met à jour.
- **Liste vue sans droit** : un lien vers une liste à laquelle la personne n'a pas accès s'ouvre sur l'écran d'accès refusé (feature 026), sans panneau.
- **Image d'idée absente ou en erreur** : la carte affiche la boîte neutre actuelle, à la taille de la carte dans la grille.
- **Mode surprise** (feature 020) : la grille et le panneau respectent les mêmes règles de masquage des réservations que l'écran du téléphone.
- **Barre latérale et changement de compte** : à la déconnexion, la barre et la dernière liste ouverte sont oubliées ; un autre compte qui se connecte sur la même tablette ne voit pas la dernière liste du précédent.
- **Titres de liste longs** dans la barre : ils passent sur deux lignes au plus puis se terminent par des points de suspension ; le titre complet reste lisible dans la zone principale.
- **Beaucoup de listes** : la barre défile seule, sans faire défiler la zone principale ; « Mes réservations », « Compte » et les actions restent accessibles en bas de la barre (ou en fin de défilement).
- **Liste suivie qui n'est plus accessible** (lien révoqué, liste supprimée) : la choisir dans la barre affiche l'écran d'accès refusé (feature 026) dans la zone principale.
- **Écran d'invite de mise à jour, nouveautés, mot de passe à changer** : ces écrans qui s'imposent au lancement s'affichent en plein écran centré sur tablette, dans les deux orientations.

## Requirements *(mandatory)*

### Functional Requirements

**Prise en charge de la tablette (tranche 1)**

- **FR-001**: L'app MUST se déclarer compatible tablette sur iOS et Android, et occuper tout l'écran de l'iPad et des tablettes Android, sans mode de compatibilité iPhone.
- **FR-002**: Sur tablette, l'app MUST accepter les quatre orientations (portrait, portrait inversé, paysage gauche et droite) ; sur téléphone, elle MUST rester en portrait seulement, comme aujourd'hui.
- **FR-003**: L'app MUST choisir sa mise en page d'après la largeur réellement disponible pour sa fenêtre (et non le modèle d'appareil) : en dessous d'une largeur de bascule, elle prend la mise en page du téléphone. La largeur de bascule suit la convention des tablettes (environ 600 points de large).
- **FR-004**: Un changement d'orientation ou de taille de fenêtre MUST conserver l'écran affiché, son historique de navigation, l'onglet ou le filtre actif, les fenêtres modales ouvertes, le contenu de tous les champs de saisie et le focus du champ actif.
- **FR-005**: Un changement d'orientation ou de taille de fenêtre MUST NOT relancer un envoi, recharger les données depuis le serveur sans raison, ni modifier la file des écritures hors ligne.
- **FR-006**: Sur tablette, les textes, boutons, champs et icônes MUST garder les tailles du téléphone ; le contenu des écrans sans mise en page propre (formulaires, compte, réglages, partage, pages juridiques, nouveautés, connexion et inscription) MUST avoir une largeur maximale de lecture et être centré horizontalement.
- **FR-007**: Le clavier MUST NOT masquer le champ actif, en portrait comme en paysage, avec un clavier à l'écran ou externe.
- **FR-008**: Les ouvertures depuis un lien (liste, invitation, cadeau commun, confirmation d'adresse, réinitialisation du mot de passe), depuis l'extension de partage et par QR code MUST fonctionner sur tablette comme sur téléphone.
- **FR-009**: L'apparence MUST rester fidèle au site et au téléphone : mêmes couleurs, polices, cartes, boutons et textes ; la tablette ne change que la disposition.

**Grilles (tranche 2)**

- **FR-010**: Sur tablette, l'écran des idées d'une liste (actives et archives), la liste partagée vue en invité (lien public et liste suivie) et l'écran des réservations d'une liste MUST afficher les idées en grille, sur un nombre de colonnes qui dépend de la largeur disponible : au moins 2 en portrait sur une tablette de taille courante, au moins autant en paysage qu'en portrait quand l'écran n'est pas en côte à côte. En côte à côte (user story 3), les idées de sa liste et de la liste invitée sont dans le panneau de gauche, sur une colonne.
- **FR-011**: *(Modifiée le 2026-12-02.)* Sur tablette, l'accueil MUST être remplacé par la barre latérale (FR-021) ; seule une fenêtre de tablette trop étroite pour la barre garde l'accueil, avec ses cartes de listes en grille et ses sections.
- **FR-012**: Une grille MUST garder l'ordre, le regroupement par catégories (titre de catégorie sur toute la largeur), les filtres, les statuts et les actions de la liste sur téléphone.
- **FR-013**: Le nombre de colonnes MUST diminuer quand la taille de texte d'accessibilité augmente, de façon que le titre et le prix d'une carte restent lisibles.

**Liste et détail côte à côte (tranche 3)**

- **FR-014**: Sur tablette en paysage, ouvrir une idée depuis sa liste ou depuis une liste partagée vue en invité MUST l'afficher dans un panneau à droite de la liste, la liste restant visible et l'idée choisie y étant mise en évidence ; en portrait, l'idée MUST s'ouvrir en plein écran, comme sur téléphone.
- **FR-015**: Le panneau MUST accueillir le détail et la modification d'une idée, l'ajout d'une idée, la réservation, la participation à un cadeau commun et l'écran du cadeau commun (participants, montants, fil de messages).
- **FR-016**: Passer d'une idée à une autre depuis la liste de gauche, avec une modification non enregistrée dans le panneau, MUST demander confirmation avant de la perdre. Le retour sur téléphone et en portrait ne change pas (pas de confirmation, comme aujourd'hui).
- **FR-017**: Une action faite dans le panneau (enregistrer, archiver, transférer, supprimer, réserver, participer, retirer sa participation) MUST mettre à jour la liste à gauche sans action de la personne.
- **FR-018**: Passer de paysage à portrait avec une idée ouverte dans le panneau MUST l'afficher en plein écran avec sa saisie, le retour ramenant à la liste ; l'inverse MUST réafficher la liste et l'idée côte à côte.

- **FR-018b**: Avec la barre latérale (FR-021), ouvrir une idée en paysage MUST replier la barre et afficher la liste et l'idée côte à côte ; un bouton MUST rouvrir la barre par-dessus la liste ; fermer l'idée MUST réafficher la barre. Choisir une autre liste dans la barre avec une modification non enregistrée MUST demander confirmation, comme FR-016.

**Captures et tests (tranche 4)**

- **FR-019**: La production des captures des stores MUST pouvoir écrire les captures iPad exigées par l'App Store et des captures tablette pour Google Play, en français et en anglais, à partir des mêmes données de démo que les captures téléphone.
- **FR-020**: La suite e2e de l'app MUST comprendre des parcours tablette qui vérifient chaque tranche en portrait et en paysage, rotation comprise, sur un simulateur d'iPad ; la suite existante MUST continuer de passer sur téléphone sans changement de ses parcours.

**Barre latérale (tranche 5)**

- **FR-021**: Sur tablette, quand la fenêtre est assez large pour la barre et une zone principale lisible, l'app MUST présenter une barre latérale à gauche avec, dans l'ordre : ses listes, ses listes suivies, « Mes réservations », « Compte », « Créer une liste » et « Suivre une liste ». Les valeurs de largeur se fixent au plan ; en dessous, l'app garde la mise en page sans barre.
- **FR-022**: Toucher un élément de la barre MUST l'afficher dans la zone principale sans quitter la barre, et le mettre en évidence dans la barre. Les écrans ouverts depuis une liste (réglages, partage, archives, réservations de la liste, idée en portrait) MUST s'ouvrir dans la zone principale.
- **FR-023**: En paysage, la barre MUST rester visible, sauf quand une idée est ouverte (FR-018b) ; en portrait, elle MUST être repliée et s'ouvrir par un bouton, par-dessus la zone principale, et se refermer au choix d'un élément ou au toucher hors d'elle.
- **FR-024**: Au lancement, la zone principale MUST afficher la dernière liste ouverte sur l'appareil par ce compte, sinon sa première liste, sinon sa première liste suivie, sinon l'état vide de l'accueil.
- **FR-025**: La barre MUST refléter sans action de la personne la création, la suppression, le départ, l'abonnement et le désabonnement d'une liste, et le changement de titre d'une liste ; la liste choisie qui disparaît MUST laisser la place à la suivante selon FR-024.
- **FR-026**: La barre MUST garder les règles et les actions de l'accueil du téléphone (création bloquée sans adresse confirmée, fonctionnement hors ligne, ouverture par lien) ; le téléphone MUST garder son accueil et sa navigation actuels.

**Mes réservations (tranche 6)**

- **FR-027**: L'app MUST afficher la liste des réservations faites avec le compte, sur toutes les listes, avec les mêmes informations, le même ordre, les mêmes règles de visibilité (feature 020) et les mêmes textes que la section « Mes réservations » du compte du site.
- **FR-028**: Sur tablette, « Mes réservations » MUST être une entrée de la barre latérale ; sur téléphone, la section MUST s'afficher dans l'écran du compte.
- **FR-029**: Toucher une réservation MUST ouvrir l'idée dans sa liste quand la liste est encore accessible à la personne.

### Key Entities

Aucune donnée nouvelle côté serveur : la feature change la disposition des écrans existants, et l'app affiche des réservations que le site montre déjà. Notions qui apparaissent :

- **Mise en page** : téléphone (une colonne), tablette portrait (barre repliée, grilles, détail en plein écran), tablette paysage (barre visible, grilles ; barre repliée et liste et détail côte à côte quand une idée est ouverte), déterminée par la largeur et l'orientation de la fenêtre de l'app.
- **Élément choisi dans la barre** : une liste, une liste suivie, « Mes réservations » ou « Compte » ; la dernière liste ouverte est retenue sur l'appareil, par compte.
- **Réservation du compte** : une réservation faite avec le compte (idée, liste, prix, type, nom affiché, cadeau commun et sa part), telle que le site la montre dans le compte.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Sur iPad, 100 % des écrans de l'app s'affichent en plein écran, dans les deux orientations, sans cadre d'iPhone, texte coupé ni élément superposé (contrôle écran par écran sur la base de démo).
- **SC-002**: Sur 20 rotations successives pendant une saisie (formulaire d'idée, réservation, participation, message), aucun caractère tapé n'est perdu et l'écran affiché ne change jamais.
- **SC-003**: Sur tablette en portrait, et en paysage sur un écran sans côte à côte, une liste de 12 idées montre au moins 6 idées sans faire défiler l'écran (contre 2 à 3 aujourd'hui).
- **SC-004**: Sur tablette en paysage, passer d'une idée à la suivante prend une seule touche, sans retour à la liste.
- **SC-005**: Sur téléphone, la suite e2e existante passe à l'identique, et aucune capture téléphone des stores ne change hors des écrans touchés par la feature.
- **SC-007**: Sur tablette, passer d'une liste à une autre prend un seul toucher en paysage et deux en portrait (ouvrir la barre, choisir), sans revenir à un accueil.
- **SC-008**: Sur iPad en paysage, au lancement, aucune zone de l'écran ne reste vide au-delà d'un tiers de sa surface quand la personne a au moins une liste (contre environ les deux tiers aujourd'hui).
- **SC-009**: Pour un même compte, « Mes réservations » dans l'app montre exactement les mêmes réservations que la page compte du site.
- **SC-006**: La version compatible tablette est acceptée par l'App Store et Google Play au premier envoi, sans refus lié aux captures ou au fonctionnement sur iPad.

## Assumptions

- Le ticket est de priorité basse : la feature sort dans une version de l'app à part (après 1.2.x), et le site n'est pas touché.
- La largeur de bascule téléphone/tablette suit la convention des tablettes (environ 600 points) ; les largeurs de lecture reprennent celles du site (formulaires, compte, pages de contenu). Les valeurs exactes se fixent au plan.
- Les tablettes visées sont l'iPad (toutes tailles, y compris iPad mini) et les tablettes Android de 8 pouces et plus ; les tablettes de 7 pouces et les écrans pliables prennent la mise en page qui correspond à leur largeur, sans travail particulier.
- Le multitâche de l'iPad (Split View, Slide Over, Stage Manager) est pris en charge par la règle de largeur (FR-003), sans mise en page propre ; l'app n'impose pas le plein écran.
- Le téléphone en paysage reste hors périmètre : même les grands téléphones restent en portrait.
- Les écrans hors de la liste des écrans prioritaires (compte, réglages et partage d'une liste, connexion, pages juridiques, nouveautés, mise à jour) n'ont pas de mise en page propre : ils gagnent seulement une largeur de lecture limitée et centrée.
- Le panneau côte à côte (tranche 3) se limite aux idées d'une liste et à la liste vue en invité. Depuis le 2026-12-02, la barre latérale (tranche 5) joue le rôle de l'accueil sur tablette : elle choisit la liste affichée dans la zone principale.
- La barre latérale ne concerne que la personne connectée ; un invité sans compte qui ouvre un lien public garde l'écran de la liste vue en invité (tranches 2 et 3), sans barre.
- « Mes réservations » demande que l'API expose les réservations du compte (le site les calcule déjà) ; c'est le seul ajout côté serveur, décrit au plan.
- Les textes du produit ne changent pas, sauf l'état vide du panneau de détail (tranche 3) et les libellés de la barre latérale (bouton qui l'ouvre, titres de section), ajoutés en français et en anglais ; « Mes réservations » reprend les textes du site.
- Les fiches des stores (description, mots-clés) ne changent pas, sauf l'ajout des captures tablette.
