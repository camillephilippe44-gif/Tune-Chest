# ADR 0008 : Trois applis (ReelMate, Band, Teach) faites du même code

- **Statut** : Acceptée (29/12/2026), en version de test ; à confirmer à l'usage.

## Contexte

ReelMate réunissait trois espaces (Session, Groupe, Enseignement). Le menu s'est rempli, alors que la plupart des musiciens ne se servent que du premier. Camille veut une appli légère pour tous, et maîtriser qui utilise les groupes et les cours.

## Décision

1. **Trois applis à trois adresses** : `/Tune-Chest/` (ReelMate), `band/` (ReelMate Band) et `teach/` (ReelMate Teach). En test, les mêmes sous `/Tune-Chest/beta/`. Même compte, mêmes données.
2. **Un seul code** dans `src/`. `tools/build.mjs` copie le programme dans `band/` et `teach/` ; `channels/<canal>/band|teach/` ne contient que le manifeste, les icônes et le QR code. L'appli lit son adresse pour savoir laquelle elle est (`src/js/shared/apps.js`).
3. **Accès** (`features/navigation/access.js`) : ReelMate est ouverte à tous. Band et Teach s'ouvrent avec un rôle donné dans la Modération, ou en acceptant l'invitation d'un groupe ou d'un professeur. Créer un groupe ou une fiche d'élève demande le rôle. Les autres voient une page d'accès (`features/access/`). Le dernier droit connu est gardé sur l'appareil, pour jouer sans réseau.
4. **Chaque appli a son cache** hors connexion (`src/sw.js`) et ne touche pas à ceux des autres.

## Options écartées

- **Trois dépôts ou trois codes** : chaque correction serait à faire trois fois.
- **Garder les espaces, avec un menu plus court** : l'appli resterait chargée pour ceux qui jouent seulement en session.
- **Un petit espace de groupe dans ReelMate** (suites en commun) : reporté, à décider à l'usage.

## Conséquences

- Sur iPhone, chaque icône a sa propre mémoire : il faut se connecter une fois dans chacune, et les enregistrements du dictaphone restent dans l'appli où ils ont été faits. Vérifié sur iOS 27 : base, cache, cookies et fichiers sont tous séparés. Les fiches, elles, suivent le compte : la liste est commune depuis la 6.44.
- Un écran qui envoie vers un onglet d'une autre appli l'ouvre à cet onglet (`#tab=…`).
- Le contrôle est fait par l'appli. `supabase/2026-12-29-groupes-et-cours.sql` l'ajoute sur le serveur, une fois appliqué.
