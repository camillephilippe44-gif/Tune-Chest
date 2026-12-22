/** Recherche dans l'aide (src/js/features/help/ranking.js). */
import assert from "node:assert/strict";
import test from "node:test";
import { extractWords, rankArticles, splitMatches } from "../../src/js/features/help/ranking.js";

const article = (title, keywords = "", body = "") => ({ title, keywords, body });

test("les mots courants de la question sont ignorés, sauf s'il n'y a qu'eux", () => {
  assert.deepEqual(extractWords("Comment créer une SUITE ?"), ["creer", "suite"]);
  assert.deepEqual(extractWords("comment faire"), ["comment", "faire"]);
  assert.deepEqual(extractWords(" a "), []);
});

test("un mot du titre compte plus qu'un mot-clé, qui compte plus que le texte", () => {
  const inBody = article("Un", "", "<p>une <b>grille</b></p>");
  const inKeywords = article("Deux", "grille accords");
  const inTitle = article("Les grilles");
  const ranked = rankArticles([inBody, inKeywords, inTitle, article("Rien")], ["grille"]);
  assert.deepEqual(ranked, [inTitle, inKeywords, inBody]);
});

test("tous les mots doivent y être ; à partir de trois, un peut manquer", () => {
  const sets = article("Créer une suite", "enregistrer");
  assert.deepEqual(rankArticles([sets], ["suite", "piano"]), []);
  assert.deepEqual(rankArticles([sets], ["suite", "creer", "piano"]), [sets]);
});

test("surligne le début des mots trouvés, accents compris", () => {
  assert.deepEqual(splitMatches("Écouter l’écoute", ["ecou"]), [
    { text: "Écou", isMatch: true },
    { text: "ter l’", isMatch: false },
    { text: "écou", isMatch: true },
    { text: "te", isMatch: false },
  ]);
  assert.deepEqual(splitMatches("Aide", []), [{ text: "Aide", isMatch: false }]);
});
