/** En-tête d'une partition MusicXML : titre, compositeur, rythme probable. */
import { readText } from "./xml.js";

/** Du plus précis au plus général : « slip jig » avant « jig ». */
const RHYTHMS = [
  "slip jig",
  "single jig",
  "reel",
  "jig",
  "hornpipe",
  "polka",
  "slide",
  "waltz",
  "mazurka",
  "polska",
  "barndance",
  "march",
  "strathspey",
  "slow air",
  "air",
  "set dance",
  "fling",
  "highland",
  "schottische",
  "an dro",
  "gavotte",
  "hanter dro",
  "bourrée",
  "scottish",
];
const RHYTHM_OF_METER = {
  "6/8": "jig",
  "9/8": "slip jig",
  "12/8": "slide",
  "2/4": "polka",
  "3/4": "waltz",
};
const FOUR_BEATS = /^(4\/4|2\/2|C\|?)$/;
/** Au-dessus de cette part de croches pointées, un morceau à quatre temps est un hornpipe. */
const HORNPIPE_DOTTED_SHARE = 0.15;

export function readTitle(score, fileName) {
  const title =
    readText(score, "work > work-title") ||
    readText(score, "movement-title") ||
    readCredit(score) ||
    String(fileName || "Sans titre").replace(/\.[^.]+$/, "");
  return title.replace(/\s+/g, " ").trim();
}

/** Titre écrit en haut de la page. */
function readCredit(score) {
  const credits = [...score.querySelectorAll("credit")];
  const credit = credits.find((other) => readText(other, "credit-type") === "title") || credits[0];
  return readText(credit, "credit-words");
}

export const readComposer = (score) => readText(score, 'identification > creator[type="composer"]');

/** Rythme écrit dans le titre, sinon le plus courant pour cette mesure. */
export function guessRhythm(title, meter, dottedShare) {
  const written = RHYTHMS.find((rhythm) => title.toLowerCase().includes(rhythm));
  if (written) return written;
  if (FOUR_BEATS.test(meter)) return dottedShare > HORNPIPE_DOTTED_SHARE ? "hornpipe" : "reel";
  return RHYTHM_OF_METER[meter] || "";
}
