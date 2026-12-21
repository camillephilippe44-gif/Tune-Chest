# Bilan technique de ReelMate — décembre 2026

Version analysée : `beta/index.html` en `tc-v573` (6.7 β1). Le document a deux parties : la passe de lecture (dette technique), puis l'étude de volumétrie. Les recommandations sont classées par priorité à la fin.

Méthode : analyse automatique du fichier (tailles, fonctions, appels réseau, minuteries, stockage) et lecture des parties sensibles (synchro, sauvegardes, stockage local). Le côté serveur (Supabase : tables, règles RLS, fonctions SQL) **n'est pas dans le dépôt** : il n'a donc pas pu être relu.

---

## 1. Portrait du code

| Mesure | Valeur |
|---|---|
| Taille de `beta/index.html` | 1,87 Mo (615 Ko une fois compressé par GitHub Pages) |
| Script principal | 1,75 Mo, 4 906 lignes, ~1 570 fonctions nommées |
| CSS | 94 Ko |
| Traductions anglaises (`EN2` + `EN`) | 250 Ko, soit 13 % du fichier |
| Aide (`HELP`, FR + EN) | 77 Ko |
| Dictionnaire de positions d'accords (`DGDB`) | 48 Ko |
| Lignes de plus de 1 000 caractères | 192 |
| Variables globales (`let`/`var` au niveau du fichier) | 212 |
| Clés `localStorage` différentes | ~60 (`tc_*`, `sessioncat*`) |
| Tests automatisés | aucun (seulement `tools/check.py` : syntaxe, versions, traductions) |

**Ce qui va bien :**
- Aucune dépendance, aucun outil de compilation : l'appli démarre partout et ne casse pas à cause d'une mise à jour de bibliothèque.
- L'échappement HTML est systématique (`esc()` utilisé ~880 fois). C'est important, vu les 380 `innerHTML` et le contenu venant d'autres utilisateurs (messages, pseudos, catalogues publics).
- La synchro a de vraies protections contre la perte de données : fusion à trois sources (`merge3`), numéro de révision côté serveur (`tc_sync_push`), alertes si un appareil a beaucoup moins de morceaux que le compte, copie `_prev` avant restauration.
- Les minuteries réseau s'arrêtent quand l'appli est en arrière-plan (`document.hidden`).
- Le catalogue TheSession (fichier Git LFS de 24,6 Mo) est déjà géré, avec deux replis (jsDelivr, puis media.githubusercontent.com).

## 2. Passe de lecture : dette technique

### 2.1 Un seul fichier de 1,9 Mo (dette structurelle)
Tout est dans un seul fichier, et les lignes sont très longues : des fonctions entières tiennent sur une ligne (`pseudoRow` fait 4 600 caractères). Conséquences :
- **les relectures de modifications sont presque impossibles** : une petite correction apparaît comme une ligne énorme modifiée ;
- **conflits garantis** dès que deux personnes travaillent en même temps ;
- le téléphone doit analyser 1,75 Mo de JavaScript à chaque démarrage à froid.

Piste : découper en fichiers par domaine (`css/`, `js/grilles.js`, `js/diagrammes.js`, `js/synchro.js`, `js/communaute.js`, `i18n/en.json`, `aide/`…), avec un petit script d'assemblage qui recrée `index.html` au moment de publier. Le site resterait d'un seul tenant pour l'utilisateur. On peut le faire progressivement, en commençant par ce qui est du pur contenu (traductions, aide, `DGDB`, CSS) : 30 % du fichier sans aucun risque pour la logique.

### 2.2 Erreurs avalées sans trace (dette de fiabilité) ⚠️
- **568 `catch(e){}` vides.** Quand quelque chose échoue, rien ne s'affiche et rien n'est enregistré.
- **Aucun gestionnaire global d'erreurs** (`window.onerror`, `unhandledrejection`). Les plantages chez les utilisateurs sont donc invisibles pour vous.

Piste : un petit journal d'erreurs (dernières erreurs gardées sur l'appareil + envoi léger vers une table Supabase `errors` avec version, appareil, message). Ça servira aussi à l'espace d'administration.

