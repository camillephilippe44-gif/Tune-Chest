# ADR 0001 : Rester une appli statique, sans framework

- **Statut** : Acceptée (21/12/2026, validée par Camille et le développeur)
- **Voir** : [MIGRATION-ARCHITECTURE.md](../MIGRATION-ARCHITECTURE.md) §2

## Contexte

ReelMate (6.7) est une PWA servie par GitHub Pages, avec Supabase pour les comptes et la synchro. Tout le code tient dans `index.html` (1,9 Mo). On veut une architecture modulaire et maintenable à plusieurs, sans casser la prod ni le double environnement `beta/` → racine.

## Décision

- L'appli reste **100 % statique** sur GitHub Pages. Aucun serveur applicatif n'est ajouté : Supabase (base, règles RLS, fonctions SQL, fonction Edge `tc-push`) reste le seul backend.
- **Pas de framework d'interface** (React, Vue, Svelte, Preact…). La structure vient du découpage en modules et de conventions (voir ADR 0002), pas d'une bibliothèque.

## Options écartées

- **Réécriture en Preact ou Svelte** : 1,8 Mo de logique éprouvée à réécrire et retester, un risque élevé de régressions et une longue période où deux applis coexistent. Le gain (composants) est obtenu à moindre coût avec des modules ES et une délégation d'événements.
- **Ajouter un backend (Node, serverless)** : aucun besoin identifié que Supabase ne couvre pas déjà.

## Conséquences

- ➕ Pas d'outillage à installer pour contribuer ; Camille et les agents IA modifient directement les fichiers servis.
- ➕ Déploiement inchangé (`deploy.sh`, GitHub Pages).
- ➖ Pas de composants réactifs « gratuits » : l'interface reste fabriquée par gabarits HTML. Les conventions (`data-action`, `ui/`) doivent compenser.
- Si un jour une partie de l'appli devient très interactive, on pourra réévaluer pour **cette partie seulement**, par un nouvel ADR.
