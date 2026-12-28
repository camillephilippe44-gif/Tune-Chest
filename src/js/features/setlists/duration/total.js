/** Durée d'une setlist. Calcul pur, testé par tests/unit/setlist-duration.test.mjs. */
import { NOTE } from "../items.js";

const USUAL_PRESENTATION = 15;

/** Durée moyenne d'une présentation, en secondes ; `pr` : celle choisie pour cette setlist. */
export const getPresentation = ({ pr: chosen }) => chosen ?? USUAL_PRESENTATION;

/**
 * `lines` : les éléments décrits. Rend `{ total, spoken: présentations, missing: titres sans
 * durée }`. Un titre enchaîné ou présenté sur l'intro n'ajoute pas de
 * temps ; le premier non plus, sauf si sa présentation a une durée (`tr`).
 */
export function measureSetlist(setlist, lines) {
  let spoken = 0;
  let played = 0;
  let missing = 0;
  lines.forEach((line, index) => {
    played += line.duration || 0;
    if (line.k === NOTE) return;
    if (!line.duration) missing += 1;
    if (line.isChained || line.isOnIntro) return;
    const usual = line.num > 1 ? getPresentation(setlist) : 0;
    spoken += setlist.items[index].tr ?? usual;
  });
  return { total: played + spoken, spoken, missing };
}

/** Un champ vidé reprend la durée habituelle ; 0 veut dire « sans présentation ». */
export function writeSeconds(target, name, text) {
  if (text.trim() === "") delete target[name];
  else target[name] = Math.max(0, Math.round(Number(text)) || 0);
}
