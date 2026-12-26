/**
 * Bouton « Accolade » : on touche la première puis la dernière mesure, ou on choisit d'abord des
 * notes, et un menu demande la lettre.
 */
import { openActionSheet } from "../../../bridges/songs.js";
import { UNNAMED } from "../../../shared/abc/parts.js";
import { showPartName } from "../../../shared/score-view/part-braces.js";
import {
  addBrace,
  checkBrace,
  countChosenBars,
  selectBars,
  selectWholeBars,
} from "./operations/braces.js";

export const BRACE_NAMES = [UNNAMED, "A", "A'", "B", "B'", "C", "C'", "D", "D'"];
const FIRST_HELP = "Accolade : touche la première mesure.";
const LAST_HELP =
  "Touche maintenant la dernière mesure. Pour une seule mesure, touche-la une deuxième fois.";

const IDLE_LABEL = "A, A′, B, B′…";

/** Choix dans un menu. */
export const showBraceChoice = (name) => (name === UNNAMED ? "Sans lettre" : showPartName(name));

/** `label` : petite phrase écrite dans le bouton. */
export function createBraceChoice(session, { label, refresh, say }) {
  /** Position de la note touchée dans la première mesure. */
  let first = null;

  function setChoosing(isChoosing) {
    session.isChoosingBars = isChoosing;
    first = null;
    label.textContent = isChoosing ? "1re mesure ?" : IDLE_LABEL;
    refresh();
  }

  function openMenu(selection) {
    setChoosing(false);
    session.apply({ selection, message: "" });
    const problem = checkBrace(session.score);
    if (problem) {
      session.apply(problem);
      return;
    }
    const barCount = countChosenBars(session.score);
    const actions = BRACE_NAMES.map((name) => ({
      label: showBraceChoice(name),
      action: () => session.apply(addBrace(session.score, name)),
    }));
    openActionSheet(`Accolade sur ${barCount} mesure${barCount > 1 ? "s" : ""}`, actions);
  }

  return {
    /** Bouton « Accolade » ; une deuxième fois, il annule. */
    toggle() {
      const { score } = session;
      if (session.isChoosingBars) {
        setChoosing(false);
        say("");
      } else if (score.selection?.isRange) openMenu(selectWholeBars(score));
      else {
        const problem = checkBrace({ ...score, selection: null });
        session.apply(problem || { selection: null, message: FIRST_HELP });
        if (!problem) setChoosing(true);
      }
    },
    /** Note touchée pendant le choix. */
    touch(note) {
      const { score } = session;
      const index = score.notes.indexOf(note);
      if (first !== null) {
        openMenu(selectBars(score, first, index));
        return;
      }
      session.apply({ selection: selectBars(score, index, index), message: LAST_HELP });
      first = index;
      label.textContent = "dernière ?";
    },
    /** Cadre tiré à la souris pendant le choix. */
    finishFrame() {
      if (session.isChoosingBars) openMenu(selectWholeBars(session.score));
    },
    cancel() {
      if (session.isChoosingBars) setChoosing(false);
    },
  };
}
