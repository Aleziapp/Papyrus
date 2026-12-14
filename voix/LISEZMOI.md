# Voix intégrée de Papyrus (fichier audio MP3)

Tout tourne dans le navigateur, rien n'est envoyé sur internet.

- `fr-siwis-low.onnx` / `.onnx.json` : voix française Piper « siwis » (qualité basse, 16 kHz),
  publiée par rhasspy/piper (version v0.0.2). Données SIWIS sous licence CC-BY 4.0.
- `phonemiseur.js`, `piper_phonemize.wasm`, `piper_phonemize.data` : transforme le texte en sons
  (piper-tts-web 1.1.2, MIT ; espeak-ng et piper-phonemize, GPL-3.0).
- `ort.wasm.min.js`, `ort-wasm-simd.wasm` : moteur ONNX Runtime Web 1.17.3 (MIT).
- `lamejs.js` : encodeur MP3 (@breezystack/lamejs 1.2.7, LGPL-3.0).
- `voix-worker.js` : le code Papyrus qui assemble le tout, phrase par phrase.

`phonemiseur.js` est le `PhonemizeWebWorker.js` de piper-tts-web, modifié pour s'utiliser
avec `importScripts` (classe exposée en `self.PhonemiseurPiper`).

## Voix utilisée depuis le 14/12/2026 : Supertonic 3, voix « F5 » (dossier `st/`)

- `st/voix-worker.mjs` : fabrique le MP3 (voix n° 4 = F5, vitesse 0,85, pauses de livre audio).
- `st/sherpa-runtime.js`, `st/sherpa-api.js` : moteur sherpa-onnx en WebAssembly (Apache-2.0), repris de @3sln/donki-lle 0.2.2.
- `st/lamejs.mjs` : encodeur MP3 (LGPL-3.0).
- Modèle Supertonic 3 (Supertone, MIT) : non versionné ici (145 Mo). Le recréer depuis les paquets npm
  @3sln/donki-lle-voice-multi, -2 et -3, puis lancer `st/preparer-publication.sh <dossier du modèle>`
  pour produire `st/modele/*.b64.txt`, les fichiers à publier sur l'Artifact.
- L'ancienne voix Piper (fichiers à la racine de `voix/`) n'est plus utilisée.
