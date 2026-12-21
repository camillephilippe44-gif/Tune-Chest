# Tune-Chest
## Version de test et version publique

- `beta/` : version de test (https://camillephilippe44-gif.github.io/Tune-Chest/beta/). Toutes les modifications y sont publiées d'abord. Elle s'installe comme une appli à part (« ReelMate β ») et a son propre cache.
- racine : version publique, celle des utilisateurs. Elle ne change que lors d'un déploiement : `tools/deploy.sh` copie `beta/` vers la racine, puis commit.

Numérotation (depuis 5.0) : le numéro affiché est `APPL` dans index.html (5.0, 5.1…). Dans la version de test, les étapes intermédiaires s'appellent « 5.1 β1 », « 5.1 β2 »… ; au déploiement, `APPL` devient « 5.1 » et on ajoute le code `APPV` dans `VMAP`.

## Contribuer

Voir [CONTRIBUTING.md](CONTRIBUTING.md) : structure du projet, façon de travailler, vérifications automatiques (`python3 tools/check.py`).
