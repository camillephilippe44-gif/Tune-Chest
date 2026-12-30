/**
 * Où un enregistrement est rangé (champ `sp`) : session, cours, ou l'un de mes groupes. Choisi tout
 * seul d'après l'appli où l'on enregistre ; se change avec ✏️.
 */
import { findBand, getChosenBand, listBands } from "../../bridges/recorder.js";
import { BAND, getCurrentApp, TEACHING } from "../../shared/apps.js";

const SESSION_PLACE = "s";
const LESSON_PLACE = "e";
export const NO_PLACE = "";
/** Enregistrements d'avant ce classement : leur contexte en dit parfois assez. */
const PLACES_BY_CONTEXT = { session: SESSION_PLACE, cours: LESSON_PLACE };
const LABELS = { [SESSION_PLACE]: "Session", [LESSON_PLACE]: "Cours", [NO_PLACE]: "Non rangés" };
const LEFT_BAND = "Ancien groupe";

export const getPlace = ({ sp: place, ctx: context }) =>
  place ?? PLACES_BY_CONTEXT[context] ?? NO_PLACE;

/** Pour l'appli ouverte, et le groupe choisi en haut de l'écran. */
export function getCurrentPlace() {
  const app = getCurrentApp();
  if (app === TEACHING) return LESSON_PLACE;
  return app === BAND ? (getChosenBand()?.id ?? NO_PLACE) : SESSION_PLACE;
}

export const getPlaceName = (place) => LABELS[place] ?? findBand(place)?.name ?? LEFT_BAND;

/** `[{ value, label }]` à proposer ; `current` : gardé même si j'ai quitté ce groupe. */
export function listPlaces(current = NO_PLACE) {
  const bands = listBands().map(({ id }) => id);
  const places = [NO_PLACE, SESSION_PLACE, ...bands, LESSON_PLACE];
  if (!places.includes(current)) places.push(current);
  return places.map((value) => ({ value, label: value ? getPlaceName(value) : "—" }));
}
