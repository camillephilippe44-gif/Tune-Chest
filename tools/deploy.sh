#!/bin/sh
# Déploiement pour tout le monde : copie la version de test (beta/) vers la version publique (racine).
# Les icônes ne sont pas copiées : celles de beta/ sont en noir et blanc avec un β.
# Le manifeste reste propre à chaque version (nom « ReelMate β » pour la version de test).
set -e
cd "$(dirname "$0")/.."
for f in index.html sw.js lame.min.js qrcode.min.js qr.svg LICENSE-lame.txt LICENSE-chords-db.txt; do
  cp "beta/$f" "$f"
done
grep -o 'APPV="tc-v[0-9]*"' index.html
