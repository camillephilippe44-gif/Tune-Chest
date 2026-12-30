/** Réglages des diagrammes, gardés sur l'appareil et partagés par tous les écrans. */
import { isInstrument } from "../../bridges/chords.js";
import { readSettingText, writeSettingText } from "../../shared/storage.js";

const DEFAULT_INSTRUMENT = "std";
/** Où montrer les diagrammes : valeurs gardées sur l'appareil. */
const NOWHERE = "0";
const ON_TOP = "1";
const ON_BARS = "2";

export const settings = {
  /** Diagrammes des grilles : aucun, en haut, ou au-dessus de chaque mesure. */
  place: readPlace(),
  instrument: readInstrument(),
  /** Déplacer une position : les cordes à vide deviennent un barré (sinon elles restent à vide). */
  makesBarre: readSettingText("tc_dgmo") !== "o",
  /** Les favoris sont transposés dans la tonalité du morceau. */
  favoritesFollowKey: readSettingText("tc_dgfk") !== "0",
};

/** État du bandeau de l'éditeur de grille, oublié à la fermeture de l'appli. */
export const strip = {
  showsFavorites: false,
  removesFavorites: false,
  /** Tonalité du morceau ouvert : `{ pc, sh }` (note, et décalage de sa gamme majeure). */
  key: null,
};

function readPlace() {
  const place = readSettingText("tc_dg");
  return [ON_TOP, ON_BARS].includes(place) ? place : NOWHERE;
}

function readInstrument() {
  const instrument = readSettingText("tc_dgt");
  return isInstrument(instrument) ? instrument : DEFAULT_INSTRUMENT;
}

export function saveSettings() {
  writeSettingText("tc_dg", settings.place);
  writeSettingText("tc_dgt", settings.instrument);
  writeSettingText("tc_dgfk", settings.favoritesFollowKey ? "1" : "0");
}

export function setMakesBarre(makesBarre) {
  settings.makesBarre = makesBarre;
  writeSettingText("tc_dgmo", makesBarre ? "b" : "o");
}

/** Note de départ de la gamme majeure qui a les mêmes notes que la tonalité. */
export const getMajorRoot = ({ pc, sh }) => (((pc - sh) % 12) + 12) % 12;
