/** Partition affichée d'un morceau : avec ses accords, ou à défaut ceux de sa grille. */
import { getShownAbc } from "../../../shared/legacy-tune.js";
import { hasWrittenChords, removeWrittenChords } from "../../../shared/music/written-chords.js";
import { hasGrid, listGrids } from "../model/tune-grids.js";
import { writeChordsInScore } from "./write-chords.js";

/** La partition enregistrée ne change pas. `tune.chHide` : la personne a caché les accords. */
export function getDisplayedAbc(tune) {
  const abc = getShownAbc(tune);
  if (tune.chHide) return removeWrittenChords(abc);
  if (hasWrittenChords(abc) || !hasGrid(tune)) return abc;
  return writeChordsInScore(abc, listGrids(tune)[0]) || abc;
}
