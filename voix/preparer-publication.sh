#!/bin/sh
# Les Artifacts Claude ne servent pas les fichiers .onnx et .data :
# on les publie en texte base64, découpé en morceaux de 24 Mo (voix-worker.js les recolle).
set -e
cd "$(dirname "$0")"
for f in fr-gilles-low.onnx piper_phonemize.data; do
  rm -f "$f".*.b64.txt
  base64 -w0 "$f" | split -b 24000000 -d -a 1 - "$f".
  for p in "$f".[0-9]; do mv "$p" "$p".b64.txt; done
done
ls -la *.b64.txt
