/** Écrit une note MusicXML en ABC. */
import { getAccidental, getNoteName, writeLength } from "./pitches.js";
import { has, readNumber, readText } from "./xml.js";

const DOTTED = "3/2";
const isStart = (element) => element.getAttribute("type") === "start";

/** `state` et `bar` : voir melody.js. */
export function writeNote(state, bar, note) {
  // Notes d'un accord, petites notes de repère et autres voix : seule la mélodie compte.
  if (has(note, "chord") || has(note, "cue")) return;
  if ((readText(note, "voice") || "1") !== state.voice) return;
  if (bar.ending) {
    state.body = state.body.replace(/ +$/, "") + bar.ending;
    bar.ending = "";
  }
  const name = readPitch(state, bar, note);
  if (!name) return;
  if (has(note, "grace")) {
    bar.grace += name;
    return;
  }
  const length = readLength(state, note);
  state.body += writePrefix(bar, note) + name + length + writeSuffix(note);
  state.noteCount++;
  if (length === DOTTED) state.dottedCount++;
}

/** Nom de la note, avec son altération si elle change ; `z` pour un silence. */
function readPitch(state, bar, note) {
  const pitch = note.querySelector("pitch");
  if (!pitch) return has(note, "rest") ? "z" : "";
  const step = readText(pitch, "step");
  const octave = readNumber(pitch, "octave");
  const alteration = Math.round(readNumber(pitch, "alter"));
  const place = step + octave;
  const expected = bar.accidentals[place] ?? state.alterations[step] ?? 0;
  const name = getNoteName(step, octave);
  if (alteration === expected) return name;
  bar.accidentals[place] = alteration;
  return getAccidental(alteration) + name;
}

/** `actual` notes jouées dans le temps de `normal` : 3 et 2 pour un triolet. */
const readTuplet = (note) => ({
  actual: readNumber(note, "time-modification > actual-notes") || 1,
  normal: readNumber(note, "time-modification > normal-notes") || 1,
});

function readLength(state, note) {
  const { divisions, beats, beatType } = state;
  const isWholeBar = note.querySelector("rest")?.getAttribute("measure") === "yes";
  const duration = isWholeBar ? (divisions * beats * 4) / beatType : readNumber(note, "duration");
  const { actual, normal } = readTuplet(note);
  return writeLength(duration * 2 * actual, divisions * normal);
}

/** Ce qui s'écrit avant la note : appoggiatures, triolet, ornement, accord. */
function writePrefix(bar, note) {
  let prefix = bar.grace && `{${bar.grace}}`;
  bar.grace = "";
  const startsTuplet = [...note.querySelectorAll("notations tuplet")].some(isStart);
  if (startsTuplet) prefix += `(${readTuplet(note).actual} `;
  prefix += readOrnament(note);
  if (has(note, "notations fermata")) prefix += "H";
  if (has(note, "notations articulations staccato")) prefix += ".";
  if (bar.chord) prefix += `"${bar.chord}"`;
  bar.chord = "";
  return prefix;
}

function readOrnament(note) {
  const isTurn = ["turn", "inverted-turn", "delayed-turn"].some((name) =>
    has(note, `notations ornaments ${name}`),
  );
  if (isTurn) return "~";
  return has(note, "notations ornaments trill-mark") ? "T" : "";
}

/** Liaison, puis un espace si la note n'est pas attachée à la suivante. */
function writeSuffix(note) {
  const tie = [...note.querySelectorAll("tie")].some(isStart) ? "-" : "";
  const beams = [...note.querySelectorAll("beam")];
  const beam = beams.find((other) => (other.getAttribute("number") || "1") === "1");
  const isAttached = ["begin", "continue"].includes(beam?.textContent.trim());
  return isAttached ? tie : `${tie} `;
}
