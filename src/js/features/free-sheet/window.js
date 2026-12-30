/** Fenêtre d'une grille libre : une feuille vierge où poser des mesures, des titres et du texte. */
import { updateCssVariables, setTextOrRemove } from "../../shared/dom.js";
import { saveData, stopPlayback } from "../../bridges/common.js";
import { chooseChordPosition, watchChordPress } from "../../bridges/diagrams.js";
import { canUseSongCapo, createSongCapo, fitSlantedCells } from "../../bridges/sheet.js";
import { syncSharedDocuments } from "../../bridges/sharing.js";
import { keepScreenOn } from "../../bridges/songs.js";
import { enablePinchZoom } from "../../shared/pinch-zoom.js";
import { createDiagrams } from "./diagram-strip.js";
import { watchHandles } from "./drag.js";
import { ANNOTATE, createEditor, NO_INK, WRITE_CHORDS } from "./editor.js";
import { createElement, INK, listBars } from "./elements.js";
import { listSpan } from "./bar-span.js";
import { mountHandwriting } from "./handwriting.js";
import { createHeader } from "./header.js";
import { createInkLayer } from "./ink-layer.js";
import { watchKeyboard } from "./keyboard.js";
import { createAddButtons } from "./panels/add-buttons.js";
import { createBarPanel } from "./panels/bar-panel.js";
import { createElementPanel } from "./panels/element-panel.js";
import { createInkPanel } from "./panels/ink-panel.js";
import { createSpanPanel } from "./panels/span-panel.js";
import { mountSheetEditing, watchDrawnSplits, watchSpan } from "./sheet-editing.js";
import { hideSelection, replaceLabels } from "./in-place.js";
import { drawSheetScores } from "./score-block.js";
import { describeSetShift } from "./set-capos.js";
import { createSheet } from "./sheet-view.js";
import { startFirst } from "./sheet-choice.js";
import { chooseEditing } from "./ownership/editing-choice.js";
import { createOwnership } from "./ownership/ownership.js";
import { finishProposal, markCorrections } from "./ownership/proposals.js";
import {
  convertOldGrid,
  findShared,
  findShownSheet,
  findSubject,
  getSheet,
  removeSheet,
} from "./subject.js";
import { getTextSize } from "./text-size.js";
import { render } from "./templates.js";

const WRITING_SIZE = 20;
/** Largeur d'une feuille sur téléphone : au-delà, le texte grandit avec elle. */
const PHONE_WIDTH = 359;
const [SMALLEST_SCALE, LARGEST_SCALE] = [0.85, 1.8];

let closeOpened = null;

/** Une proposition déjà envoyée s'ouvre pour la relire. */
const startsWriting = (subject, isEditing) =>
  !getSheet(subject).e.length || (isEditing && !subject.proposal?.at);

/**
 * `id` et `owner` : voir `findSubject` ; sans `owner`, la grille que je regarde. `onClose` est
 * appelée quand la fenêtre se ferme ; `title` : nom d'un titre hors groupe. Une feuille vide s'ouvre
 * pour écrire. Avant de modifier la grille d'un autre ou du groupe, on choisit comment
 * (ownership/editing-choice.js).
 */
