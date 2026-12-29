# Décisions d'architecture (ADR)

Un ADR (*Architecture Decision Record*) est une page courte qui explique **un choix difficile à défaire** : le contexte, la décision, les autres options et leurs conséquences. On n'en modifie jamais une acceptée : si l'on change d'avis, on en écrit une nouvelle qui la **remplace**.

| N° | Décision | Statut |
|---|---|---|
| [0001](0001-rester-statique-sans-framework.md) | Rester une appli statique, sans framework | Acceptée |
| [0002](0002-modules-es-sans-build.md) | Modules ES natifs sans build, en passant par des scripts classiques | Remplacée par 0007 (point 4) ; transition terminée |
| [0003](0003-donnees-hors-du-code.md) | Sortir les données (traductions, aide, accords) du code | Acceptée |
| [0004](0004-bibliotheques-tierces-separees.md) | Bibliothèques tierces en fichiers séparés | Acceptée |
| [0005](0005-logique-pure-en-scripts-classiques.md) | Logique pure en scripts classiques testés, en attendant les modules ES | Terminée (23/12/2026), remplacée par 0007 |
| [0006](0006-branches-et-publication.md) | Une branche par version, publication par GitHub Actions | Acceptée |
| [0007](0007-code-lisible-et-compilation.md) | Code lisible, HTML / CSS / JS séparés, compilation avant publication | Acceptée |
| [0008](0008-trois-applis.md) | Trois applis (ReelMate, Band, Teach) faites du même code | Acceptée, en version de test |

Statuts : Proposée → Acceptée (validée par Camille) → Remplacée par NNNN.

Modèle : copier un ADR existant, garder les rubriques Contexte / Décision / Options écartées / Conséquences.
