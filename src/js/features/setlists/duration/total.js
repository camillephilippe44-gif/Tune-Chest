/** Durée d'une setlist. Calcul pur, testé par tests/unit/setlist-duration.test.mjs. */
import { NOTE, SONG } from "../items.js";

/**
 * Durées moyennes d'une présentation, en secondes : `pr` avant un morceau, `prs` avant une chanson.
 * La setlist peut avoir les siennes ; sinon, celles-ci.
 */
export const USUAL_PRESENTATIONS = { pr: 30, prs: 120 };

/** Un titre ajouté comme chanson peut être un simple morceau : il a alors le nom de son rythme. */
const isSung = ({ k: kind, tag = "chanson" }) => kind === SONG && tag === "chanson";

function getPresentation(setlist, line) {
  const name = isSung(line) ? "prs" : "pr";
  return setlist[name] ?? USUAL_PRESENTATIONS[name];
}

/** Sans durée choisie : rien avant le premier titre, ni si on parle sur la musique. */
export const getUsualPresentation = (setlist, line) =>
  line.num === 1 || line.isChained || line.isOnIntro ? 0 : getPresentation(setlist, line);

/**
 * `lines` : les éléments décrits. Rend `{ total, spoken: présentations, missing: titres sans
 * durée }`. `tr` : durée choisie pour la présentation d'un titre.
 */
export function measureSetlist(setlist, lines) {
  let spoken = 0;
  let played = 0;
  let missing = 0;
  lines.forEach((line, index) => {
    played += line.duration || 0;
    if (line.k === NOTE) return;
    if (!line.duration) missing += 1;
    spoken += setlist.items[index].tr ?? getUsualPresentation(setlist, line);
  });
  return { total: played + spoken, spoken, missing };
}

/** Un champ vidé reprend la durée habituelle ; 0 veut dire « sans présentation ». */
export function writeSeconds(target, name, text) {
  if (text.trim() === "") delete target[name];
  else target[name] = Math.max(0, Math.round(Number(text)) || 0);
}
