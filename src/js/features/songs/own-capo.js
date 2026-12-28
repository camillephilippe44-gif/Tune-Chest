/** Mon capo sur une chanson du groupe, gardé sur mon appareil : les autres ont le leur. */
import { enableCapo, setOwnCapoFret } from "./view-settings.js";

export function chooseOwnCapo(song, fret) {
  setOwnCapoFret(song, fret);
  enableCapo(song, fret > 0);
}
