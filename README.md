# Convertisseur BD : PDF vers EPUB

Transforme une bande dessinée en PDF (scannée) en livre EPUB lisible dans l'app **Livres** d'Apple.
Chaque page du PDF devient une page du livre, sans déformation. Le titre est repris du PDF.

## Utilisation

1. Téléchargez ce dossier (bouton vert « Code » puis « Download ZIP ») et décompressez-le.
2. Double-cliquez sur `index.html` : la page s'ouvre dans votre navigateur.
3. Déposez votre PDF dans le cadre, attendez la fin, puis cliquez sur « Télécharger ».
4. Envoyez le fichier `.epub` sur votre iPhone (AirDrop, Fichiers ou Mail) et ouvrez-le avec Livres.

Tout se passe sur votre ordinateur : le PDF n'est envoyé nulle part.

## État

- Étape 1 (fait) : pages en images, mise en page fixe, titre repris.
- Étape 2 (à venir) : texte des bulles sélectionnable.
- Étape 3 (à venir) : finitions.

Bibliothèques incluses dans `lib/` : [pdf.js](https://github.com/mozilla/pdf.js) (Apache 2.0) et [JSZip](https://github.com/Stuk/jszip) (MIT).
