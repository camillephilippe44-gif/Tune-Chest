/** Bloc de diagrammes choisi : ajouter les accords de la feuille, changer ou retirer un diagramme. */
import { notify } from "../../../bridges/common.js";
import {
  createInstrumentSelect,
  findPosition,
  getInstrument,
  setInstrument,
} from "../../../bridges/diagrams.js";
import { listUsualChords } from "../../../bridges/sheet.js";
import { createChordName } from "../../../bridges/songs.js";
import { stripChordTiming } from "../../../shared/chord-timing.js";
import { SILENCE } from "../../../shared/music/bar-places.js";
import { createButton } from "../button.js";
import { addDiagram, changeDiagram, createNewDiagram } from "../element-actions.js";
import { listWrittenChords } from "../elements.js";
import { render } from "../templates.js";

const NO_POSITION = "Aucune position connue pour cet accord : crée-la avec « ＋ Créer un accord ».";

export function createDiagramSettings(editor, element) {
  const { diagramId } = editor.state.selection;
  const diagram = diagramId && element.d.find(({ id }) => id === diagramId);
  return diagram ? createDiagramMenu(editor, element, diagram) : createChoice(editor, element);
}

function createDiagramMenu(editor, element, diagram) {
  const { content, refs } = render("diagram-settings");
  refs.name.textContent = diagram.n;
  refs.change.addEventListener("click", () => changeDiagram(editor, element.id, diagram));
  refs.remove.addEventListener("click", () => {
    element.d = element.d.filter((other) => other !== diagram);
    editor.state.selection = { elementId: element.id };
    editor.update();
  });
  return content;
}

function createChoice(editor, element) {
  const { content, refs } = render("diagram-choice");
  const instrument = createInstrumentSelect();
  instrument.addEventListener("change", (event) => {
    setInstrument(event.target.value);
    editor.redraw();
  });
  refs.instrument.replaceWith(instrument);
  refs.create.addEventListener("click", () => createNewDiagram(editor, element.id));

  const written = listSheetChords(editor);
  const isShown = (name) => element.d.some(({ n, t }) => n === name && t === getInstrument());
  const chords = (written.length ? written : listUsual(editor)).filter((name) => !isShown(name));
  if (!chords.length) {
    refs.suggestions.remove();
    return content;
  }
  refs.help.textContent = written.length
    ? "Accords de la feuille : touche pour ajouter"
    : "Touche un accord pour l’ajouter";
  refs.chords.append(...chords.map((name) => createButton(createChordName(name), () => add(name))));
  return content;

  function add(name) {
    const position = findPosition(editor.getSheet(), name);
    if (!position) {
      notify(NO_POSITION);
      return;
    }
    addDiagram(element, name, position);
    editor.update();
  }
}

const listUsual = (editor) => listUsualChords(editor.getKey()).map(editor.showChord);

function listSheetChords(editor) {
  const names = listWrittenChords(editor.getElements()).map(stripChordTiming);
  const chords = names.filter((name) => name !== SILENCE).map(editor.showChord);
  return [...new Set(chords)];
}
