/** Prénoms des musiciens d'un groupe, montrés à la place des pseudos (js/features/band/). */
import { app } from "./registry.js";

/** Fenêtre des musiciens d'un groupe de Band : instruments, mélodie ou accompagnement. */
export const openBandMusicians = (band, onClose) => app.openBandMusicians(band, onClose);
/** Leurs pseudos ou leurs noms, sans les remplaçants. */
export const listBandMusicians = (band) => app.listBandMusicians(band);

/** Prénom, suivi du début du nom si deux musiciens ont le même. */
export const getMusicianFirstName = (name) => app.getBandFirstName(name);
/** Le pseudo de celui dont on a écrit le prénom, sinon le nom écrit. */
export const findMusicianByFirstName = (name) => app.findBandMusicianByName(name);
/** Texte qui réunit plusieurs musiciens, « remi44, Tom » : avec leurs prénoms, et le contraire. */
export const writeFirstNames = (text) => app.writeBandFirstNames(text);
export const readFirstNames = (text) => app.readBandFirstNames(text);
/** Demande les prénoms de ces comptes ; rend vrai s'il y a du nouveau. */
export const loadNamesOf = (userIds) => app.loadBandNamesOf(userIds);
/** Pareil, à partir des pseudos. */
export const loadNamesOfPseudos = (pseudos) => app.loadBandNamesOfPseudos(pseudos);
