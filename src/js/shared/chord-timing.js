/**
 * Décalages d'un accord dans sa mesure. Ils s'écrivent après son nom : `<` `>` une croche plus tôt
 * ou plus tard, `^` `_` un temps plus tôt ou plus tard. « G>> » arrive deux croches plus tard.
 * Un dernier signe le met en couleur (COLOR, et js/shared/chord-colors/) ; une couleur choisie dans
 * la palette s'écrit « {e8710a} ».
 *
 * Une mesure est la liste de ses accords ; « % » prolonge l'accord d'avant, « NC » est un silence.
 */
export const SAME_CHORD = "%";
export const SILENCE = "NC";

const TIMING = /(?:[<>^_!=~&]|\{[0-9a-f]{6}\})+$/;
const COLOR = /[!=~&]|\{[0-9a-f]{6}\}/;
const SIGN = /\{[0-9a-f]{6}\}|./g;
const COLOR_DOTS = { "!": "🔴", "=": "🔵", "~": "🟢", "&": "🟣" };
const ARROWS = { ">": "▶", "<": "◀", _: "→", "^": "←", ...COLOR_DOTS };
const TYPED_SILENCE = /(^|\s)(?:N\.?C\.?|silence|∅|𝄽)(?=[<>^_▶◀←→]*(\s|$))/gi;

const countSigns = (signs, sign) => signs.split(sign).length - 1;

/** Lit un accord décalé, comme `G>` : `{ name: "G", eighths: 1, beats: 0, color: "" }`. */
export function readChordTiming(chord) {
  const text = String(chord);
  const signs = text.match(TIMING)?.[0] || "";
  return {
    name: text.slice(0, text.length - signs.length),
    eighths: countSigns(signs, ">") - countSigns(signs, "<"),
    beats: countSigns(signs, "_") - countSigns(signs, "^"),
    color: signs.match(COLOR)?.[0] || "",
  };
}

export function writeChordTiming(name, eighths, beats, color = "") {
  const eighthSigns = (eighths > 0 ? ">" : "<").repeat(Math.abs(eighths || 0));
  const beatSigns = (beats > 0 ? "_" : "^").repeat(Math.abs(beats || 0));
  return name + eighthSigns + beatSigns + color;
}

/** `color` : signe de la couleur, ou rien pour revenir au noir. */
export function setChordColor(chord, color) {
  const { name, eighths, beats } = readChordTiming(chord);
  return writeChordTiming(name, eighths, beats, color);
}

/** Accord écrit dans une grille, sans ses signes de décalage. */
export const stripChordTiming = (chord) => readChordTiming(chord).name;

/** Change le nom d'un accord et garde son décalage et sa couleur. */
export function renameChord(chord, rename) {
  const { name, eighths, beats, color } = readChordTiming(chord);
  return writeChordTiming(rename(name), eighths, beats, color);
}

/** Accord tel qu'on le tape : les décalages deviennent des flèches. */
export const formatTypedChord = (chord) =>
  String(chord).replace(TIMING, (signs) => signs.replace(SIGN, (sign) => ARROWS[sign] || sign));

/** Texte tapé → signes de la grille : flèches, pastilles de couleur et silences reconnus. */
export const readTypedText = (text) =>
  Object.entries(COLOR_DOTS)
    .reduce((typed, [sign, dot]) => typed.replaceAll(dot, sign), String(text))
    .replace(TYPED_SILENCE, `$1${SILENCE}`)
    .replace(/[▶▸►]/g, ">")
    .replace(/[◀◂◄]/g, "<")
    .replace(/→/g, "_")
    .replace(/←/g, "^");

/** Nombre de croches d'une mesure ; `barLength` : sa durée, en rondes (6/8 → 0,75). */
export const countEighths = (barLength) => Math.max(1, Math.round(barLength * 8));
export const countEighthsPerBeat = (eighths) => (eighths % 3 === 0 ? 3 : 2);

/**
 * Croche où commence chaque accord : ils se partagent la mesure, puis sont décalés. Un accord avancé
 * peut commencer dans la mesure d'avant (nombre négatif).
 */
export function listChordStarts(bar, barLength) {
  const eighths = countEighths(barLength);
  const perBeat = countEighthsPerBeat(eighths);
  return bar.map((chord, index) => {
    const usualStart = Math.round((index / bar.length) * eighths);
    if (chord === SAME_CHORD) return usualStart;
    const timing = readChordTiming(chord);
    const beatShift = timing.beats * perBeat;
    const start = Math.min(eighths - 1, usualStart + timing.eighths + beatShift);
    return Math.max(Math.min(-1, beatShift - 1), start);
  });
}

/** Accord entendu à cette croche de la mesure. */
export function findChordAt(bar, eighth, barLength) {
  let found = 0;
  let latestStart = -Infinity;
  listChordStarts(bar, barLength).forEach((start, index) => {
    if (start > eighth + 1e-6 || start < latestStart) return;
    latestStart = start;
    found = index;
  });
  return found;
}
