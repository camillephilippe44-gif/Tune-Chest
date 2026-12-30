/** Ce qu'on fait à un élément de la feuille : ajouter, déplacer, dupliquer, supprimer. */
import { toast } from "../../bridges/common.js";
import { findPosition, getInstrument, openChordEditor } from "../../bridges/diagrams.js";
import { createRandomId } from "../../shared/ids.js";
import { last } from "../../shared/lists.js";
import { BARS, copyElement, createElement, DIAGRAMS, SCORE } from "./elements.js";
import { createBlankScore } from "./score-block.js";

/** Ajoute un élément sous celui qui est choisi, sinon à la fin. Rend l'élément. */
export const addElement = (editor, kind, barCount) =>
  insertElement(editor, createElement(kind, barCount, editor.state.blockSplit));

/** Portée de `barCount` mesures vides : même tonalité et même chiffrage que la portée d'avant. */
export function addScoreBlock(editor, barCount) {
  const previous = last(editor.getElements().filter(({ k: kind }) => kind === SCORE));
  const { rhythm, keys } = editor.getSubject();
  const abc = createBlankScore({ barCount, previous: previous?.abc, rhythm, key: keys[0] });
  return insertElement(editor, { ...createElement(SCORE), abc });
}

function insertElement(editor, element) {
  const { state } = editor;
  const elements = editor.getElements();
  const { k: kind } = element;
  const { elementId, barIndex } = state.selection || {};
  const isAfter = elementId && barIndex == null;
  const position = elements.findIndex(({ id }) => id === elementId) + 1;
  elements.splice(isAfter && position ? position : elements.length, 0, element);

  if (kind === BARS) state.selection = { elementId: element.id, barIndex: 0, part: 0 };
  else state.selection = kind === DIAGRAMS ? { elementId: element.id } : null;
  Object.assign(state, { lastPart: null, choice: "" });
  editor.update();
  return element;
}

export function swapElement(editor, step) {
  const elements = editor.getElements();
  const index = elements.indexOf(editor.getSelectedElement());
  if (!elements[index + step]) return;
  [elements[index], elements[index + step]] = [elements[index + step], elements[index]];
  editor.update();
}

export function duplicateElement(editor) {
  const elements = editor.getElements();
  const element = editor.getSelectedElement();
  const copy = copyElement(element);
  elements.splice(elements.indexOf(element) + 1, 0, copy);
  editor.state.selection = { elementId: copy.id };
  editor.update();
}

export function removeElement(editor) {
  const elements = editor.getElements();
  elements.splice(elements.indexOf(editor.getSelectedElement()), 1);
  editor.state.selection = null;
  editor.update();
}

// Diagrammes
const ADD_LABEL = "＋ Ajouter à la feuille";

export function addDiagram(element, chord, position) {
  element.d.push({ id: createRandomId("d"), n: chord, f: position, t: getInstrument() });
}

/** Ajoute le diagramme de l'accord choisi au dernier bloc de diagrammes, créé si besoin. */
export function addChordDiagram(editor, chord) {
  openChordEditor({
    chord,
    position: findPosition(editor.getSheet(), chord),
    isLocked: true,
    confirmLabel: ADD_LABEL,
    onConfirm(name, position) {
      const elements = editor.getElements();
      let block = last(elements.filter(({ k: kind }) => kind === DIAGRAMS));
      if (!block) {
        block = createElement(DIAGRAMS);
        elements.push(block);
      }
      addDiagram(block, name, position);
      editor.update();
      toast("▦ Diagramme ajouté", name);
    },
  });
}

export function createNewDiagram(editor, elementId) {
  openChordEditor({
    confirmLabel: ADD_LABEL,
    onConfirm(name, position) {
      const element = editor.findElement(elementId);
      if (!element) return;
      addDiagram(element, name, position);
      editor.update();
    },
  });
}

export function changeDiagram(editor, elementId, diagram) {
  openChordEditor({
    chord: diagram.n,
    position: diagram.f,
    instrument: diagram.t,
    isLocked: true,
    confirmLabel: "✔ Utiliser cette position",
    onConfirm(name, position) {
      const current = editor.findElement(elementId)?.d.find(({ id }) => id === diagram.id);
      if (!current) return;
      Object.assign(current, { f: position, t: getInstrument() });
      editor.update();
    },
  });
}
