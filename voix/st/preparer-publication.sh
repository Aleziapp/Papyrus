#!/bin/sh
# Prépare la voix Supertonic 3 pour l'Artifact : les fichiers du modèle sont publiés
# en texte base64, découpés en morceaux de 24 Mo (voix-worker.mjs les recolle).
# Source : paquets npm @3sln/donki-lle-voice-multi, -2 et -3 (modèle Supertone/supertonic-3, MIT).
set -e
cd "$(dirname "$0")"
SRC=${1:-/tmp/st-model}
mkdir -p modele && rm -f modele/*.b64.txt
for f in duration_predictor.onnx text_encoder.onnx vector_estimator.onnx vocoder.onnx tts.json unicode_indexer.bin voice.bin; do
  base64 -w0 "$SRC/$f" | split -b 24000000 -d -a 1 - "modele/$f."
  for p in modele/"$f".[0-9]; do mv "$p" "$p".b64.txt; done
done
ls modele | sed 's/\.[0-9]\.b64\.txt$//' | sort | uniq -c
