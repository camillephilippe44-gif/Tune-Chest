# ADR 0004 : Bibliothèques tierces en fichiers séparés

- **Statut** : Acceptée (21/12/2026, validée par Camille et le développeur)

## Contexte

ReelMate utilise :
- `lame.min.js` (encodage MP3), sous **licence LGPL** (`LICENSE-lame.txt`) ;
- `qrcode.min.js` (QR codes, MIT) ;
- `abcjs` 6.2.3 (partitions, MIT), chargé depuis un CDN avec un CDN de secours, et mis en cache par le service worker ;
- un dictionnaire dérivé de chords-db (MIT, `LICENSE-chords-db.txt`).

La LGPL impose que l'utilisateur puisse remplacer la bibliothèque : elle ne doit pas être fusionnée de façon indissociable avec notre code.

## Décision

- Les bibliothèques tierces restent des **fichiers séparés, non modifiés**, regroupés à terme dans `vendor/` avec leur fichier de licence à côté.
- Elles ne sont **jamais intégrées** à un fichier de notre code, même si un build est introduit plus tard (elles seraient exclues du bundle).
- Toute nouvelle dépendance est ajoutée dans `vendor/` avec sa licence, sa version et sa source, notées dans `docs/ARCHITECTURE.md`. Pas de dépendance chargée depuis un CDN sans copie de secours en cache.
- Le déplacement vers `vendor/` met à jour en même temps : les références dans `index.html`, la liste `CORE` de `sw.js` et `deploy.sh`.

## Conséquences

- ➕ Conformité des licences ; mise à jour d'une bibliothèque = remplacement d'un fichier.
- ➖ Quelques fichiers de plus au premier chargement (déjà le cas aujourd'hui).
