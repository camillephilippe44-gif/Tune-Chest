# Consignes pour les assistants IA (Claude, Codex, Copilot…)

Ce fichier s'applique à **tout** agent qui modifie ce dépôt. `CLAUDE.md` en reprend l'essentiel pour Claude Code.

## Avant de coder

1. Lire `CLAUDE.md` (façon de travailler, versions, traductions), `docs/ARCHITECTURE.md` (carte du code) et, pour un changement de structure, `docs/MIGRATION-ARCHITECTURE.md` et `docs/adr/`.
2. Repérer la **zone** concernée dans la carte. Une tâche = une zone. Ne pas toucher le reste, même pour « ranger ».

## Pendant

- Modifier `beta/`, jamais la racine (copiée par `tools/deploy.sh`, seulement sur demande de Camille).
- Chaque version de test : `APPV` (`js/legacy/00-version.js` **et** `sw.js`) et `APPL` « x.y βN ».
- Chaque texte visible : sa traduction anglaise ; chaque nouvelle fonction : l'aide FR et EN.
- Tout nouveau fichier chargé au démarrage : dans la liste `CORE` de `beta/sw.js`.
- Toute nouvelle clé de stockage : déclarée dans `beta/js/core/storage.js` (`TC_KEYS`). Rien qui touche l'écran dans `js/core/` ni `js/services/`.
- Pas de nouvelle dépendance, de framework ni d'outil de build sans nouvel ADR accepté.
- Ne jamais écrire dans le dépôt la clé `service_role`, un mot de passe, le secret des notifications ou des données d'utilisateurs.
- Ne jamais tester avec de vrais comptes.

## Avant de rendre la main

```bash
python3 tools/check.py
```

```bash
python3 tests/smoke.py beta
```

Puis rendre compte en quatre points : **ce qui a changé**, **ce qui a été testé**, **ce qui n'a pas pu l'être** et **les risques repérés**. Dire à Camille ce qu'il doit vérifier sur son iPhone.
