/** Fenêtre de l'éditeur de partition. */
import {
  confirmAction,
  findTune,
  notify,
  saveData,
  stopPlayback,
} from "../../../bridges/common.js";
import { redrawTunes } from "../../../bridges/scores.js";
import { deleteDraft, saveDraft } from "../draft/storage.js";
import { isTablatureOnly, recomputeStats, toggleEditorAnnotation } from "../../../bridges/tune.js";
import { readChangedFields } from "../../../shared/music/abc-fields.js";
import { hasBlankBars } from "../../../shared/music/blank-bars.js";
import { correctScore } from "../../../shared/music/corrections.js";
import { readSettingText } from "../../../shared/storage.js";
import { hasNotes } from "./abc/lines.js";
import { findNoteIndex, selectNote } from "./abc/score.js";
import { createBraceChoice } from "./brace-choice.js";
import { createActions, readCopiedNotes } from "./actions.js";
import { watchGestures } from "./gestures/index.js";
import { isTestVersion } from "../../../shared/app-version.js";
import { createPenMode } from "./handwriting/pen-mode.js";
import { centerNote } from "./gestures/line-scroll.js";
import { removeEmptyBars } from "./operations/delete-bar.js";
import { createOverview } from "./overview/overview.js";
import { createNoteInput } from "./note-input.js";
import { drawPartLabels } from "./part-labels.js";
import { createPlayer, showTempo } from "./playback.js";
import { createSession } from "./session.js";
import { watchKeyboard } from "./shortcuts/keyboard.js";
import { createSpeaker } from "./speaker.js";
import { createTabCursor } from "./tablature/cursor.js";
import { render } from "./templates.js";
import { showCheck } from "./tools/check-view.js";
import { fillFretboard, fillPiano, getStrings } from "./tools/instruments.js";
import { createPanels } from "./tools/panels.js";
import { showScale } from "./tools/scale-view.js";
import { refreshToolbar } from "./tools/toolbar.js";

const VIEW_KEY = "tc_fxview";
const LOOP_KEY = "tc_fxloop";
/** Notes rouges de la version 6.15 β1, retirées depuis. */
const OLD_VARIATIONS = /!(?:var|ins)=[^!\n]*!/g;
const EIGHTH = [1, 8];
const HELP = {
  score:
    "Touche une note pour la sélectionner. Fais-la glisser : vers le haut ou le bas pour changer " +
    "la hauteur, à gauche ou à droite pour la déplacer.",
  scoreAndTablature:
    "Touche une note pour la sélectionner et fais-la glisser pour la changer ; ou touche la " +
    "tablature pour y écrire directement les chiffres au clavier.",
  tablature:
    "Touche un chiffre, puis tape la case au clavier, ou touche le manche (TAB) en bas pour " +
    "changer la note (✏️ Remplacer) ou en ajouter une (＋ Ajouter).",
  empty:
    "Partition vide : choisis une durée, puis joue les notes en bas, au 🎹. Les barres de " +
    "mesure se placent toutes seules.",
  preparedBars:
    "Mesures prêtes : touche le crayon en haut pour écrire au stylet, ou choisis une durée et " +
    "joue les notes en bas, au 🎹.",
  emptyBars:
    "Choisis une durée, puis joue les notes en bas, au 🎹 : elles prennent la place des silences. " +
    "Touche un silence pour écrire à cet endroit.",
};

/**
 * Corrige la partition d'un morceau, ou écrit une nouvelle partition si `options` est donné :
 * `{ title, abc, blank: partition vide permise, dk: sorte de brouillon, resume: brouillon repris,
 * tid: morceau du brouillon, fillsRests: les notes remplacent les silences, onSave(abc) }`.
 * `onSaved` : une fois le morceau corrigé, redessine l'écran d'où l'on vient.
 */
