/** Questions posées à la personne (src/js/features/dialogs/questions.js). */
import assert from "node:assert/strict";
import test from "node:test";
import {
  describeDeletion,
  isDangerous,
  isUndoableDeletion,
} from "../../src/js/features/dialogs/questions.js";

test("une suppression dans le catalogue se fait sans question", () => {
  assert.equal(isUndoableDeletion("Supprimer « Kesh » ?"), true);
  assert.equal(isUndoableDeletion("Retirer ce morceau de la suite ?"), true);
  assert.equal(isUndoableDeletion("Remplacer la grille ?"), false);
});

test("ce qui ne s'annule pas demande toujours confirmation", () => {
  for (const subject of ["ce message", "cette session", "ton compte", "Ana de tes amis"]) {
    assert.equal(isUndoableDeletion(`Supprimer ${subject} ?`), false);
  }
});

test("le bouton est rouge pour une action qui fait perdre quelque chose", () => {
  assert.equal(isDangerous("Quitter sans enregistrer ?"), true);
  assert.equal(isDangerous("Ajouter ce morceau ?"), false);
});

test("le bandeau dit ce qui a été supprimé", () => {
  assert.deepEqual(describeDeletion("Retirer « Kesh » ?"), { title: "Retiré", name: "Kesh" });
  assert.deepEqual(describeDeletion("Effacer la note ?"), { title: "Effacé", name: "" });
  assert.deepEqual(describeDeletion("Supprimer «Oh» ?"), { title: "Supprimé", name: "Oh" });
});

test("le titre du morceau ne compte pas dans la question", () => {
  assert.equal(isUndoableDeletion("Supprimer le morceau « The Session Reel » ?"), true);
  assert.equal(isUndoableDeletion("Supprimer la session « Kesh » ?"), false);
});
