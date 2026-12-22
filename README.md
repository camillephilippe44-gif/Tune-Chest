# ReelMate (dépôt Tune-Chest)

Appli web installable pour les musiciens de musique irlandaise.

## Branches et publication

| Branche | Rôle | Adresse |
|---|---|---|
| `beta` | développement et version de test : tout le travail arrive ici | `/Tune-Chest/beta/` |
| `main` | version de tout le monde, mise à jour seulement à la demande de Camille | `/Tune-Chest/` |

Les deux branches ont la même structure : `src/` (le code, une seule fois), `channels/beta/` et `channels/public/` (nom et icônes de chaque version). `tools/build.mjs` assemble l'appli dans `dist/` (jamais versionné). GitHub vérifie chaque envoi, puis `publication.yml` publie le dernier commit vérifié de chaque branche. Voir l'[ADR 0006](docs/adr/0006-branches-et-publication.md).

Numérotation : le numéro affiché est `APPL` (`src/js/legacy/00-version.js`) : « 6.9 β1 », « 6.9 β2 »… en test, « 6.9 » pour tout le monde.

## Contribuer

Voir [CONTRIBUTING.md](CONTRIBUTING.md).
