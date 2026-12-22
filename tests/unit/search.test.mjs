/** Recherche globale : comparaison de textes (src/js/features/search/matching.js). */
import assert from "node:assert/strict";
import test from "node:test";
import {
  findSnippet,
  joinDetails,
  matches,
  simplify,
} from "../../src/js/features/search/matching.js";

test("les accents, les majuscules et les apostrophes ne comptent pas", () => {
  assert.equal(simplify("L’Été d'Ó"), "l ete d o");
  assert.ok(matches("Seán Ryan’s", simplify("sean ryan's")));
  assert.ok(!matches(undefined, "a"));
});

test("montre la ligne de paroles trouvée, sans les accords", () => {
  const lyrics = "Première ligne\n[Am]Oh [G]the summer time\nFin";
  assert.equal(findSnippet(lyrics, "summer"), "Oh the summer time");
  assert.equal(findSnippet(lyrics, "winter"), "");
  assert.equal(findSnippet("a".repeat(200), "aa").length, 70);
});

test("les détails vides sont sautés", () => {
  assert.equal(joinDetails("reel", "", undefined, "D"), "reel · D");
});
