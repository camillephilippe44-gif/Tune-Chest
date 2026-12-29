# Serveur Supabase de ReelMate

La sécurité de l'appli repose sur Supabase : la clé présente dans le code est publique (clé « anon »), donc ce sont les **règles d'accès (RLS)**, les **fonctions SQL** et les **déclencheurs** qui décident qui peut lire ou écrire quoi. Ce dossier en garde une copie lisible et relue.

| Fichier | Contenu |
|---|---|
| `export-schema.sql` | Requête **en lecture seule** qui liste tout le schéma : tables, contraintes, index, RLS, règles, fonctions, déclencheurs, droits. |
| `schema.sql` | Photo du schéma réel, issue de cet export (à regénérer après chaque changement fait dans Supabase). Secrets masqués. |
| `SECURITE.md` | Relecture de sécurité du 21/12/2026 : ce qui va bien, ce qui a été corrigé, les points connus. |
| `2026-12-21-securite.sql` | Corrections issues de cette relecture (appliquées dans Supabase le 21/12/2026). |
| `2026-12-27-protection.sql` | Propriétaire des partages verrouillé, suppression de son compte (`tc_delete_account`). Appliqué le 27/12/2026 ; `schema.sql` reste à regénérer. |
| `2026-12-27-remplacants.sql` | Table `band_guests` : un remplaçant reçoit la copie d'un seul concert (`tc_guest_answer` pour répondre). Appliqué le 27/12/2026 ; `schema.sql` reste à regénérer. |
| `2026-12-27-messages.sql` | Corriger un message envoyé (`tc_edit_message`, `messages.edited_at`) ; le destinataire ne change que « lu ». Appliqué le 27/12/2026 ; `schema.sql` reste à regénérer. |
| `2026-12-27-place.sql` | Moins de sauvegardes par compte (`tc_prune`), statistiques allégées (`tc_ping`). Appliqué le 27/12/2026 ; `schema.sql` reste à regénérer. |
| `2026-12-28-reactions.sql` | Réagir par un smiley à un message reçu (`messages.reaction`) ou à un message de session (table `session_reactions`). Appliqué le 28/12/2026 ; `schema.sql` reste à regénérer. |
| `2026-12-28-administrateurs.sql` | Administrateurs d'un groupe : le créateur les nomme (`tc_doc_set_admin`), ils peuvent inviter et retirer des membres (`tc_can_manage`). |
| `2026-12-29-groupes-et-cours.sql` | Créer un groupe ou une fiche de cours demande le rôle correspondant (ReelMate Band, ReelMate Teach). **Pas encore appliqué.** |

## Mettre à jour `schema.sql`

1. Supabase → **SQL Editor** → coller `export-schema.sql` → **Run**.
2. **Export → Download CSV**.
3. `python3 tools/schema_from_csv.py ~/Downloads/<fichier>.csv` (masque les secrets), relire le diff, commit.

## Règles

- Un changement de structure (nouvelle table, nouvelle règle, nouvelle fonction) se fait dans l'éditeur SQL **et** est recopié ici dans le même commit que le code qui l'utilise.
- Les textes SQL proposés par l'appli aux administrateurs (`fbSQL`, `errSQL`, `statSQL` dans `src/index.html`) doivent rester cohérents avec `schema.sql`.
- Ne jamais mettre ici la clé `service_role`, le secret `x-tc-secret`, un mot de passe ou des données d'utilisateurs.
