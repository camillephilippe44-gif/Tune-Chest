# ADR 0005 : Logique pure en scripts classiques testés, en attendant les modules ES

- **Statut** : Terminée le 23/12/2026 (6.9 β54) : `core/` est en modules ES, remplacée par l'[ADR 0007](0007-code-lisible-et-compilation.md).
- **Précise** : [ADR 0002](0002-modules-es-sans-build.md), point 3 (le « pont » `window`)
- **Voir** : [MIGRATION-ARCHITECTURE.md](../MIGRATION-ARCHITECTURE.md) §3 (étape 5) et §4.3

## Contexte

L'étape 5 sort la logique pure (fusion de la synchro, accords, grilles) pour la tester avec `node --test`. L'ADR 0002 prévoyait des modules ES exposés sur `window` pendant la transition. Or un module est toujours exécuté **après** tous les scripts classiques, et l'ancien code lit déjà ces noms **pendant le chargement** : par exemple `09-stylet-accords.js` lit `DGT` dès son exécution (choix de l'instrument), et le premier affichage (`99-demarrage.js`) peut dessiner une grille. Avec un module, l'appli s'ouvrirait en erreur.

## Décision

1. La logique pure va dans `beta/js/core/*.js` : **scripts classiques**, chargés **avant** `js/legacy/`, mêmes noms globaux, code déplacé tel quel.
2. Ces fichiers n'utilisent **ni le DOM, ni `localStorage`, ni le réseau** : seulement leurs propres noms (et les données de `data/`).
3. Les tests (`tests/unit/*.test.mjs`, `node --test`, zéro dépendance) chargent ces fichiers dans un contexte isolé (`node:vm`, voir `tests/unit/charge.mjs`), exactement comme le navigateur. `tools/check.py` les lance, donc GitHub aussi.
4. Étape 6 : même règle pour `beta/js/services/` (accès aux données sans écran), testé avec un faux Supabase.
5. Le passage en vrais modules (`export`) se fera quand plus aucun code n'a besoin de ces noms au chargement (étape 7 ou 9) : il suffira d'ajouter les `export` et de changer `charge.mjs` en `import`.

## Options écartées

- **Modules ES + pont `window` dès maintenant** : casse l'ouverture de l'appli (lecture de `DGT`, `chSh`… avant l'exécution des modules), sauf à réécrire l'ordre de démarrage.
- **Charger l'ancien code depuis un module (injection des scripts)** : change le moment où tout le code s'exécute, pour un gain nul à ce stade.
- **Dupliquer le code** (une copie module pour les tests, une copie pour l'appli) : deux versions qui divergent.

## Conséquences

- ➕ Aucun changement de comportement ; tests unitaires sans dépendance, lancés à chaque envoi.
- ➕ Une règle simple pour la suite : tout ce qui est dans `js/core/` doit pouvoir se charger seul dans Node.
- ➖ Les noms restent globaux jusqu'au passage en modules.
