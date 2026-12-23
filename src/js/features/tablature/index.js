/**
 * Dessin de toutes les partitions de l'appli, avec la tablature choisie dans les réglages :
 * - instruments à cordes : chiffres sous la portée, ou à la place de la portée ;
 * - accordéon diatonique et concertina : numéro du bouton écrit sous chaque note.
 */
import { provide } from "../../bridges/registry.js";
import {
  getChoice,
  getStringInstrument,
  getTablatureOptions,
  isTablatureOnly,
  setChoice,
  setTablatureOnly,
  wantsTablatureOnly,
} from "./choice.js";
import { drawScore } from "./drawing/draw-score.js";
import { createLegend } from "./legend.js";
import { addButtonNumbers } from "./model/button-numbers.js";

provide({
  drawScore,
  // Pour les autres écrans, par les ponts js/bridges/.
  tablature: {
    addButtonNumbers: (abc) => addButtonNumbers(abc, getChoice()),
    createLegend: () => createLegend(getChoice()),
    getChoice,
    getOptions: getTablatureOptions,
    getStringInstrument,
    isTablatureOnly,
    setChoice,
    setTablatureOnly,
    wantsTablatureOnly,
  },
});
