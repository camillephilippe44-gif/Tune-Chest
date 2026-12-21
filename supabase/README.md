# Serveur Supabase de ReelMate

La sécurité de l'appli repose sur Supabase : la clé présente dans le code est publique (clé « anon »), donc ce sont les **règles d'accès (RLS)**, les **fonctions SQL** et les **déclencheurs** qui décident qui peut lire ou écrire quoi. Ce dossier en garde une copie lisible et relue.

| Fichier | Contenu |
|---|---|
| `export-schema.sql` | Requête **en lecture seule** qui liste tout le schéma : tables, contraintes, index, RLS, règles, fonctions, déclencheurs, droits. |
| `schema.sql` | Photo du schéma réel, issue de cet export (à regénérer après chaque changement fait dans Supabase). |

## Mettre à jour `schema.sql`

1. Supabase → **SQL Editor** → coller `export-schema.sql` → **Run**.
2. **Export → Download CSV**.
3. Transformer le CSV en `schema.sql` (colonne `ddl`, dans l'ordre), relire le diff, commit.

## Règles

- Un changement de structure (nouvelle table, nouvelle règle, nouvelle fonction) se fait dans l'éditeur SQL **et** est recopié ici dans le même commit que le code qui l'utilise.
- Les textes SQL proposés par l'appli aux administrateurs (`fbSQL`, `errSQL`, `statSQL` dans `beta/index.html`) doivent rester cohérents avec `schema.sql`.
- Ne jamais mettre ici la clé `service_role`, un mot de passe ou des données d'utilisateurs.
