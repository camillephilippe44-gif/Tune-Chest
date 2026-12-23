/** Accords au-dessus de la portée, en MusicXML. */
import { escapeXml, tag } from "./xml.js";

const KINDS = {
  "": "major",
  m: "minor",
  7: "dominant",
  maj7: "major-seventh",
  m7: "minor-seventh",
  dim: "diminished",
  dim7: "diminished-seventh",
  m7b5: "half-diminished",
  aug: "augmented",
  sus4: "suspended-fourth",
  sus2: "suspended-second",
  6: "major-sixth",
  m6: "minor-sixth",
  9: "dominant-ninth",
  maj9: "major-ninth",
  m9: "minor-ninth",
};
/** Autres écritures des mêmes accords. */
const SPELLINGS = [
  [/^min/, "m"],
  [/^M7|^Δ7?/, "maj7"],
  [/^ø7?/, "m7b5"],
  [/^°7/, "dim7"],
  [/^°/, "dim"],
  [/^\+/, "aug"],
];
const CHORD = /^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/;
const ALTERATIONS = { "#": 1, b: -1 };

/** « F#m7/E » → balise `harmony` ; vide si l'accord n'est pas reconnu. */
export function writeChord(name) {
  const match = CHORD.exec(String(name || "").trim());
  if (!match) return "";
  const [, root, rootSign, quality, bass, bassSign] = match;
  const simple = SPELLINGS.reduce((text, [other, usual]) => text.replace(other, usual), quality);
  const kind = tag("kind", { text: quality }, KINDS[simple] || KINDS[""]);
  return tag(
    "harmony",
    {},
    writeNote("root", root, rootSign),
    kind,
    bass ? writeNote("bass", bass, bassSign) : null,
  );
}

const writeNote = (role, letter, sign) =>
  tag(
    role,
    {},
    tag(`${role}-step`, {}, escapeXml(letter)),
    sign ? tag(`${role}-alter`, {}, ALTERATIONS[sign]) : null,
  );
