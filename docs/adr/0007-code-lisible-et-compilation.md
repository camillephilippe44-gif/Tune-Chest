# ADR 0007 : Code lisible, HTML / CSS / JS séparés, compilation avant publication

- **Statut** : Proposée (22/12/2026). L'objectif vient du développeur ; les moyens ci-dessous sont à valider sur l'écran pilote.
- **Remplacera** : [ADR 0002](0002-modules-es-sans-build.md), point 4 (« pas d'étape de build »), et la fin de l'[ADR 0005](0005-logique-pure-en-scripts-classiques.md)

## Contexte

L'étape 7 a rangé le code par écran, sans le réécrire. Mesures sur la 6.9 β25 : 85 fichiers JavaScript, 1,4 Mo, 2 373 lignes de plus de 200 caractères (jusqu'à 8 492), environ 3 900 balises HTML et 1 975 styles écrits dans le JavaScript. Le développeur demande lisibilité, modularité et simplification : à terme, aucun fichier ne mélange HTML, CSS et JavaScript.

## Décision proposée

1. **Un dossier par écran**, avec des fichiers à rôle unique. L'écran pilote, `src/js/features/random/`, sert de modèle :

   ```
   index.js         point d'entrée : ce que l'écran offre au reste de l'appli
   screen.js        assemble les onglets
   key-die.js       onglet Tonalité
   random-set.js    onglet Suite
   blind-test.js    onglet Blind test
   draw.js          tirages au sort : logique pure, testée
   random.html      gabarits <template>
   random.css       style
   ```

   Le code commun aux écrans réécrits est dans `src/js/shared/` : `dom.js` (gabarits, listes) et `legacy.js`, **seul** fichier autorisé à lire les anciens noms globaux (`S`, `play`, `note`…). Quand une partie du socle est réécrite, seul ce pont change.
2. **Modules ES** (`import` / `export`), au lieu des noms globaux partagés. Un pont `window` reste tant que l'ancien code appelle un écran converti.
3. **esbuild** regroupe et compresse le code dans `tools/build.mjs`, avec *source maps*. C'est une dépendance de développement : rien d'autre n'est ajouté à l'appli.
4. **Règles vérifiées par GitHub** (`tools/check.py`, `npm run format:check`) pour tout dossier qui a un `index.js` : mise en forme par Prettier, 300 lignes au plus par fichier, pas de balise HTML ni de style dans un `.js`, pas de style ni de script dans un `.html`.

## Options écartées

- **Reformater tout le code d'un coup avec Prettier** : les lignes seraient plus courtes, mais les noms d'une lettre et le HTML dans le JavaScript resteraient. Utile au début de chaque conversion, pas comme but.
- **React, Vue ou Svelte** : écarté par l'[ADR 0001](0001-rester-statique-sans-framework.md) ; à rouvrir seulement si l'écran pilote montre que les gabarits HTML ne suffisent pas.

## Conséquences

- ➕ Code lisible, testable, relu par petites demandes de fusion.
- ➖ Contrairement à l'étape 7, le code est **réécrit** : le risque d'erreur est réel. Chaque écran garde donc la comparaison avant / après par gestes réels.

## Mesures sur l'écran pilote

- Avant : 1 fichier de 36 lignes, 9 983 caractères, jusqu'à 1 625 par ligne. Après : 8 fichiers, environ 730 lignes de 100 caractères au plus.
- Compression de tout le JavaScript : 1,46 Mo → 1,34 Mo, et 555 Ko → 518 Ko une fois transmis (gzip), soit **7 % de moins**. L'ancien code était déjà très compact : le gain principal n'est pas la vitesse, c'est de pouvoir écrire du code aéré sans alourdir l'appli.
