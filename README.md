# Tune-Chest
## Version de test et version publique

- `beta/` : version de test (https://camillephilippe44-gif.github.io/Tune-Chest/beta/). Toutes les modifications y sont publiées d'abord. Elle s'installe comme une appli à part (« ReelMate β ») et a son propre cache.
- racine : version publique, celle des utilisateurs. Elle ne change que lors d'un déploiement : `tools/deploy.sh` copie `beta/` vers la racine, puis commit.
