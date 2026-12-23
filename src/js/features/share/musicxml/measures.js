/** Mesures en cours d'écriture : tonalité, chiffrage, reprises et fins. */
import { ALTERATIONS, DIVISIONS } from "./notes.js";
import { escapeXml, tag } from "./xml.js";

const MODES = {
  m: "minor",
  min: "minor",
  dor: "dorian",
  mix: "mixolydian",
  lyd: "lydian",
  phr: "phrygian",
  loc: "locrian",
};

/** `isFirstTune` : le premier morceau du fichier écrit aussi la clé et l'unité de durée. */
export function createMeasureWriter({ title, isFirstTune }) {
  const alterations = { keyAccidentals: {}, measure: {} };
  const measures = [];
  let key = { fifths: 0, mode: "major" };
  let meter = { beats: 4, beatType: 4 };
  let content = [];
  /** Barre ouverte à gauche de la mesure qui commence. */
  let opening = "";
  /** Numéro de la fin (1, 2…) ouverte. */
  let ending = "";
  let isStart = true;
  let isEmpty = true;

  const add = (text) => content.push(text);

  function writeAttributes() {
    const isFirstMeasure = isFirstTune && !measures.length;
    return tag(
      "attributes",
      {},
      isFirstMeasure ? tag("divisions", {}, DIVISIONS) : null,
      tag("key", {}, tag("fifths", {}, key.fifths), tag("mode", {}, key.mode)),
      tag("time", {}, tag("beats", {}, meter.beats), tag("beat-type", {}, meter.beatType)),
      isFirstMeasure ? tag("clef", {}, tag("sign", {}, "G"), tag("line", {}, 2)) : null,
    );
  }
  function writeTitle() {
    const words = tag("words", { "font-weight": "bold" }, escapeXml(title));
    return tag("direction", { placement: "above" }, tag("direction-type", {}, words));
  }

  function finishMeasure(closing = "") {
    if (!content.length && !opening && !closing) return;
    const parts = [isStart && writeAttributes(), opening, isStart && title && writeTitle()];
    measures.push([...parts, ...content, closing].filter(Boolean).join(""));
    content = [];
    alterations.measure = {};
    opening = "";
    isStart = false;
    isEmpty = true;
  }

  function openRepeats({ type = "", startEnding }) {
    if (/left_repeat|dbl_repeat/.test(type)) {
      const repeat = tag("repeat", { direction: "forward" });
      opening += writeBarLine("left", tag("bar-style", {}, "heavy-light"), repeat);
    }
    if (!startEnding) return;
    ending = String(startEnding);
    opening += writeBarLine("left", tag("ending", { number: ending, type: "start" }));
  }

  return {
    alterations,
    add,
    setKey({ accidentals = [], mode }) {
      alterations.keyAccidentals = Object.fromEntries(
        accidentals.map(({ note, acc }) => [String(note).toUpperCase(), ALTERATIONS[acc] || 0]),
      );
      const direction = accidentals[0]?.acc === "flat" ? -1 : 1;
      const name = MODES[String(mode || "").toLowerCase()] || "major";
      key = { fifths: accidentals.length * direction, mode: name };
    },
    setMeter({ num, den }) {
      meter = { beats: Number(num) || 4, beatType: Number(den) || 4 };
    },
    /** Tonalité ou chiffrage changés en cours de route. */
    addAttributes: () => add(writeAttributes()),
    addPart: (name) => {
      const mark = tag("rehearsal", {}, escapeXml(name));
      add(tag("direction", { placement: "above" }, tag("direction-type", {}, mark)));
    },
    addNotes(text) {
      add(text);
      isEmpty = false;
    },
    isStart: () => isStart,
    addBarLine(bar) {
      if (!isEmpty) {
        finishMeasure(writeClosing(bar.type || "", ending));
        ending = "";
      }
      openRepeats(bar);
    },
    finish() {
      finishMeasure();
      return measures;
    },
  };
}

const writeBarLine = (location, ...content) => tag("barline", { location }, ...content);

function writeClosing(type, ending) {
  const isRepeat = /right_repeat|dbl_repeat/.test(type);
  if (isRepeat || ending) {
    const endingType = isRepeat ? "stop" : "discontinue";
    return writeBarLine(
      "right",
      isRepeat ? tag("bar-style", {}, "light-heavy") : null,
      ending ? tag("ending", { number: ending, type: endingType }) : null,
      isRepeat ? tag("repeat", { direction: "backward" }) : null,
    );
  }
  if (/thin_thick/.test(type)) return writeEnd("light-heavy");
  return /thin_thin/.test(type) ? writeEnd("light-light") : "";
}
const writeEnd = (style) => writeBarLine("right", tag("bar-style", {}, style));
