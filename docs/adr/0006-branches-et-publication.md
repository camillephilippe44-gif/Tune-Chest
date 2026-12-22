# ADR 0006 : Une branche par version, publication par GitHub Actions

- **Statut** : Acceptée (22/12/2026, demande du développeur transmise par Camille)
- **Remplace** : le circuit « `beta/` recopié à la racine par `tools/deploy.sh` »

## Contexte

Le dépôt contenait deux copies de l'appli : `beta/` (test) et la racine (tout le monde). Chaque publication dupliquait tout le code, et l'historique git ne montrait pas ce qui changeait entre les deux.

## Décision

1. Une seule copie du code, dans `src/`. Branche `beta` = version de test, branche `main` = version de tout le monde. Publier pour tout le monde = fusionner `beta` dans `main`.
2. Seuls le manifeste et les icônes diffèrent : `channels/beta/` et `channels/public/`.
3. GitHub Actions publie les deux branches sur un seul site : les adresses `/Tune-Chest/` et `/Tune-Chest/beta/` **ne changent pas**. C'est indispensable : les données des utilisateurs (`localStorage`, IndexedDB) et les applis installées sont liées à l'adresse.
4. On ne publie que le dernier commit **vérifié** de chaque branche.

## Options écartées

- **Une branche servie directement par GitHub Pages** : Pages ne sert qu'une seule branche ; la version de test aurait dû changer d'adresse.
- **Un second dépôt pour la version de test** : deux historiques à synchroniser.

## Conséquences

- ➕ Plus de code en double ; `git diff main beta` montre exactement ce que la prochaine publication apportera.
- ➖ Un réglage à faire une fois : Settings → Pages → Source = « GitHub Actions ».
- ➖ GitHub Pages garde une copie de chaque adresse jusqu'à 10 minutes : après une publication, l'ancienne page peut réclamer des fichiers disparus. `tools/build.mjs` ajoute donc la version aux adresses (`?v=tc-vNNN`) et `src/js/features/fresh-page/` recharge la page une fois si elle n'est pas à jour.
- ➖ Retour en arrière : `git revert` sur la branche concernée, puis republication automatique.
