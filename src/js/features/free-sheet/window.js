/** Fenêtre d'une grille libre : une feuille vierge où poser des mesures, des titres et du texte. */
import { updateCssVariables, setTextOrRemove } from "../../shared/dom.js";
import { saveData, stopPlayback } from "../../bridges/common.js";
import {
  areDiagramsShown,
  chooseChordPosition,
  toggleDiagrams,
  watchChordPress,
} from "../../bridges/diagrams.js";
import { canUseSongCapo, createSongCapo, fitSlantedCells } from "../../bridges/sheet.js";
import { syncSharedDocuments } from "../../bridges/sharing.js";
import { keepScreenOn } from "../../bridges/songs.js";
import { enablePinchZoom } from "../../shared/pinch-zoom.js";
import { createDiagrams } from "./diagram-strip.js";
import { watchHandles } from "./drag.js";
import { ANNOTATE, createEditor, NO_INK, WRITE_CHORDS } from "./editor.js";
import { createElement, INK } from "./elements.js";
import { mountHandwriting } from "./handwriting.js";
import { createInkLayer } from "./ink-layer.js";
import { watchKeyboard } from "./keyboard.js";
import { createAddButtons } from "./panels/add-buttons.js";
import { createBarPanel } from "./panels/bar-panel.js";
import { createElementPanel } from "./panels/element-panel.js";
import { createInkPanel } from "./panels/ink-panel.js";
import { mountSheetEditing, watchDrawnSplits } from "./sheet-editing.js";
import { describeSetShift } from "./set-capos.js";
import { createSheet } from "./sheet-view.js";
import { chooseStart, createSheetChoice } from "./sheet-choice.js";
import {
  convertOldGrid,
  findShared,
  findShownSheet,
  findSubject,
  getSheet,
  removeSheet,
} from "./subject.js";
import { getTextSize, zoomText } from "./text-size.js";
import { render } from "./templates.js";

const WRITING_SIZE = 20;
/** Largeur d'une feuille sur téléphone : au-delà, le texte grandit avec elle. */
const PHONE_WIDTH = 359;
const [SMALLEST_SCALE, LARGEST_SCALE] = [0.85, 1.8];

let closeOpened = null;

/**
 * `id` et `owner` : voir `findSubject` ; sans `owner`, la grille que je regarde. `onClose` est
 * appelée quand la fenêtre se ferme. Une feuille vide s'ouvre pour écrire ; sans aucune grille sur
 * un set, je commence la mienne.
 */
