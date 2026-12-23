/** Tonalités écrites dans une partition, pour montrer les notes de la gamme. Aucun accès à l'écran. */
const KEY = /^([A-Ga-g])([#b♯♭]?)\s*([A-Za-z]*)/;
const FIELD = /^K:[ \t]*([^\s%\]]+)|\[K:[ \t]*([^\]\s]+)[^\]]*\]/gm;
const TONICS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const NAMES = { C: "Do", D: "Ré", E: "Mi", F: "Fa", G: "Sol", A: "La", B: "Si" };
const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];
const MODES = {
  "": { degree: 0, name: "majeur" },
  maj: { degree: 0, name: "majeur" },
  ion: { degree: 0, name: "ionien" },
  m: { degree: 5, name: "mineur" },
  min: { degree: 5, name: "mineur" },
  aeo: { degree: 5, name: "éolien" },
  dor: { degree: 1, name: "dorien" },
  phr: { degree: 2, name: "phrygien" },
  lyd: { degree: 3, name: "lydien" },
  mix: { degree: 4, name: "mixolydien" },
  loc: { degree: 6, name: "locrien" },
};
const OCTAVE = 12;

/**
 * `Edor` → `{ text: "Edor", tonic: 4, scale: Set des 7 notes, letter: "E", noteName: "Mi",
 * accidental: "", modeName: "dorien" }`, ou `null`.
 */
export function readKey(text) {
  const match = KEY.exec(text || "");
  if (!match) return null;
  const letter = match[1].toUpperCase();
  const accidental = match[2].replace("#", "♯").replace("b", "♭");
  const shift = { "♯": 1, "♭": -1 }[accidental] || 0;
  const tonic = (TONICS[letter] + shift + OCTAVE) % OCTAVE;
  const modeText = match[3].toLowerCase().slice(0, 3);
  const { degree, name } = MODES[modeText] || MODES[modeText[0] === "m" ? "m" : ""];
  const scale = MAJOR_SCALE.map(
    (semitone) => (tonic + semitone - MAJOR_SCALE[degree] + OCTAVE) % OCTAVE,
  );
  return {
    text,
    tonic,
    scale: new Set(scale),
    letter,
    noteName: NAMES[letter],
    accidental,
    modeName: name,
  };
}

/** Tonalités successives, avec leur position dans le texte : `[{ …, start }]`. */
export function listKeys(abc) {
  const keys = [];
  for (const match of abc.matchAll(FIELD)) {
    const key = readKey(match[1] || match[2]);
    const isNew = key && keys[keys.length - 1]?.text !== key.text;
    if (isNew) keys.push({ ...key, start: match.index });
  }
  return keys;
}
export const findKeyAt = (keys, position) =>
  keys.reduce((current, key) => (key.start <= position ? key : current), keys[0]);
