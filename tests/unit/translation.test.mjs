/** Traduction en anglais (src/js/features/translation/translator.js). */
import assert from "node:assert/strict";
import test from "node:test";
import { EN2, EP } from "../../src/data/i18n-en.js";
import { createTranslator } from "../../src/js/features/translation/translator.js";

const translate = createTranslator({
  exact: {
    Rythme: "Rhythm",
    "Mes suites": "My sets",
    "Aucun morceau dans la suite": "No tunes in the set",
  },
  patterns: [[/^Ouvrir (.+) maintenant$/, "Open $1 now"]],
});

test("un texte connu est traduit, avec ses espaces autour", () => {
  assert.equal(translate("Rythme"), "Rhythm");
  assert.equal(translate("  Mes\n suites "), "  My sets ");
  assert.equal(translate("Mes\u00a0suites"), "My sets");
  assert.equal(translate("Mes suites (3)"), "My sets (3)");
});

test("un texte inconnu ou vide est rendu tel quel", () => {
  assert.equal(translate("Kesh Jig"), "Kesh Jig");
  assert.equal(translate(" \n "), " \n ");
});

test("un motif garde le nom, ou le traduit s'il est connu", () => {
  assert.equal(translate("Ouvrir Kesh maintenant"), "Open Kesh now");
  assert.equal(translate("Ouvrir Rythme maintenant"), "Open Rhythm now");
});

test("les nombres et les phrases longues sont traduits à l'intérieur d'un texte", () => {
  assert.equal(translate("Kesh · 32 mes."), "Kesh · 32 bars");
  assert.equal(translate("⚠️ Aucun morceau dans la suite !"), "⚠️ No tunes in the set !");
});

test("le dictionnaire de l'appli est lisible", () => {
  const toEnglish = createTranslator({ exact: EN2, patterns: EP });
  assert.equal(toEnglish("🎶 Mes morceaux"), "🎶 My tunes");
  assert.equal(EP.length > 400, true);
});
