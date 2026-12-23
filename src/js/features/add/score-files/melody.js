/** Écrit en ABC la mélodie d'une partie MusicXML, mesure par mesure. */
import { readChord } from "./chord-symbol.js";
import { writeNote } from "./note.js";
import { getKeyAlterations, getKeyName } from "./pitches.js";
import { has, listChildren, readNumber, readText } from "./xml.js";

const BARS_PER_LINE = 4;
const END_BAR = /(\|\]|:\||\|\|)$/;

const startsLine = (measure) =>
  listChildren(measure, "print").some(
    (print) =>
      print.getAttribute("new-system") === "yes" || print.getAttribute("new-page") === "yes",
  );

/** Première voix qui joue une note. */
function findMainVoice(measures) {
  for (const measure of measures) {
    const notes = [...measure.querySelectorAll("note")];
    const note = notes.find((other) => !has(other, "rest") && !has(other, "chord"));
    if (note) return readText(note, "voice") || "1";
  }
  return "1";
}

/** Rend `{ body, key, meter, dottedShare }`. */
export function writeMelody(measures) {
  const state = {
    voice: findMainVoice(measures),
    divisions: 1,
    fifths: 0,
    mode: "major",
    beats: 4,
    beatType: 4,
    alterations: {},
    /** Première tonalité et première mesure écrites : celles de l'en-tête. */
    key: "",
    meter: "",
    body: "",
    noteCount: 0,
    dottedCount: 0,
  };
  const hasLines = measures.slice(1).some(startsLine);
  let barsOnLine = 0;
  measures.forEach((measure, index) => {
    if (index && startsLine(measure)) breakLine(state);
    writeMeasure(state, measure);
    if (hasLines || index === measures.length - 1) return;
    // Une mesure incomplète (levée) ne compte pas dans la ligne.
    barsOnLine = measure.getAttribute("implicit") === "yes" ? 0 : barsOnLine + 1;
    if (barsOnLine < BARS_PER_LINE) return;
    breakLine(state);
    barsOnLine = 0;
  });
  const body = state.body.replace(/\|\s*$/, "").trim();
  return {
    body: END_BAR.test(body) ? body : `${body}|]`,
    key: state.key || "Cmaj",
    meter: state.meter || "4/4",
    dottedShare: state.noteCount ? state.dottedCount / state.noteCount : 0,
  };
}

function breakLine(state) {
  state.body = `${state.body.trimEnd()}\n`;
}

function writeMeasure(state, measure) {
  /** Ce qui attend la prochaine note, et les altérations accidentelles de la mesure. */
  const bar = { accidentals: {}, grace: "", chord: "", ending: "", end: "|" };
  for (const element of measure.children) {
    if (element.tagName === "attributes") readAttributes(state, element);
    else if (element.tagName === "harmony") bar.chord = readChord(element) || bar.chord;
    else if (element.tagName === "barline") readBarline(state, bar, element);
    else if (element.tagName === "note") writeNote(state, bar, element);
  }
  if (bar.grace) state.body += `{${bar.grace}}`;
  if (bar.chord) state.body += `"${bar.chord}"y`;
  const body = state.body.trimEnd();
  const needsBar = !(body.endsWith(":") && bar.end === "|");
  state.body = `${body}${needsBar ? bar.end : ""} `;
}

function readAttributes(state, attributes) {
  state.divisions = readNumber(attributes, "divisions") || state.divisions;
  if (has(attributes, "key > fifths")) {
    const fifths = readNumber(attributes, "key > fifths");
    const mode = readText(attributes, "key > mode") || "major";
    const key = getKeyName(fifths, mode);
    if (!state.key) state.key = key;
    else if (fifths !== state.fifths || mode !== state.mode) state.body += `[K:${key}]`;
    Object.assign(state, { fifths, mode, alterations: getKeyAlterations(fifths) });
  }
  if (has(attributes, "time > beats")) readTime(state, attributes.querySelector("time"));
}

function readTime(state, time) {
  const beats = readNumber(time, "beats");
  const beatType = readNumber(time, "beat-type");
  const isCut = time.getAttribute("symbol") === "cut" && beats === 2 && beatType === 2;
  const meter = isCut ? "C|" : `${readText(time, "beats")}/${readText(time, "beat-type")}`;
  if (!state.meter) state.meter = meter;
  else if (beats !== state.beats || beatType !== state.beatType) state.body += `[M:${meter}]`;
  Object.assign(state, { beats, beatType });
}

function readBarline(state, bar, barline) {
  const direction = barline.querySelector("repeat")?.getAttribute("direction");
  if (barline.getAttribute("location") === "left") {
    if (direction === "forward") openRepeat(state);
    const ending = barline.querySelector("ending");
    if (ending?.getAttribute("type") === "start") {
      bar.ending += `[${(ending.getAttribute("number") || "1").replace(/\s/g, "")} `;
    }
    return;
  }
  const style = readText(barline, "bar-style");
  if (direction === "backward") bar.end = ":|";
  else if (style === "light-heavy") bar.end = "|]";
  else if (style === "light-light") bar.end = "||";
}

/** Ouvre une reprise ; elle se joint à la barre qui termine la mesure d'avant. */
function openRepeat(state) {
  if (state.body.endsWith("\n") || !state.body.trim()) {
    state.body += "|:";
    return;
  }
  const body = state.body.trimEnd();
  if (body.endsWith(":|")) state.body = `${body}: `;
  else state.body = `${body.replace(/\|\]?$/, "")}|: `;
}
