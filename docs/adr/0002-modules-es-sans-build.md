# ADR 0002 : Modules ES natifs sans build, en passant par des scripts classiques

- **Statut** : Transition terminée le 23/12/2026 (6.9 β55). Le point 4 (« pas de build ») est remplacé par l'[ADR 0007](0007-code-lisible-et-compilation.md).
- **Voir** : [MIGRATION-ARCHITECTURE.md](../MIGRATION-ARCHITECTURE.md) §2 et §3

## Contexte

Le script principal (1,8 Mo, > 1 400 déclarations globales, 658 `onclick="…"` qui appellent des fonctions globales) ne peut pas passer d'un coup en modules : un module a sa propre portée, et les gestionnaires `onclick` n'y trouveraient plus leurs fonctions.

## Décision

1. **Transition** : découper le script en **scripts classiques** (`<script src>`, sans `defer`, à la fin du `<body>`, dans l'ordre actuel), coupés aux mêmes lignes, sans modifier le code. Les scripts classiques partagent la même portée globale : le comportement est identique.
2. **Cible** : convertir chaque zone en **module ES natif** (`<script type="module">`, `import` / `export` nommés), en commençant par la logique pure (synchro, accords, grilles), testée avec `node --test`.
3. Pendant la transition, un module **s'expose aussi sur `window`** (« pont ») tant que du code ancien l'appelle globalement. Le pont est retiré quand plus rien ne l'utilise.
4. **Pas d'étape de build.** Les fichiers servis sont ceux du dépôt.

## Options écartées

- **Passer directement aux modules** : impossible sans réécrire en une fois les 658 `onclick` et l'ordre d'initialisation (big bang).
- **Build avec esbuild ou Vite dès maintenant** : ajoute Node et npm au flux de Camille, une publication par artefact construit en CI à la place de `deploy.sh`, et un écart entre ce qu'on édite et ce qui tourne. Le gain (minification, moins de requêtes) n'est pas démontré : GitHub Pages sert en HTTP/2 et le service worker met tout en cache.

## Conséquences

- ➕ Chaque étape est une PR courte, réversible par `git revert`.
- ➕ Tests unitaires sans dépendance npm.
- ➖ Plusieurs dizaines de fichiers au premier chargement : la liste `CORE` de `sw.js` doit les contenir tous. `check.py` le vérifie.
- ➖ Piège du *hoisting* au découpage : le code exécuté au chargement doit être regroupé dans un fichier chargé en dernier (`js/legacy/99-start.js`).
- ➖ Un module est toujours différé : le pont `window` ne sert qu'aux appels faits après le démarrage.
- **Réévaluation** : un build (esbuild, sans framework) pourra être proposé par un nouvel ADR si des mesures montrent un premier chargement trop lent ou si l'on dépasse ~60 fichiers.
