/**
 * Compare la durée de mes morceaux avec celle de leurs versions sur The Session. Calcul pur, testé
 * par tests/unit/length-check.test.mjs.
 */
import { countPartsAndBars } from "../../../core/tunes/measure-tune.js";

const SINGLE_REEL = "single reel";
const SINGLE_REEL_BARS = 16;
/** Il faut au moins deux versions d'accord, et plus de la moitié. */
const MIN_AGREEING = 2;
const isClear = ({ count, total }) => count >= MIN_AGREEING && count > total / 2;

const getNotes = (abc) =>
  String(abc || "")
    .replace(/^[A-Za-z%].*$/gm, "")
    .replace(/\s+/g, "");

/**
 * Ce qu'il faut faire d'un morceau : `{ bars, parts, isSure }`, ou `null` s'il n'y a rien à changer.
 * `usual` : durée la plus fréquente (core/tunes/usual-length.js). Un nombre réglé à la main n'est pas
 * touché ; une partition retouchée n'est que signalée.
 */
export function compareLength(tune, scores, usual) {
  if (!tune.abc || !usual || !isClear(usual)) return null;
  const { bars, parts } = usual;
  const isSameLength = Number(tune.bars) === bars;
  if (isSameLength && Number(tune.parts) === parts) return null;
  const counted = countPartsAndBars(tune.abc);
  const isByHand =
    Boolean(tune.bars) &&
    (Number(tune.bars) !== counted.bars || Number(tune.parts) !== counted.parts);
  if (isByHand) return null;
  const notes = getNotes(tune.abc);
  const isOriginal = scores.some((abc) => getNotes(abc) === notes);
  return { bars, parts, isSure: isOriginal || isSameLength };
}

/** Change les nombres, jamais la partition. Un reel de 16 mesures s'appelle « single reel ». */
export function applyLength(tune, { bars, parts }) {
  Object.assign(tune, { bars, parts });
  if (tune.rhythm === "reel" && bars === SINGLE_REEL_BARS) tune.rhythm = SINGLE_REEL;
  else if (tune.rhythm === SINGLE_REEL && bars !== SINGLE_REEL_BARS) tune.rhythm = "reel";
}

const simplifyRhythm = (rhythm) => String(rhythm || "").replace(/^single /, "");

/**
 * La fiche d'un morceau qui n'a pas de numéro : même titre, même rythme et même tonalité, et une
 * seule possible. Des airs différents portent le même nom.
 */
export function findOnlyRecord(tune, sameTitle) {
  const found = sameTitle.filter(
    ({ rhythm, key, alts = [] }) =>
      simplifyRhythm(rhythm) === simplifyRhythm(tune.rhythm) &&
      [{ key }, ...alts].some((version) => version.key === tune.key),
  );
  return found.length === 1 ? found[0] : null;
}
