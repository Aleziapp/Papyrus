# Papyrus : vos PDF deviennent de vrais livres

Transforme un PDF en livre EPUB lisible dans l'app **Livres** d'Apple. L'outil choisit tout seul :

- **Livre texte** (le PDF contient du vrai texte) : les paragraphes sont recollés, le texte s'adapte à l'écran, et on peut changer la police et la taille dans Livres.
- **BD scannée** (le PDF ne contient que des images) : chaque page devient une page du livre, sans déformation.

Le titre est repris du PDF.

## Utilisation

1. Ouvrez la page de l'outil (en ligne, ou `index.html` sur un ordinateur).
2. Touchez « Choisir un PDF » et attendez la fin de la conversion.
3. Touchez « Ajouter à Livres » : sur iPhone, le menu de partage s'ouvre, choisissez Livres.

Le code de conversion est dans `convertisseur.js`, l'interface dans `index.html`.

Tout se passe sur votre ordinateur : le PDF n'est envoyé nulle part.

## État

- BD : pages en images, mise en page fixe (fait).
- Livres texte, étape 1 : paragraphes recollés, texte ajustable (fait).
- Livres texte, étape 2 : chapitres et table des matières (à venir).
- Couverture : première page du PDF déclarée comme couverture (fait).
- Lecteur intégré : étagère « Reprendre la lecture », page mémorisée, temps restant, réglages taille/police/fond (fait).
- Sur ordinateur : livre ouvert sur deux pages, clic gauche / clic droit ou flèches pour tourner, choix 1 page / 2 pages (gardé même avec un grand texte), page qui se tourne comme un vrai livre avec bruit de papier (qu'on peut couper dans Aa), liste des chapitres.
- Livres texte, étape 3 : finitions, notes de bas de page (à venir).

Bibliothèques incluses dans `lib/` : [pdf.js](https://github.com/mozilla/pdf.js) (Apache 2.0) et [JSZip](https://github.com/Stuk/jszip) (MIT).
- Modifier un PDF (onglet « Modifier ») : corriger un paragraphe existant (l'ancien texte est retiré du PDF), ajouter du texte, une image, une signature, effacer une zone, surligner, puis enregistrer le PDF ou le convertir en livre. Utilise pdf-lib (lib/pdf-lib.min.js, licence MIT).
- Écouter un livre (onglet « Écouter ») : lecture à voix haute avec la voix de l'appareil, phrase surlignée, vitesse, choix de la voix, chapitres, minuterie, reprise là où on s'est arrêté. L'écran reste allumé pendant l'écoute.
- Fichier audio : bouton « ⬇ Fichier audio » dans le lecteur, une voix française gratuite fabrique un MP3 sur l'appareil (voir voix/LISEZMOI.md).
