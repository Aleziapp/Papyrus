# Convertisseur BD : PDF vers EPUB

Transforme un PDF en livre EPUB lisible dans l'app **Livres** d'Apple. L'outil choisit tout seul :

- **Livre texte** (le PDF contient du vrai texte) : les paragraphes sont recollés, le texte s'adapte à l'écran, et on peut changer la police et la taille dans Livres.
- **BD scannée** (le PDF ne contient que des images) : chaque page devient une page du livre, sans déformation.

Le titre est repris du PDF.

## Utilisation

1. Téléchargez ce dossier (bouton vert « Code » puis « Download ZIP ») et décompressez-le.
2. Double-cliquez sur `index.html` : la page s'ouvre dans votre navigateur.
3. Déposez votre PDF dans le cadre, attendez la fin, puis cliquez sur « Télécharger ».
4. Envoyez le fichier `.epub` sur votre iPhone (AirDrop, Fichiers ou Mail) et ouvrez-le avec Livres.

Tout se passe sur votre ordinateur : le PDF n'est envoyé nulle part.

## État

- BD : pages en images, mise en page fixe (fait).
- Livres texte, étape 1 : paragraphes recollés, texte ajustable (fait).
- Livres texte, étape 2 : chapitres et table des matières (à venir).
- Couverture : première page du PDF déclarée comme couverture (fait).
- Livres texte, étape 3 : finitions, notes de bas de page (à venir).

Bibliothèques incluses dans `lib/` : [pdf.js](https://github.com/mozilla/pdf.js) (Apache 2.0) et [JSZip](https://github.com/Stuk/jszip) (MIT).
