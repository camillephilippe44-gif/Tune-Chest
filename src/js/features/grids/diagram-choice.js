/** Choix « ▦ Diagrammes » d'une grille : où les montrer, et pour quel instrument. */
import {
  chooseChordPosition,
  createInstrumentSelect,
  DIAGRAMS_ON_BARS,
  getDiagramPlace,
  setDiagramPlace,
  setInstrument,
  watchChordPress,
} from "../../bridges/diagrams.js";
import { render } from "./templates.js";

/** `onChange` redessine la grille. Rend `{ element, update }`. */
export function createDiagramChoice(onChange) {
  const { choice, place } = render("diagram-choice").refs;
  const instrument = createInstrumentSelect();
  choice.append(instrument);
  // L'instrument choisi est lu par `watchDiagrams`, ici comme dans le bandeau.
  instrument.addEventListener("change", (event) => {
    event.stopPropagation();
    setInstrument(instrument.value);
    onChange();
  });
  place.addEventListener("change", () => {
    setDiagramPlace(place.value);
    onChange();
    update();
  });
  update();
  return { element: choice, update };

  function update() {
    place.value = getDiagramPlace();
    // En haut, le bandeau a déjà ce choix.
    instrument.hidden = place.value !== DIAGRAMS_ON_BARS;
    instrument.value = createInstrumentSelect().value;
  }
}

/** Dans la grille affichée : autre instrument, et appui long pour choisir une autre position. */
export function watchDiagrams(body, { getGrid, onInstrument, onPosition }) {
  body.addEventListener("change", ({ target }) => {
    if (!target.matches("[data-dgsel]")) return;
    setInstrument(target.value);
    onInstrument();
  });
  watchChordPress(body, (chord) => chooseChordPosition(getGrid(), chord, onPosition));
}
