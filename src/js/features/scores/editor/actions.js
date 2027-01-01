/**
 * Ce que fait chaque bouton de l'éditeur : `<button data-action="setAccidental" data-value="^">`.
 * Les raccourcis du clavier « appuient » sur les mêmes boutons.
 */
import { confirmAction } from "../../../bridges/common.js";
import { readSetting, writeSetting, writeSettingText } from "../../../shared/storage.js";
import { findWrongBars, summarizeCheck } from "./bar-check.js";
import { openAbcText } from "./abc-text.js";
import { warn } from "./abc/score.js";
import { addAfterSelection, deleteSelection } from "./operations/add.js";
import { groupBeams, joinChosen, splitChosen, toggleBeam } from "./operations/beams.js";
import { putBarLine, setField, toggleEnding } from "./operations/bars.js";
import { copySelection, pasteNotes } from "./operations/clipboard.js";
import { deleteBar } from "./operations/delete-bar.js";
import { unrollRepeats } from "./operations/unroll-repeats.js";
import { selectHead, toggleDouble } from "./operations/double-note.js";
import { toggleGrace } from "./operations/grace.js";
import { setLength, toggleDot, toggleRest, toggleSplit } from "./operations/lengths.js";
import { toggleMark, toggleRoll, toggleTie } from "./operations/marks.js";
import { selectAll, selectBar, selectNextBar, selectNextNote } from "./operations/navigation.js";
import { toggleOptional } from "./operations/optional.js";
import { moveNote, setAccidental } from "./operations/pitch.js";
import { shiftNotes } from "./operations/shift.js";
import { toggleSlur } from "./operations/slur.js";
import { toggleTriplet } from "./operations/triplets.js";
import { showShortcuts } from "./shortcuts/help.js";

const COPIED_KEY = "tc_fxclip";
const LOOP_KEY = "tc_fxloop";
const VIEW_KEY = "tc_fxview";

/** Notes copiées, gardées d'un morceau à l'autre. */
export const readCopiedNotes = () => readSetting(COPIED_KEY, null);

/** Boutons qui appliquent simplement une opération : `(score, value) => résultat`. */
const OPERATIONS = {
  setAccidental,
  toggleDot,
  toggleRest,
  toggleSplit: (score, count) => toggleSplit(score, Number(count)),
  toggleTriplet,
  toggleTie,
  toggleSlur,
  toggleBeam: (score, side) => toggleBeam(score, Number(side)),
  joinChosen,
  splitChosen,
  groupBeams,
  toggleRoll,
  toggleMark,
  toggleGrace,
  toggleOptional,
  toggleDouble,
  selectHead,
  moveNote: (score, steps) => moveNote(score, Number(steps)),
  shiftNotes: (score, steps) => shiftNotes(score, Number(steps)),
  addNote: (score) => addAfterSelection(score),
  addRest: (score) => addAfterSelection(score, { isRestAdded: true }),
  deleteSelection,
  deleteBar,
  putBarLine,
  toggleEnding: (score, number) => toggleEnding(score, Number(number)),
  unrollRepeats,
  selectNextNote: (score, direction) => selectNextNote(score, Number(direction)),
  selectNextBar: (score, direction) => selectNextBar(score, Number(direction)),
  selectBar,
  selectAll: (score) => selectAll(score, "Toute la partition est sélectionnée."),
  selectNone: () => ({ selection: null, message: "" }),
};

const describeCopy = ({ n: count }) =>
  count > 1
    ? `📋 ${count} notes copiées, en violet. Touche la première note à remplacer, puis Coller.`
    : "📋 1 note copiée, en violet. Touche la première note à remplacer, puis Coller.";
const describeCut = ({ n: count }) =>
  count > 1
    ? `✂️ ${count} notes coupées : touche une note, puis Coller ou Insérer.`
    : "✂️ 1 note coupée : touche une note, puis Coller ou Insérer.";

