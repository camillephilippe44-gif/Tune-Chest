/**
 * Curseur de la tablature : une note et une corde. Il apparaît quand on touche la tablature ; les
 * chiffres du clavier écrivent alors des cases, et ↑ ↓ changent de corde.
 */
import { isPlainNote } from "../abc/notes.js";
import { getSelectedIndex, listSelectedNotes, readNoteAt, selectNote } from "../abc/score.js";
import { selectNextNote } from "../operations/navigation.js";
import { listHeadStrings } from "./head-strings.js";
import { drawCursor } from "./cursor-shape.js";
import { createFretTyping } from "./fret-typing.js";
import { findPlace, locate } from "./staves.js";

const HELP =
  "Tablature : tape le numéro de la case au clavier, ou touche le manche (TAB). " +
  "↑ ↓ changent de corde, → avance.";
const TOO_LOW = "Cette note est trop grave pour cette corde.";

/** `isAlways` : la portée est cachée, la tablature est le seul endroit où écrire. */
export function createTabCursor(session, { paper }, { strings, noteInput, say, isAlways }) {
  const typing = createFretTyping();
  let isOn = isAlways;
  let string = 0;
  /** Le prochain chiffre ajoute une note après celle qui est choisie. */
  let isAdding = false;
  /** Le dernier chiffre a remplacé une note, au lieu d'en ajouter une. */
  let isReplacing = true;
  /** Note et texte suivis : quand ils changent, le curseur va sur la corde de la note. */
  let followed = "";

  return {
    get isOn() {
      return isOn;
    },
    refresh,
    touchStaff,
    placeAt,
    findNote,
    typeDigit,
    changeString,
    moveToString,
    advance,
    goBack,
    startAdding: () => setAdding(true),
  };

  function getNote() {
    const { score } = session;
    return score.notes[getSelectedIndex(score)] || null;
  }
  function getPlace() {
    const { abc, head, selection } = session.score;
    return `${selection?.start}|${head}|${abc}`;
  }

  /** À appeler après chaque dessin et chaque changement de sélection. */
  function refresh() {
    if (followed !== getPlace()) {
      followed = getPlace();
      isAdding = false;
      string = findNoteString() ?? string;
    }
    draw();
  }
  function findNoteString() {
    const note = getNote();
    if (!note) return null;
    const found = listHeadStrings(session.score.abc, note, strings)[session.score.head ?? 0];
    return found >= 0 ? found : null;
  }
  /** Double note : choisit celle qui est écrite sur la corde du curseur. */
  function chooseHead() {
    const { abc, selection } = session.score;
    const note = getNote();
    if (!note || selection.isRange || isAdding) return;
    const heads = listHeadStrings(abc, note, strings);
    const head = heads.length > 1 ? heads.indexOf(string) : -1;
    if (head >= 0 && head !== session.score.head) session.apply({ selection, head });
  }
  function draw() {
    const { selection, notes } = session.score;
    const isShown = isOn && !selection?.isRange && (selection || !notes.length);
    const place = isShown ? locate(paper, getNote(), string, strings.length) : null;
    drawCursor(paper, place, { isAdding });
  }

  function touchStaff() {
    isOn = isAlways;
    draw();
  }
  /** Note dont le chiffre est ici, ou `undefined` hors de la tablature. */
  function findNote(x, y) {
    return findPlace(paper, session.score.notes, strings.length, { x, y })?.note;
  }
  /** Rend `true` si l'endroit touché est dans la tablature. */
  function placeAt(x, y) {
    const { score } = session;
    const place = findPlace(paper, score.notes, strings.length, { x, y });
    if (!place) return false;
    if (!isOn || isAlways) say(HELP);
    isOn = true;
    typing.forget();
    const isChosen = place.note === getNote() && !score.selection?.isRange;
    if (place.note && !isChosen) {
      session.apply({ selection: selectNote(place.note), isHeard: true });
    }
    refresh();
    isAdding = false;
    string = place.string;
    chooseHead();
    draw();
    return true;
  }

  function typeDigit(digit) {
    chooseOneNote();
    chooseHead();
    const { fret, isNext } = typing.read(digit, getPlace());
    const target = string;
    // Le 1er chiffre n'était qu'un début : il est annulé, avec les altérations qu'il a demandées.
    if (isNext) session.undo();
    else isReplacing = Boolean(session.score.selection) && !isAdding;
    noteInput.insertFret(target, fret, { isReplacing });
    refresh();
    typing.follow(getPlace());
    if (string === target) return;
    say("Dans une double note, la corde est choisie automatiquement.");
  }
  /** De plusieurs notes choisies, seule la première reçoit le chiffre. */
  function chooseOneNote() {
    const { score } = session;
    if (!score.selection?.isRange) return;
    session.apply({ selection: selectNote(listSelectedNotes(score)[0]) });
  }

  /** `step` : 1 vers la corde plus grave, -1 vers la plus aiguë. */
  function changeString(step) {
    typing.forget();
    string = Math.max(0, Math.min(strings.length - 1, string + step));
    draw();
  }
  /** Même note, jouée sur la corde voisine. */
  function moveToString(step) {
    typing.forget();
    const note = getNote();
    const next = string + step;
    if (!note || strings[next] == null) return;
    if (!isPlainNote(readNoteAt(session.score.abc, note)) || !note.pitches.length) return;
    const fret = note.pitches[0] - strings[next];
    if (fret < 0) say(TOO_LOW, true);
    else noteInput.insertFret(next, fret, { isReplacing: true });
  }

  /** Après la dernière note, le curseur attend une note de plus. */
  function advance() {
    const { score } = session;
    const isLast = getSelectedIndex(score) === score.notes.length - 1;
    if (score.selection && !score.selection.isRange && isLast) setAdding(true);
    else session.apply(selectNextNote(score, 1));
  }
  function goBack() {
    if (isAdding) setAdding(false);
    else session.apply(selectNextNote(session.score, -1));
  }
  function setAdding(isWanted) {
    typing.forget();
    isAdding = isWanted && Boolean(session.score.selection);
    draw();
  }
}