export function openFreeSheet(id, { owner, isEditing = false, onClose = () => {} } = {}) {
  stopPlayback();
  const reopen = (options) => openFreeSheet(id, { ...options, onClose });
  const shown = findShownSheet(id);
  if (findShared(id) && !owner && !shown) {
    chooseStart(id, reopen);
    return;
  }
  const target = { id, owner: owner || shown?.owner };
  const opened = findSubject(target);
  if (!opened) return;
  convertOldGrid(opened);
  closeOpened?.();

  const root = render("window").refs.window;
  const canWrite = opened.canWrite !== false;
  const editor = createEditor(target, canWrite && (isEditing || !getSheet(opened).e.length), {
    onChange: draw,
    onRecord: refreshUndoButtons,
  });
  const { state } = editor;
  const actions = { openInk, focusText, showLabel };
  /** Bloc d'écriture prêt en bas de la feuille ; ajouté seulement si on y écrit. */
  let blankInk = createElement(INK);
  let drawnSelection = "";

  const ink = createInkLayer(root, editor, {
    getBlank: () => blankInk,
    renewBlank: () => (blankInk = createElement(INK)),
  });
  watchHandles(root, editor);
  watchDrawnSplits(root, editor);
  const stopKeyboard = watchKeyboard(editor, { openInk, close });
  watchChordPress(root, (chord) => {
    if (!canWrite) return;
    const sheet = editor.getSheet();
    sheet.dv ??= {};
    chooseChordPosition(sheet, chord, editor.update);
  });
  closeOpened = close;
  document.body.append(root);
  draw();
  keepScreenOn();

  function close() {
    closeOpened = null;
    stopKeyboard();
    editor.removeEmptyBlocks();
    const subject = editor.getSubject();
    if (subject && !getSheet(subject).e.length) removeSheet(subject);
    saveData();
    root.remove();
    keepScreenOn();
    if (subject) onClose();
  }

  function draw() {
    const subject = editor.getSubject();
    if (!subject) {
      close();
      return;
    }
    const restoreScroll = rememberScroll();
    const { isEditing: isWriting, inkMode } = state;
    root.classList.toggle("is-editing", isWriting);
    root.classList.toggle("is-annotating", isWriting && inkMode === ANNOTATE);
    root.replaceChildren(createHeader(subject), createBody(subject), ...createPanel());
    adaptTextSize();
    if (isWriting && inkMode === WRITE_CHORDS) mountHandwriting(root, editor);
    restoreScroll();
    fitSlantedCells(root);
    if (!isWriting) enablePinchZoom(root.querySelector(".free-body"));
    root
      .querySelector(".grid-bar.is-selected, .free-item.is-selected")
      ?.scrollIntoView({ block: "nearest" });
    focusChords();
  }

  /** La page garde sa place ; les listes du panneau aussi, tant que le choix reste le même. */
  function rememberScroll() {
    const top = root.querySelector(".free-body")?.scrollTop || 0;
    const lists = [...root.querySelectorAll(".free-scroll")].map(({ scrollLeft }) => scrollLeft);
    const { elementId = "", barIndex } = state.selection || {};
    const selection = elementId && `${elementId}${barIndex == null ? "" : " mesure"}`;
    const isSame = selection === drawnSelection;
    drawnSelection = selection;
    return () => {
      root.querySelector(".free-body").scrollTop = top;
      if (!isSame) return;
      root.querySelectorAll(".free-scroll").forEach((list, index) => {
        if (lists[index]) list.scrollLeft = lists[index];
      });
    };
  }

  function createHeader(subject) {
    const { isEditing: isWriting, inkMode, selection } = state;
    const { content, refs } = render(isWriting ? "writing-header" : "reading-header");
    refs.close.addEventListener("click", close);
    refs.title.textContent = subject.title;
    refs.toggleEditing.addEventListener("click", toggleEditing);
    if (!canWrite) refs.toggleEditing.remove();
    if (!isWriting) {
      refs.diagrams.classList.toggle("p", areDiagramsShown());
      refs.diagrams.addEventListener("click", () => {
        toggleDiagrams();
        draw();
      });
      for (const button of content.querySelectorAll("[data-zoom]")) {
        button.addEventListener("click", () => {
          zoomText(Number(button.dataset.zoom));
          draw();
        });
      }
      return content;
    }
    // Pendant l'écriture d'une mesure, ces boutons sont dans le panneau.
    if (selection?.barIndex != null && !inkMode) refs.undoButtons.remove();
    refs.pen.classList.toggle("p", Boolean(inkMode));
    refs.pen.addEventListener("click", () => openInk(inkMode ? NO_INK : ANNOTATE));
    return content;
  }

  function toggleEditing() {
    editor.removeEmptyBlocks();
    Object.assign(state, {
      isEditing: !state.isEditing,
      inkMode: NO_INK,
      selection: null,
      choice: "",
    });
    editor.update();
    if (!state.isEditing) syncSharedDocuments();
  }

  function createBody({ song, parts = [] }) {
    const { isEditing: isWriting, inkMode, selection } = state;
    const { refs } = render("body");
    const sheet = editor.getSheet();
    const elements = sheet.e;
    refs.choice.replaceWith((!isWriting && createSheetChoice(id, reopen)) || "");
    const hasCapo = song && canUseSongCapo(song) && !inkMode && !selection;
    if (hasCapo) refs.capo.append(createSongCapo(song, draw));
    else setTextOrRemove(refs.capo, describeSetShift(parts, elements));

    const isAnnotating = isWriting && inkMode === ANNOTATE;
    if (!isWriting) refs.sheet.append(...createDiagrams(sheet, editor.showChordIn));
    if (elements.length || isAnnotating) {
      const shown = isAnnotating ? [...elements, blankInk] : elements;
      const shift = editor.getShift();
      refs.sheet.append(createSheet({ e: shown }, { isEditing: isWriting, selection, ...shift }));
    } else refs.sheet.append(render("empty-sheet").content);
    if (!isWriting) return refs.body;

    if (!inkMode && (!selection || selection.barIndex != null)) {
      refs.sheet.append(createAddButtons(editor, actions));
    }
    mountSheetEditing(refs.body, editor, clearSelectionInPlace);
    return refs.body;
  }

  function createPanel() {
    if (!state.isEditing) return [];
    if (state.inkMode) return [createInkPanel(editor, ink.pen, openInk)];
    if (!editor.getSelectedElement()) return [];
    const isBar = state.selection.barIndex != null;
    return [isBar ? createBarPanel(editor) : createElementPanel(editor, actions)];
  }

  function adaptTextSize() {
    const item = root.querySelector(".free-item");
    const scale = item ? item.clientWidth / PHONE_WIDTH : 1;
    const size = state.isEditing ? WRITING_SIZE : getTextSize();
    const adapted = size * Math.max(SMALLEST_SCALE, Math.min(LARGEST_SCALE, scale));
    updateCssVariables(root, { "--sheet-size": `${adapted}px` });
    refreshUndoButtons();
  }

  function refreshUndoButtons() {
    for (const button of root.querySelectorAll("[data-undo]")) {
      const step = Number(button.dataset.undo);
      button.disabled = !(step < 0 ? editor.history.canUndo() : editor.history.canRedo());
      button.onclick = () => editor.move(step);
    }
  }

  function openInk(mode) {
    Object.assign(state, { inkMode: mode, selection: null, choice: "" });
    ink.pen.isErasing = false;
    if (!mode) {
      editor.removeEmptyBlocks();
      editor.record();
    }
    draw();
  }

  /** Après « Entrée » dans la case des accords : le curseur passe à la mesure suivante. */
  function focusChords() {
    if (!state.mustFocusChords) return;
    state.mustFocusChords = false;
    const input = root.querySelector(".free-chord-input");
    input?.focus();
    input?.select();
  }

  function findItem(id) {
    return root.querySelector(`[data-element="${id}"]`);
  }

  function focusText(id) {
    findItem(id)?.querySelector("input, textarea")?.focus();
  }

  /** Montre le repère pendant qu'on le tape, sans redessiner le panneau. */
  function showLabel(element, row) {
    saveData();
    const item = createSheet({ e: [element] }, { ...state, ...editor.getShift() });
    const labels = ".free-handle b, .free-offset b";
    const shown = findItem(element.id).querySelectorAll(labels);
    const updated = item.querySelectorAll(labels);
    if (shown.length !== updated.length) {
      const handle = findItem(element.id).querySelector(".free-handle");
      handle.replaceChildren(...updated);
      return;
    }
    updated.forEach((label, index) => shown[index].replaceWith(label));
  }

  /** On écrit un titre ou un texte : le panneau se ferme sans redessiner, pour garder le curseur. */
  function clearSelectionInPlace() {
    if (!state.selection) return;
    Object.assign(state, { selection: null, choice: "" });
    root.querySelector(".tool-panel")?.remove();
    for (const element of root.querySelectorAll(".is-selected, .on")) {
      element.classList.remove("is-selected", "on");
    }
    for (const mark of root.querySelectorAll(".chosen-place")) mark.remove();
  }
}