/** `tools` : `{ settings, refresh, say, togglePlay, braceChoice, showPanel, close, save }`. */
export function createActions(session, refs, tools) {
  const { settings, refresh, say } = tools;
  const operations = Object.fromEntries(
    Object.entries(OPERATIONS).map(([name, operation]) => [
      name,
      (value) => session.apply(operation(session.score, value)),
    ]),
  );

  function copy() {
    const copied = copySelection(session.score);
    if (!copied) return null;
    settings.copied = copied;
    writeSetting(COPIED_KEY, copied);
    navigator.clipboard?.writeText(copied.s).catch(() => {});
    return copied;
  }
  return {
    ...operations,

    setLength(value) {
      settings.length = value.split("/").map(Number);
      // Partition libre : la durée choisie vaut pour la prochaine note, la mesure reste juste.
      const isForNextNote = settings.fillsRests && settings.inputMode === "add";
      if (session.score.selection && !isForNextNote) {
        session.apply(setLength(session.score, settings.length));
      } else refresh();
    },
    setField: (field, value) => session.apply(setField(session.score, field, value)),

    copy() {
      const copied = copy();
      if (!copied) return;
      session.isExtending = false;
      session.markCopied(true);
      refresh();
      say(describeCopy(copied));
    },
    cut() {
      const copied = copy();
      if (!copied) return;
      const message = describeCut(copied);
      session.markCopied(false);
      const { score } = session;
      const selection = { ...score.selection, isRange: true };
      session.apply({ ...deleteSelection({ ...score, selection }), message });
    },
    paste(place) {
      const { score } = session;
      if (place === "replace" && session.copiedRange?.isNew) {
        session.apply(warn("Touche d’abord la note où coller."));
        return;
      }
      const result = pasteNotes(score, settings.copied, place);
      // Une fois collées, les notes copiées ne sont plus en violet ; elles restent en mémoire.
      if (result?.abc != null) session.copiedRange = null;
      session.apply(result);
    },

    chooseBrace: tools.braceChoice.toggle,
    toggleExtending() {
      if (!session.score.selection) {
        session.apply(warn("Touche d’abord la première note."));
        return;
      }
      session.isExtending = !session.isExtending;
      refresh();
      say(
        session.isExtending
          ? "Touche maintenant la dernière note : toutes les notes entre les deux seront " +
              "sélectionnées."
          : "",
      );
    },
    checkBars() {
      session.draw();
      const wrongBars = findWrongBars(session.score);
      say(summarizeCheck(wrongBars), !wrongBars || wrongBars.length > 0);
      refs.check.scrollIntoView({ behavior: "smooth", block: "center" });
    },

    undo: () => tools.penMode.takeBack() || session.undo(),
    redo: session.redo,
    playSelection: () => tools.togglePlay({ isFromSelection: true, isLooping: settings.isLooping }),
    playAll: () => tools.togglePlay({ isFromSelection: false, isLooping: settings.isLooping }),
    toggleLoop() {
      settings.isLooping = !settings.isLooping;
      writeSettingText(LOOP_KEY, settings.isLooping ? "1" : "0");
      refresh();
      say(
        settings.isLooping
          ? "🔁 Lecture en boucle : la partition reprend au début à la fin."
          : "Lecture une seule fois.",
      );
    },
    toggleWriting: tools.penMode.toggle,
    toggleView() {
      session.isLine = !session.isLine;
      writeSettingText(VIEW_KEY, session.isLine ? "line" : "page");
      session.draw();
    },
    showPanel: tools.showPanel,
    toggleTools: tools.toggleTools,
    toggleShift: tools.toggleShift,
    setInputMode: tools.setInputMode,
    showShortcuts,
    async editText() {
      const text = await openAbcText(session.score.abc, { confirm: confirmAction });
      if (text == null || text === session.score.abc) return;
      session.apply({ abc: text, selection: null, message: "Texte ABC appliqué." });
    },
    save: tools.save,
    close: tools.close,
  };
}
