/**
 * Partition ouverte dans l'éditeur : texte, sélection, historique. Les opérations
 * (`operations/`) reçoivent `session.score` et rendent ce qui change :
 *
 * - `abc` : nouveau texte (absent : rien n'est écrit dans l'historique) ;
 * - `selection` : nouvelle sélection ; `selectNotes` : première et dernière notes à choisir ;
 * - `head` : note choisie dans une double note (`operations/double-note.js`) ;
 * - `followUps` : opérations à enchaîner sur le résultat, dans la même étape d'historique ;
 * - `message`, `isWarning` : phrase montrée à la personne ; `isHeard` : jouer la note choisie.
 */
import { stopPlayback } from "../../../bridges/common.js";
import { followRange } from "./abc/copied-range.js";
import { drawScore, showCopied, showNormal, showSelected } from "./drawing.js";
import { createHistory } from "./history.js";
import {
  findNoteIndex,
  listSelectedNotes,
  readSelectedNote,
  selectNote,
  selectRange,
} from "./abc/score.js";
import { isChord, listHeads } from "./abc/notes.js";
import { listHeadShapes } from "./head-shapes.js";

const EMPTY_DRAWING = { visual: null, notes: [], bars: [], meter: null, signature: {} };

export function createSession({ abc, isChanged, paper, speaker, onTouch, onDraw, refresh, say }) {
  const history = createHistory();
  const score = { abc, selection: null, head: null, ...EMPTY_DRAWING };
  const session = {
    score,
    history,
    isChanged,
    isLine: false,
    /** Vrai quand le stylet écrit la musique (`handwriting/`). */
    isWriting: false,
    /** Vrai quand la prochaine note touchée doit étendre la sélection. */
    isExtending: false,
    /** Vrai pendant le choix des mesures d'une accolade (`brace-choice.js`). */
    isChoosingBars: false,
    /** Notes copiées dans cette partition ; `isNew` : rien d'autre n'a encore été choisi. */
    copiedRange: null,
    markCopied,
    apply,
    draw,
    hold,
    hear,
    undo: () => restore(history.undo(getState())),
    redo: () => restore(history.redo(getState())),
  };
  return session;

  function getState() {
    return { abc: score.abc, selection: score.selection, head: score.head };
  }
  function restore(state) {
    if (!state) return;
    followCopied(state.abc);
    Object.assign(score, state);
    say("");
    draw();
  }

  function draw() {
    stopPlayback();
    try {
      Object.assign(
        score,
        drawScore(paper, score.abc, {
          isLine: session.isLine,
          isWriting: session.isWriting,
          onTouch,
        }),
      );
    } catch (error) {
      say(`ABC invalide : ${error.message}`, true);
      return;
    }
    score.selection = adjustSelection();
    score.head = adjustHead();
    onDraw();
    // Après le contrôle des mesures, qui met en orange : la note choisie reste bleue.
    showColors();
    refresh();
  }

  /** Notes copiées en violet, notes choisies en bleu ; juste après la copie, tout est violet. */
  function showColors() {
    const { copiedRange } = session;
    if (copiedRange) listCopiedNotes().forEach(showCopied);
    if (!score.selection || copiedRange?.isNew) return;
    for (const note of listSelectedNotes(score)) {
      showSelected(note, listHeadShapes(score.abc, note)[score.head]);
    }
  }
  /** Retient où sont les notes choisies, qui viennent d'être copiées ; `false` : les oublie. */
  function markCopied(isCopied) {
    const { start, end } = score.selection;
    if (session.copiedRange) listCopiedNotes().forEach(showNormal);
    session.copiedRange = isCopied ? { start, end, isNew: true } : null;
    showColors();
  }
  function listCopiedNotes() {
    return listSelectedNotes({ notes: score.notes, selection: session.copiedRange });
  }
  /** Le texte ou la sélection va changer : la couleur suit les notes copiées. */
  function followCopied(changed) {
    const range = followRange(session.copiedRange, score.abc, changed);
    session.copiedRange = range && { ...range, isNew: false };
  }

  /** Cale la sélection sur les notes dessinées. */
  function adjustSelection() {
    const { notes, selection } = score;
    if (!selection) return null;
    if (selection.isRange) {
      return listSelectedNotes(score).length ? selection : null;
    }
    const note = notes[findNoteIndex(notes, selection.start)];
    return note ? selectNote(note) : null;
  }

  /** Le numéro choisi n'a de sens que sur une double note. */
  function adjustHead() {
    const note = readSelectedNote(score);
    const isKnown = note && isChord(note) && score.head < listHeads(note).length;
    return isKnown ? score.head : null;
  }

  /**
   * Choisit une note tenue sous le doigt sans rien redessiner : l'iPhone perd le doigt si le dessin
   * touché est remplacé. Sans note, plus rien n'est choisi.
   */
  function hold(note, head = null) {
    if (score.selection) listSelectedNotes(score).forEach(showNormal);
    score.selection = note && selectNote(note);
    score.head = head;
    followCopied(score.abc);
    showColors();
    refresh();
  }

  /** Applique le résultat d'une opération ; `isSilent` : sans jouer la note. */
  function apply(result, { isSilent = false } = {}) {
    if (!result) return;
    const isEdited = result.abc != null;
    const isMoved = isEdited || "selection" in result;
    let message = result.message ?? "";
    if (isEdited) {
      history.remember(getState());
      session.isChanged = true;
    }
    if (isMoved) {
      session.isExtending = false;
      update(result);
    }
    const followUps = [...(result.followUps || [])];
    while (followUps.length) {
      const next = followUps.shift()(score);
      if (!next) continue;
      update(next);
      followUps.push(...(next.followUps || []));
      if (next.message) message += ` ${next.message}`;
    }
    if (result.selectNotes) {
      score.selection = selectRange(score.notes, ...result.selectNotes);
      draw();
    }
    if (isEdited || result.message != null) say(message, result.isWarning);
    if (result.isHeard && !isSilent) hear();
  }

  /** Sans `head`, une autre note choisie l'est en entier ; une note changée garde le choix. */
  function update({ abc: changed = score.abc, selection = score.selection, head }) {
    if (head !== undefined || changed === score.abc) score.head = head ?? null;
    followCopied(changed);
    score.abc = changed;
    score.selection = selection;
    draw();
  }

  /** Joue une note ; sans argument, celle qui est choisie. */
  function hear(note = findSelected()) {
    if (note) speaker.play(note.pitches);
  }
  function findSelected() {
    const { notes, selection } = score;
    return selection ? notes[findNoteIndex(notes, selection.start)] : null;
  }
}
