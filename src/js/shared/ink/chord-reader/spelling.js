/**
 * Accords qu'on peut écrire, signe après signe : après une note, ce qui peut suivre. Aucun accès à
 * l'écran.
 */
const NOTES = "ABCDEFG";
const TYPES = [
  "m",
  "7",
  "m7",
  "m6",
  "m9",
  "m7b5",
  "6",
  "9",
  "11",
  "13",
  "5",
  "2",
  "4",
  "Δ",
  "Δ7",
  "M7",
  "maj7",
  "sus",
  "sus2",
  "sus4",
  "7sus4",
  "add9",
  "°",
  "°7",
  "dim",
  "ø",
  "ø7",
  "+",
];
const END = "";
const SLASH = "/";

/** Arbre des signes : `{ sign: branche }`, `END` si l'accord peut finir là. */
function createTree() {
  const bass = {};
  for (const note of NOTES) bass[note] = { [END]: true, "#": { [END]: true }, b: { [END]: true } };
  const finish = (branch) => Object.assign(branch, { [END]: true, [SLASH]: bass });
  const addTypes = (branch) => {
    for (const type of TYPES) {
      let place = branch;
      for (const sign of type) place = place[sign] ??= {};
      finish(place);
    }
    return finish(branch);
  };
  const root = { "%": { [END]: true }, N: { C: { [END]: true } } };
  for (const note of NOTES) {
    root[note] = addTypes({ "#": addTypes({}), b: addTypes({}) });
  }
  return root;
}

export const FIRST_SIGNS = createTree();
export const canEnd = (branch) => Boolean(branch[END]);
export const listNext = (branch) => Object.keys(branch).filter(Boolean);
/** Signes à connaître pour lire les accords, dans l'ordre où on les apprend. */
export const TAUGHT_SIGNS = [..."ABCDEFG", ..."#bm7/", ..."2469su", "%"];
