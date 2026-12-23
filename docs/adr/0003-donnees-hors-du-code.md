# ADR 0003 : Sortir les données (traductions, aide, accords) du code

- **Statut** : Acceptée (21/12/2026, validée par Camille et le développeur)

## Contexte

Environ 350 Ko du script sont des **données**, pas de la logique : traductions anglaises `EN2` / `EP` (257 Ko sur **une seule ligne**), aide FR/EN `HELP` (45 Ko), dictionnaire de positions d'accords `DGDB` (48 Ko sur une ligne, d'après chords-db, MIT). Ajouter une traduction produit un diff de 257 Ko, illisible et source de conflits à chaque PR.

## Décision

- Déplacer ces données dans `data/i18n-en.js`, `data/help.js` et `data/dgdb.js`, chargés **avant** le code, avec les **mêmes noms globaux** au début (aucun changement de logique).
- Écrire `EN2` avec **une entrée par ligne, triée** : un ajout de traduction = une ligne de diff.
- Garder du JavaScript (`const EN2 = {…}`) plutôt que du JSON chargé par `fetch` : chargement synchrone comme aujourd'hui, mise en cache par le service worker, aucun changement d'ordre d'initialisation.
- `data/dgdb.js` porte en tête la mention de la licence MIT de chords-db (`LICENSE-chords-db.txt`).

## Options écartées

- **Fichiers JSON + `fetch`** : rend le démarrage asynchrone, alors que tout le code suppose ces données disponibles immédiatement.
- **Garder les données dans `index.html`** : c'est la principale source de diffs illisibles.

## Conséquences

- ➕ Les traductions et l'aide peuvent être relues, voire confiées à quelqu'un d'autre, sans toucher au code.
- ➖ `tools/i18n_check.py` et `tools/check.py` doivent lire plusieurs fichiers.
- ➖ Trois fichiers de plus à précharger dans `sw.js`.

## Précision à la mise en œuvre (21/12/2026, étape 2)

Les entrées de `EN2` sont **une par ligne, mais dans l'ordre d'origine, pas triées** : l'ordre départage les remplacements partiels de même longueur (`ESUB`), donc un tri aurait pu changer certaines traductions. Les nouvelles entrées s'ajoutent à la fin.

**Depuis le 23/12/2026 (6.9 β51)** : `data/i18n-en.js` est un module (`export const EN2, EP`), lu seulement par `features/translation/` ; il n'a plus de noms globaux.
