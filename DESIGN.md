# Le Coffre : système de design

**Idée** : la salle des coffres d'une banque privée. On ouvre le coffre avec sa clé, on consulte les fiches, et chaque chiffre garde sa preuve. Le cadran gradué et son aiguille or sont le seul ornement, et ils servent toujours à se repérer.

## Direction
- **Produit** : les archives privées d'une newsletter patrimoniale quotidienne, pour un étudiant en M2 qui lit le matin et révise ensuite.
- **Caractère** : exact, feutré, studieux.
- **Monde** : la salle des coffres (cadran, laiton, registres, fiches).
- **Moments** : le cadran de la semaine sur l'accueil, la carte de révision, le grand cadran d'acier de l'entrée, réglé sur le thème du jour, qui tourne à l'ouverture.
- **Signature** : le trait d'or, une aiguille ou un repère de 3 px qui marque où l'on est (rubrique active, jour choisi, sommaire, progression).

## Règles
- **Couleurs** : une rampe de neutres, trois rôles de texte (`--text`, `--text-2`, `--muted`) et un seul accent, l'or : `--or` pour le texte et les repères, `--or-vif` sur les panneaux encre. Vert et rouge seulement pour les variations de marché et les erreurs. Tous les textes passent le contraste AA dans les deux thèmes.
- **Profondeur** : paliers de surface et filets en thème sombre, ombres neutres et légères en thème clair. Pas de dégradé de teinte, pas de halo.
- **Typographie** : Geist pour le texte et les titres, Geist Mono pour les dates, compteurs et chiffres. Poids 400 à 600, casse de phrase partout, pas d'italique d'emphase, pas de capitales espacées. Polices hébergées dans `polices/`.
- **Espace** : grille de 4 px. Rayons : champs 10 px, cartes 14 px, panneaux 18 px. Aucun bouton en pilule.
- **Icônes** : Phosphor (regular), en sprite SVG dans `index.html`, 18 px, couleur du texte.
- **Mouvement** : une seule courbe, `cubic-bezier(.22, 1, .36, 1)`, de 120 à 320 ms, sur `transform` et `opacity` seulement. Exception : les courbes des marchés se tracent en 900 ms, et le point vert bat tant que la séance est ouverte. Les animations s'arrêtent si le système en demande moins.
- **Textes** : aucun tiret long, aucun point d'exclamation, pas de point final sur les libellés courts.

## Structure
- **Ordinateur** : rail fixe de 88 px, libellés toujours visibles, trait d'or sur la rubrique active. L'aiguille du logo tourne vers la rubrique ouverte.
- **Téléphone** (moins de 860 px) : barre du haut (logo, À propos, thème) et barre d'onglets en bas, qui respecte la zone de sécurité de l'iPhone.
- **Vues** : Aujourd'hui (l'édition et sa fraîcheur, la fiche Focus, la révision en cours et son point faible par thème, les cours en direct avec leur courbe et la valeur choisie en grand, les éditions précédentes, le programme de la semaine), Archives (recherche avec `/`, filtres par thème, calendrier), Lecteur (sommaire, fiche Focus avec sa réponse, marchés, vérifications), Réviser, Modèle du mail, À propos.
- **Personnalisation** : `valeurs.js` choisit et ordonne 4 à 12 valeurs du catalogue `vercel/valeurs.json` (l'accueil les garde dans le navigateur, le mail dans le modèle enregistré). La page Mail a quatre onglets : Contenu, Valeurs, Apparence, Envoi. `volume()` de `modele.js` reprend les règles de `longueurs()` dans `routine/outils.py` : modifier les deux ensemble.
- **Entrée** (`entree.js`) : page de présentation vue sans clé, toujours sombre. Le cadran est un rendu 3D (`images/cadran.webp`, Blender) ; l'aiguille, les jours et l'or du moyeu sont posés dessus en SVG. Les captures (`images/`) viennent de la vraie application ; la question du jour et les cours sont lus en direct. Le formulaire d'accès est un `<dialog>`.
- **États** : squelette pendant le chargement, état vide qui dit quoi faire, erreur avec un bouton Réessayer.

## Fichiers
- `styles.css` : jetons (`:root`) et composants.
- `design-tokens.json` : les mêmes valeurs, extraites de `styles.css`.
- `design-preview.html` : les jetons et les composants réels du site, dans les deux thèmes.

## Accès
La clé d'accès est vérifiée par son empreinte SHA-256 dans `app.js`. Le prénom et l'email restent dans le navigateur. C'est une porte personnelle, pas une protection : le dépôt et le site sont publics.
