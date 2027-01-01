# Bibliothèques tierces (non modifiées)

Fichiers d'autres projets, gardés **séparés et intacts** (voir `docs/adr/0004-bibliotheques-tierces-separees.md`). Pour mettre à jour une bibliothèque, on remplace son fichier ; on ne l'intègre jamais à notre code.

| Fichier | Rôle | Projet | Licence |
|---|---|---|---|
| `lame.min.js` | Encodage MP3 des enregistrements (chargé à la demande, aussi dans un Worker) | lamejs, portage JavaScript de LAME — https://lame.sourceforge.io | LGPL, voir `LICENSE-lame.txt` |
| `qrcode.min.js` | QR codes des liens de partage (chargé à la demande) | QRCode.js, davidshimjs — https://github.com/davidshimjs/qrcodejs | MIT (mention en tête du fichier) |

Chargées depuis un CDN (avec mise en cache par le service worker) : abcjs 6.2.3 (MIT), qrcode-generator 1.4.4 et jsQR 1.4.0 (synchronisation par QR), pdf.js 3.11.174 (import de PDF).
Le dictionnaire de positions d'accords (`data/dgdb.js`) est dérivé de chords-db (MIT, `LICENSE-chords-db.txt` à la racine de `src/`).
Les sons des instruments (`sounds/`) viennent de FluidR3 GM (CC BY 3.0, `sounds/LICENSE-FluidR3.txt`).
