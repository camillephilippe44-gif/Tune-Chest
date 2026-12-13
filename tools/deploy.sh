#!/bin/sh
# Déploiement pour tout le monde : copie la version de test (beta/) vers la version publique (racine).
# Le manifeste reste propre à chaque version (nom « ReelMate β » pour la version de test).
set -e
cd "$(dirname "$0")/.."
for f in index.html sw.js lame.min.js qrcode.min.js qr.svg LICENSE-lame.txt icon-192-3.png icon-512-3.png apple-touch-icon-3.png icon.svg; do
  cp "beta/$f" "$f"
done
grep -o 'APPV="tc-v[0-9]*"' index.html