export function openFreeSheet(
  id,
  { owner, isForAll, title, isEditing = false, onClose = () => {} } = {},
) {
  stopPlayback();
  const reopen = (options) => openFreeSheet(id, { ...options, onClose });
  const askHow = () => chooseEditing(id, target.owner, reopen);
  convertOldGrid(findShared(id));
  const shown = findShownSheet(id);
  if (findShared(id) && !owner && !shown) return startFirst(id, reopen);
  const target = { id, title, owner: owner || shown?.owner, isForAll };
  const opened = findSubject(target);
  if (!opened) return;
  convertOldGrid(opened);
  if (isEditing && opened.canWrite === false && !opened.proposal) return askHow();
  closeOpened?.();

  const root = render("window").refs.window;
  const canWrite = opened.canWrite !== false;
  const editor = createEditor(target, canWrite && startsWriting(opened, isEditing), {
    onChange: draw,
    onRecord: refreshUndoButtons,
  });
  const { state } = editor;
  const actions = { openInk, focusText, showLabel };
  const canEdit = canWrite || !opened.proposal;
  const headerActions = { canEdit, close, draw, openInk, toggleEditing };
  /** Bloc d'écriture prêt en bas de la feuille ; ajouté seulement si on y écrit. */
  let blankInk = createElement(INK);
  let drawnSelection = "";
  /** Lit ce qui vient d'être écrit au stylet dans une case. */
  let finishWriting = null;

  const ink = createInkLayer(root, editor, {
    getBlank: () => blankInk,
    renewBlank: () => (blankInk = createElement(INK)),
  });
  watchHandles(root, editor);
  watchDrawnSplits(root, editor);
  watchSpan(root, editor);
  root.addEventListener("pointerdown", (event) => finishWriting?.(event), true);
  const stopKeyboard = watchKeyboard(editor, { openInk, close });
  watchChordPress(root, (chord) => {
    if (!canWrite && canEdit) askHow();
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
    else if (subject?.proposal) finishProposal(id, subject.proposal);
    saveData();
    root.remove();
    keepScreenOn();
    if (subject || opened.proposal) onClose();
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
    const isRecognizing = isWriting && inkMode === WRITE_CHORDS && !state.span;
    root.classList.toggle("is-recognizing", isRecognizing);
    root.classList.toggle("is-writing-chords", isWriting && inkMode === WRITE_CHORDS);
    root.replaceChildren(
      createHeader(subject, editor, headerActions),
      createBody(subject),
      ...createPanel(),
    );
    adaptTextSize();
    finishWriting = isRecognizing ? mountHandwriting(root, editor, refreshPanel) : null;
    restoreScroll();
    fitSlantedCells(root);
    drawSheetScores(root);
    if (!isWriting) enablePinchZoom(root.querySelector(".free-body"));
    root
      .querySelector(".grid-bar.is-selected, .free-item.is-selected")
      ?.scrollIntoView({ block: "nearest" });
    focusChords();
  }

  /** Le panneau seul : les cases où l'on écrit au stylet restent en place. */
  function refreshPanel() {
    root.querySelector(".tool-panel")?.remove();
    root.append(...createPanel());
    refreshUndoButtons();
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

  function toggleEditing() {
    if (!canWrite) return askHow();
    editor.removeEmptyBlocks();
    Object.assign(state, {
      isEditing: !state.isEditing,
      inkMode: NO_INK,
      selection: null,
      span: null,
      choice: "",
    });
    editor.update();
    if (!state.isEditing) syncSharedDocuments();
  }

  function createBody(subject) {
    const { song, parts = [], proposal } = subject;
    const { isEditing: isWriting, inkMode, selection } = state;
    const { refs } = render("body");
    const span = listSpan(editor.getElements(), state.span);
    const sheet = editor.getSheet();
    const elements = sheet.e;
    refs.choice.replaceWith(createOwnership(id, subject, state, { reopen, close }) || "");
    const hasCapo = song && canUseSongCapo(song) && !inkMode && !selection;
    if (hasCapo) refs.capo.append(createSongCapo(song, draw));
    else setTextOrRemove(refs.capo, describeSetShift(parts, elements));

    const isAnnotating = isWriting && inkMode === ANNOTATE;
    if (!isWriting) refs.sheet.append(...createDiagrams(sheet, editor.showChordIn));
    if (elements.length || isAnnotating) {
      const shown = isAnnotating ? [...elements, blankInk] : elements;
      const shift = editor.getShift();
      const chosen = span.length ? { span } : { selection };
      refs.sheet.append(createSheet({ e: shown }, { isEditing: isWriting, ...chosen, ...shift }));
    } else refs.sheet.append(render("empty-sheet").content);
    if (!isWriting) {
      if (proposal) markCorrections(refs.sheet, proposal);
      return refs.body;
    }

    if (!inkMode && !state.span && (!selection || selection.barIndex != null)) {
      refs.sheet.append(createAddButtons(editor, actions));
    }
    mountSheetEditing(refs.body, editor, clearSelectionInPlace);
    return refs.body;
  }

  function createPanel() {
    if (!state.isEditing) return [];
    if (state.span) return [createSpanPanel(editor)];
    const isBar = state.selection?.barIndex != null;
    // Les accords s'écrivent au stylet ou se touchent en bas : le panneau de la mesure reste là.
    if (state.inkMode && !isBar) return [createInkPanel(editor, ink.pen, openInk)];
    if (!editor.getSelectedElement()) return [];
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
    // Ce qui vient d'être écrit est lu, et l'iPad arrête d'attendre un accord.
    root.querySelector(".free-handwriting:focus")?.blur();
    const { selection } = state;
    const bar = selection?.barIndex == null ? listBars(editor.getElements())[0] : selection;
    const isKept = mode !== ANNOTATE && (mode || selection);
    const kept = isKept && bar ? { part: 0, ...bar } : null;
    Object.assign(state, { inkMode: mode, selection: kept, span: null, choice: "" });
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
    replaceLabels(findItem(element.id), item);
  }

  /** On écrit un titre ou un texte : le panneau se ferme sans redessiner, pour garder le curseur. */
  function clearSelectionInPlace() {
    if (!state.selection) return;
    Object.assign(state, { selection: null, choice: "" });
    hideSelection(root);
  }
}
