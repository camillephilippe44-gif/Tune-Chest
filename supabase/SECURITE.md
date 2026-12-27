# Relecture de sécurité du serveur (21/12/2026)

Faite sur `schema.sql` (export du 21/12/2026) et par des appels à l'API avec la clé publique, en lecture seule.

## Ce qui va bien

- Les 21 tables ont la sécurité par ligne (RLS) activée. Une fonction (`rls_auto_enable`) l'active d'office sur toute nouvelle table.
- Un visiteur non connecté ne peut rien lire. Il peut seulement écrire dans `app_errors` et `feedback` (insertion seule) et appeler `tc_ping`.
- Les données personnelles (synchro, sauvegardes, messages, partages) ne sont lisibles que par leur propriétaire, ou par les deux personnes d'un échange.
- Les déclencheurs `*_fill` remplissent l'expéditeur et le pseudo côté serveur : impossible de se faire passer pour quelqu'un d'autre.
- Chaque champ volumineux a une taille maximale (`*_taille`).
- Les fonctions sensibles (`tc_subs_of`, `tc_push_test_result`, `tc_stats`) refusent les visiteurs.

## Corrigé par `2026-12-21-securite.sql` (appliqué le 21/12/2026)

1. **Droit TRUNCATE** (vider une table entière) accordé par défaut aux visiteurs et aux comptes. L'API ne l'expose pas, mais ce droit est retiré par précaution.
2. **Sessions** : la règle de modification (`with check (true)`) laissait un co-administrateur changer le créateur (`created_by`) d'une session, puis la supprimer. Le créateur est maintenant verrouillé, sauf pour l'administrateur de l'appli.

## Relecture du 27/12/2026 : `2026-12-27-protection.sql` (appliqué le 27/12/2026)

1. **Partages** : la règle de modification laissait un membre changer le propriétaire (`owner`) d'un groupe, puis le supprimer. Le propriétaire est verrouillé.
2. **Invitations** : seul l'état (`status`) d'une ligne de `doc_members` peut être modifié. L'export ne montrait pas les droits par colonne : il les liste maintenant.
3. **Suppression de compte** : `tc_delete_account()` confie les partages et les sessions au membre le plus ancien, puis efface le compte et ses données. L'administrateur ne peut pas supprimer le sien.

**Remplaçants** (`2026-12-27-remplacants.sql`, appliqué le 27/12/2026) : un remplaçant n'est pas membre du groupe. Il lit seulement ses lignes de `band_guests` (la copie d'un concert) et répond par `tc_guest_answer()`. Les membres écrivent la copie, jamais la réponse. Auteur et pseudos viennent du serveur ; un musicien bloqué ne peut pas inviter.

Lecture des données d'un groupe : son propriétaire et ses membres seulement, sans exception pour l'administrateur de l'appli. Qui a accès au tableau de bord Supabase peut en revanche tout lire : limiter ces accès. La page « Confidentialité » (`src/data/privacy.js`) le dit ; la tenir à jour avec le serveur.

## Points connus, acceptés pour l'instant

- **Secret des notifications** (`x-tc-secret`) écrit en clair dans 3 fonctions. Il est masqué dans `schema.sql`. Si un jour il fuit, il faut le changer à la fois dans les fonctions et dans la fonction Edge `tc-push`.
- `tc_roles` est lisible par tous (qui est bêta, honoré ou bloqué) : l'appli en a besoin pour afficher les badges.
- `tc_are_friends` répond « vrai/faux » même à un visiteur : cela ne révèle que l'amitié entre deux identifiants qu'il faudrait déjà connaître.
- `tc_session_rep` : tout compte connecté peut activer le répertoire d'une session. C'est sans danger : l'option est déjà activée par défaut.
- Le destinataire d'un message pouvait modifier son texte (la règle « marquer lu » couvre toute la ligne) : `2026-12-27-messages.sql` (appliqué le 27/12/2026) le limite à `read_at`. L'auteur corrige son message par `tc_edit_message()`.

## Règles pour les développeurs

- Ne jamais mettre dans le dépôt la clé `service_role`, un mot de passe, le secret `x-tc-secret` ou des données d'utilisateurs.
- Toute nouvelle table : RLS (automatique), puis des règles explicites ; vérifier avec la clé publique qu'un visiteur ne lit rien.
- Après un changement dans Supabase, regénérer `schema.sql` (voir `README.md`).
