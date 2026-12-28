/** Durée d'une setlist. Calcul pur, testé par tests/unit/setlist-duration.test.mjs. */
import { NOTE } from "../items.js";

const USUAL_PRESENTATION = 15;

/** Durée moyenne d'une présentation, en secondes ; `pr` : celle choisie pour cette setlist. */
export const getPresentation = ({ pr: chosen }) => chosen ?? USUAL_PRESENTATION;

/** Sans durée choisie : rien avant le premier titre, ni si on parle sur la musique. */
export const getUsualPresentation = (setlist, { num, isChained, isOnIntro }) =>
  num === 1 || isChained || isOnIntro ? 0 : getPresentation(setlist);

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