### 2.3 Enregistrement local qui peut échouer en silence ⚠️
Les données principales sont enregistrées par `try{localStorage.setItem(PK,JSON.stringify(S))}catch(e){}`. Safari limite le `localStorage` à environ **5 Mo par site**. Une copie `_prev` est aussi gardée, et chaque profil a la sienne. Un gros catalogue (beaucoup d'ABC, de grilles, de notes) peut donc dépasser la limite. L'enregistrement échoue alors **sans prévenir**. La synchro envoie quand même les données en mémoire vers le compte, ce qui limite la casse pour les comptes connectés, mais **un utilisateur sans compte perd ses modifications au prochain lancement**.

Pistes : (1) prévenir l'utilisateur si l'enregistrement échoue ; (2) à terme, passer les données principales dans IndexedDB, déjà utilisé pour le catalogue et les enregistrements, et beaucoup plus spacieux.

### 2.4 Code mort et restes
- 11 fonctions définies mais jamais appelées : `aacAuto`, `commonOf`, `dgSet`, `durf`, `inkPath`, `shiftN`, `slPrint`, `syncRecv`, `syncSend`, `toolSeg`, `wavToAac` (à confirmer une par une avant de les supprimer).
- 3 blocs `if(false)` (notifications désactivées dans `inboxCheck`…).

### 2.5 Lisibilité
- ~300 fonctions ont un nom de 3 lettres ou moins (`q`, `vRow`, `cGet`, `sbF`…). C'est pratique pour l'auteur, mais difficile pour un nouveau venu. Le tableau « Repères dans le code » de `CLAUDE.md` aide. Un glossaire des préfixes (`dg*` diagrammes, `sy*` synchro, `sh*` partages, `ch*` accords, `ts*` TheSession…) serait un bon complément.
- 212 variables globales : n'importe quelle fonction peut modifier n'importe quel état. Le découpage en fichiers (2.1) devrait aller avec un regroupement par domaine.

### 2.6 Serveur non versionné ⚠️
Les tables Supabase, les règles d'accès (RLS), les fonctions `tc_sync_push`, `tc_doc_push`, `tc_doc_create`, `tc_push_*` et la quinzaine de déclencheurs (`tc_prune`, `tc_notify_msg`, `tc_pseudo_sync`, `tc_*_fill`…) **n'existent que dans Supabase**. Personne ne peut relire ces règles, et rien n'empêche de les modifier par erreur. Or la sécurité de l'appli repose entièrement sur elles, puisque la clé dans le code est publique (c'est normal pour Supabase).

Piste : exporter le schéma dans le dépôt (`supabase/schema.sql`, via `supabase db dump` ou l'éditeur SQL), puis le relire. C'est **la première chose à faire avec un développeur**.

---

## 3. Étude de volumétrie

### 3.1 Ce que fait l'appli quand elle est ouverte
Les minuteries réseau, quand l'appli est au premier plan :

| Minuterie | Fréquence | Requêtes |
|---|---|---|
| Synchro (`syncNow`) | 1 min | 1 petite (lecture du n° de révision), plus envoi ou réception du document complet seulement s'il a changé |
| Boîte de réception (`inboxCheck`) | 1 min | ~4 (partages, invitations, messages non lus, demandes d'amis) |
| Listes partagées (`shSyncAll`) | 45 s | 1 par liste partagée |
| Conversation ouverte (`msgLoad`) | quelques secondes | 1 |
| Sauvegarde cloud (`cloudUp`) | 2 min après une modification | 1 copie **complète** des données dans `backups` |
| Catalogue TheSession (`autoDb`) | 1 fois / semaine | téléchargement de 24,6 Mo depuis GitHub (pas Supabase) |

Soit **~6 à 8 requêtes par minute et par utilisateur actif**, presque toutes minuscules.

### 3.2 Projection (offre gratuite Supabase)
Ordres de grandeur, à vérifier sur la page des tarifs Supabase : base de données 500 Mo, trafic sortant 5 Go/mois, 50 000 utilisateurs actifs/mois. Le projet est **mis en pause après une semaine sans activité**.

| Utilisateurs réguliers | Requêtes (pic, 10 % connectés en même temps) | Trafic/mois (estimation) | Verdict |
|---|---|---|---|
| 100 | ~1 req/s | ~0,5 Go | ✅ largement |
| 1 000 | ~12 req/s | ~5 Go | ⚠️ limite du trafic gratuit |
| 10 000 | ~120 req/s | ~50 Go | ❌ offre payante + optimisations |

Hypothèse : 30 min d'utilisation par jour, ~1 Ko par requête de vérification, plus les synchros complètes.

**Le vrai point de vigilance, c'est le stockage des sauvegardes.** Chaque utilisateur a une ligne `sync_state` (tout son document) et, dans `backups`, une copie complète à chaque session de modification. Le déclencheur `tc_prune` ne garde que les 10 dernières par compte.

### 3.3 Mesures réelles (21 décembre 2026)

| Mesure | Valeur |
|---|---|
| Comptes (`members` / `sync_state`) | 15 |
| Base totale | 25 Mo, dont ~12,5 Mo de tables publiques ; le reste est le socle fixe de Supabase (auth, système) |
| Document synchronisé : moyenne / plus gros | 25 Ko / 149 Ko |
| Sauvegardes | 146 (~10 par compte : `tc_prune` fonctionne), 8 Mo, ~55 Ko chacune |
| `backups` dans la base | 10 Mo, soit **80 % des données publiques** |
| Autres tables notables | `sync_state` 784 Ko, `public_catalogs` 496 Ko, `shared_docs` 200 Ko, `push_subs` 128 Ko, `members` 120 Ko |

Remarque : la liste des déclencheurs montre certains noms deux fois (`tc_pub_fill`, `tc_fr_notify`…). C'est normal : `information_schema.triggers` affiche une ligne par événement (INSERT et UPDATE).

**Projection corrigée** : ~0,8 Mo par compte aujourd'hui, dont ~0,55 Mo de sauvegardes. Les 500 Mo gratuits suffisent donc pour **environ 600 comptes** avec des catalogues comme ceux d'aujourd'hui. C'est bien mieux que l'estimation de départ (150), qui supposait des documents de 300 Ko. La marge baissera à mesure que les catalogues grossissent : un compte comme le plus gros actuel (149 Ko) pèse ~1,5 Mo de sauvegardes. Leviers simples si besoin : garder 5 sauvegardes au lieu de 10, ou une seule par jour au-delà des 3 dernières. Chacun divise environ par deux.

Côté iPhone, le plus gros document (149 Ko) est très loin de la limite de 5 Mo du `localStorage` : le risque du 2.3 est réel, mais lointain.

Requête utilisée (lecture seule, à relancer de temps en temps dans l'éditeur SQL) :

```sql
select 'table ' || relname as mesure, pg_size_pretty(pg_total_relation_size(relid)) as valeur
  from pg_catalog.pg_statio_user_tables where schemaname = 'public'
union all select 'base totale', pg_size_pretty(pg_database_size(current_database()))
union all select 'membres', count(*)::text from members
union all select 'comptes synchronisés', count(*)::text from sync_state
union all select 'document moyen', pg_size_pretty(avg(pg_column_size(data))::bigint) from sync_state
union all select 'document le plus gros', pg_size_pretty(max(pg_column_size(data))::bigint) from sync_state
union all select 'sauvegardes (nombre)', count(*)::text from backups
union all select 'sauvegardes (taille)', pg_size_pretty(coalesce(sum(pg_column_size(data)), 0)::bigint) from backups;
```

### 3.4 Côté iPhone
- **Démarrage** : 615 Ko à télécharger (puis en cache grâce au service worker), mais 1,75 Mo de JavaScript à analyser à chaque lancement à froid. Ça passe sur un iPhone récent, c'est plus lent sur un vieux modèle.
- **Stockage** : `localStorage` limité à ~5 Mo (voir 2.3). IndexedDB contient le catalogue TheSession (~25 Mo) et les enregistrements audio. `navigator.storage.persist()` est bien demandé.
- **Données mobiles** : 24,6 Mo par semaine pour le catalogue TheSession. On pourrait ne mettre à jour que si le fichier a changé, ou seulement en Wi-Fi.

---

## 4. Recommandations par priorité

| # | Action | Pourquoi | Effort |
|---|---|---|---|
| 1 | Exporter le schéma Supabase dans `supabase/` et le relire (requête prête : `supabase/export-schema.sql`) | sécurité, personne ne voit les règles aujourd'hui | ½ journée |
| 2 | ~~Mesurer la base et vérifier la purge des `backups`~~ ✅ fait le 21/12 : 25 Mo, purge à 10 sauvegardes active | — | — |
| 3 | ~~Journal d'erreurs~~ ✅ 6.7 β2 : capture globale, table `app_errors` (purge à 30 jours), écran Réglages → Administration → 🐞 Journal d'erreurs | — | — |
| 4 | ~~Alerter si l'enregistrement local échoue~~ ✅ 6.7 : bandeau d'alerte + journal d'erreurs (`svFail`) | — | — |
| 5 | Sortir du fichier ce qui est du contenu : traductions, aide, `DGDB`, CSS | relectures possibles, −30 % de lignes à lire | 1-2 jours |
| 6 | ~~Supprimer le code mort~~ ✅ 6.7 : 5 fonctions retirées ; restent `inkPath`, `shiftN`, `wavToAac`, `slPrint`, `syncRecv`, `syncSend` (sur plusieurs lignes ou mêlées à d'autres définitions, à retirer à la main) | — | — |
| 7 | Regrouper les vérifications de la boîte de réception en un seul appel (fonction SQL) | ÷4 requêtes par minute | ½ journée |
| 8 | Découper la logique en fichiers par domaine | travail à plusieurs | progressif |
| 9 | Premiers tests automatiques sur la fusion de synchro (`merge3`) et l'analyse des accords (`dgParse`) | les deux endroits où une erreur coûte cher | 1-2 jours |
