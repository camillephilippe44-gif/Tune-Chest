#!/bin/sh
# Déploiement pour tout le monde : copie la version de test (beta/) vers la version publique (racine).
# Les icônes ne sont pas copiées : celles de beta/ sont en noir et blanc avec un β.
# Le manifeste reste propre à chaque version (nom « ReelMate β » pour la version de test).
# Dossiers (migration, voir docs/MIGRATION-ARCHITECTURE.md) : css/, data/, js/, vendor/ sont recopiés en entier ;
# un dossier disparu de beta/ est retiré de la racine.
set -e
cd "$(dirname "$0")/.."
# lame.min.js, qrcode.min.js et LICENSE-lame.txt sont dans vendor/ depuis la 6.8 (étape 3). Les anciennes copies
# à la racine restent une version (pages déjà ouvertes pendant le déploiement) : à supprimer au déploiement suivant.
for f in index.html sw.js qr.svg LICENSE-chords-db.txt; do
  if [ -f "beta/$f" ]; then cp "beta/$f" "$f"; fi
done
for d in css data js vendor; do
  rm -rf "$d"
  if [ -d "beta/$d" ]; then cp -R "beta/$d" "$d"; fi
done
grep -ho 'APPV="tc-v[0-9]*"' index.html js/legacy/00-version.js 2>/dev/null || true
