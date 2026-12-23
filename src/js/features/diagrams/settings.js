/** Réglages des diagrammes, gardés sur l'appareil et partagés par tous les écrans. */
import { isInstrument } from "../../shared/legacy-chords.js";
import { readSettingText, writeSettingText } from "../../shared/storage.js";

const DEFAULT_INSTRUMENT = "std";

export const settings = {
  /** Diagrammes affichés sous les grilles. */
  areShown: readSettingText("tc_dg") === "1",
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

function readInstrument() {
  const instrument = readSettingText("tc_dgt");
  return isInstrument(instrument) ? instrument : DEFAULT_INSTRUMENT;
}

export function saveSettings() {
  writeSettingText("tc_dg", settings.areShown ? "1" : "0");
  writeSettingText("tc_dgt", settings.instrument);
  writeSettingText("tc_dgfk", settings.favoritesFollowKey ? "1" : "0");
}

export function setMakesBarre(makesBarre) {
  settings.makesBarre = makesBarre;
  writeSettingText("tc_dgmo", makesBarre ? "b" : "o");
}

/** Note de départ de la gamme majeure qui a les mêmes notes que la tonalité. */
export const getMajorRoot = ({ pc, sh }) => (((pc - sh) % 12) + 12) % 12;
