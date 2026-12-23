# Consignes pour les assistants IA (Claude, Codex, Copilot…)

Ce fichier s'applique à **tout** agent qui modifie ce dépôt. `CLAUDE.md` en reprend l'essentiel pour Claude Code.

## Avant de coder

1. Lire `CLAUDE.md` (façon de travailler, versions, traductions), `docs/ARCHITECTURE.md` (carte du code) et, pour un changement de structure, `docs/adr/`.
2. Repérer la **zone** concernée dans la carte. Une tâche = une zone. Ne pas toucher le reste, même pour « ranger ».

## Pendant

- Travailler sur la branche `beta`, dans `src/`. `main` = version de tout le monde, seulement sur demande de Camille.
- Tout le code suit les règles de `docs/adr/0007-code-lisible-et-compilation.md` (HTML, CSS et JS séparés, noms explicites, fonctions courtes). Un écran n'importe jamais un autre écran : il passe par `js/bridges/`.
- Chaque version de test : `VERSION_CODE` et `VERSION_LABEL` « x.y βN », dans `src/js/version.js`.
- Chaque texte visible : sa traduction anglaise ; chaque nouvelle fonction : l'aide FR et EN.
- Tout nouvel écran : dans `src/js/main.js`, son style dans `src/css/main.css`. Un fichier de plus chargé par `index.html` : aussi dans la liste `CORE` de `src/sw.js`.
- Toute nouvelle clé de stockage : déclarée dans `src/js/core/storage.js` (`TC_KEYS`). Rien qui touche l'écran dans `js/core/` ni `js/services/`.
- Outils de développement autorisés : esbuild et Prettier. Pas d'autre dépendance ni de framework sans nouvel ADR accepté.
- Ne jamais écrire dans le dépôt la clé `service_role`, un mot de passe, le secret des notifications ou des données d'utilisateurs.
- Ne jamais tester avec de vrais comptes.

## Avant de rendre la main

```bash
python3 tools/check.py
```

```bash
node tools/build.mjs && python3 tests/smoke.py dist
```

Puis rendre compte en quatre points : **ce qui a changé**, **ce qui a été testé**, **ce qui n'a pas pu l'être** et **les risques repérés**. Dire à Camille ce qu'il doit vérifier sur son iPhone.