export function openScoreEditor(tuneId, options = null, onSaved = redrawTunes) {
  const tune = options || findTune(tuneId);
  if (!tune || (!tune.abc && !options?.blank)) {
    notify("Ce morceau n’a pas de partition à corriger.");
    return;
  }
  stopPlayback();
  const strings = getStrings();
  const refs = createWindow(tune, strings);
  const settings = {
    length: EIGHTH,
    inputMode: "add",
    isLooping: readSettingText(LOOP_KEY) !== "0",
    copied: readCopiedNotes(),
    fillsRests: Boolean(options?.fillsRests || hasBlankBars(tune.abc)),
  };
  const speaker = createSpeaker();

  function say(message, isWarning = false) {
    refs.message.textContent = message;
    refs.message.classList.toggle("is-warning", isWarning);
  }
  const refresh = () => {
    refreshToolbar(session, refs, settings);
    showScale(session.score, refs, strings);
    tabCursor?.refresh();
    penMode.showChosen();
  };
  const session = createSession({
    abc: tune.abc.replace(/\r/g, "").replace(OLD_VARIATIONS, ""),
    isChanged: options?.dk === "rec" || Boolean(options?.resume),
    paper: refs.paper,
    speaker,
    say,
    refresh,
    onTouch: (element) => gestures.touch(element),
    onDraw() {
      const { abc, notes, selection } = session.score;
      showTempo(refs, abc);
      drawPartLabels(refs.paper, session.score, {
        isLine: session.isLine,
        apply: (operation) => session.apply(operation(session.score)),
      });
      showCheck(refs.check, session.score, {
        onChoose: goToNote,
        onClean: () => session.apply(removeEmptyBars(session.score)),
      });
      if (session.isLine && selection) {
        const note = notes[findNoteIndex(notes, selection.start)];
        centerNote(refs.paper, note, { isWriting: session.isWriting });
      }
      overview.draw();
      if (session.isChanged) saveDraft(describeDraft(tuneId, tune, options, session.score.abc));
    },
  });
  session.isLine = readSettingText(VIEW_KEY) === "line";
  const braceChoice = createBraceChoice(session, { label: refs.braceLabel, refresh, say });
  const noteInput = createNoteInput(session, speaker, settings, strings);
  const tabCursor =
    strings &&
    createTabCursor(session, refs, { strings, noteInput, say, isAlways: isTablatureOnly() });
  const gestures = watchGestures(session, refs, { say, speaker, braceChoice, tabCursor });
  const panels = createPanels(refs, settings);

  function goToNote({ start }) {
    const note = session.score.notes.find((candidate) => candidate.start === start);
    session.apply({ selection: selectNote(note), isHeard: true });
    refs.paper.scrollIntoView({ block: "nearest" });
  }

  // À l'essai : les notes écrites au stylet ne sont proposées que dans la version de test.
  if (!isTestVersion()) refs.writing.remove();
  const penMode = createPenMode(session, refs, { say, settings });
  const overview = createOverview(session, refs.paper, { beforeMove: penMode.finish });
  refs.paper.parentElement.after(overview.element);

  function leave() {
    penMode.stop();
    overview.stop();
    deleteDraft();
    stopPlayback();
    speaker.close();
    gestures.stop();
    stopKeyboard();
    document.removeEventListener("visibilitychange", wakeUp);
    refs.editor.remove();
  }
  async function close() {
    const question =
      "Attention : si tu quittes, les modifications non enregistrées seront perdues. " +
      "Quitter quand même ?";
    if (!session.isChanged || (await confirmAction(question))) leave();
  }
  function save() {
    penMode.stop();
    const { abc } = session.score;
    leave();
    if (options) options.onSave(abc);
    else {
      saveTune(tune, abc);
      onSaved();
    }
  }
  /** iOS coupe le son quand l'appli passe en arrière-plan : il est rouvert à la note suivante. */
  function wakeUp() {
    if (!document.hidden) speaker.close();
  }

  const actions = createActions(session, refs, {
    settings,
    refresh,
    say,
    penMode,
    togglePlay: createPlayer(session, refs, { say }),
    braceChoice,
    ...panels,
    save,
    close,
  });
  refs.editor.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const { action, value } = button.dataset;
    // Un autre bouton arrête le choix des mesures d'une accolade.
    if (action !== "chooseBrace") braceChoice.cancel();
    actions[action](value);
  });
  for (const select of [refs.key, refs.meter]) {
    select.addEventListener("change", () => actions.setField(select.dataset.field, select.value));
  }
  refs.piano.addEventListener("click", noteInput.touch);
  refs.fretboard?.addEventListener("click", noteInput.touch);
  const stopKeyboard = watchKeyboard(session, refs.editor, {
    insertPitch: noteInput.insertPitch,
    tabCursor,
  });
  document.addEventListener("visibilitychange", wakeUp);

  const helpWithStaff = strings ? HELP.scoreAndTablature : HELP.score;
  say(isTablatureOnly() ? HELP.tablature : helpWithStaff);
  panels.showFirstPanel({
    isEmpty: settings.fillsRests || (Boolean(options?.blank) && !hasNotes(session.score.abc)),
    isTablature: isTablatureOnly(),
  });
  session.draw();
  if (options?.fillsRests) say(HELP.emptyBars);
  else if (settings.fillsRests) say(HELP.preparedBars);
  else if (options?.blank && !session.score.notes.length) say(HELP.empty);
}

function createWindow(tune, strings) {
  const { content, refs } = render("score-editor");
  const dock = render("editor-tools");
  Object.assign(refs, dock.refs);
  const names = ["notes", "selection", "bars", "beams", "piano"];
  if (strings) names.push("fretboard");
  else refs.fretboardLabel.remove();
  refs.panels.before(render("note-line").content);
  for (const name of names) {
    const panel = render(`panel-${name}`);
    Object.assign(refs, panel.refs);
    refs.panels.append(panel.content);
  }
  if (strings) setTitle(refs.instrumentTab, "Piano ou tablature");
  else refs.instrumentChoice.remove();
  refs.title.textContent = tune.title;
  // L'annotation au stylet (js/features/ink/) est rangée avec le morceau.
  if (tune.id != null) {
    refs.editor.dataset.tid = tune.id;
    refs.annotate.addEventListener("click", () => toggleEditorAnnotation(tune.id));
  } else refs.annotate.remove();
  fillPiano(refs.piano);
  if (strings) fillFretboard(refs.fretboard, strings);
  refs.editor.append(dock.content);
  document.body.append(content);
  return refs;
}

function setTitle(button, title) {
  button.title = title;
  button.setAttribute("aria-label", title);
}

const describeDraft = (tuneId, { title }, options, abc) => ({
  k: options ? options.dk || "new" : "tune",
  tid: options ? (options.tid ?? null) : String(tuneId),
  title,
  abc,
  ts: Date.now(),
});

function saveTune(tune, abc) {
  const former = tune.abc;
  correctScore(tune, abc);
  readChangedFields(tune, former);
  recomputeStats(tune);
  saveData();
  notify("Partition corrigée.");
}
