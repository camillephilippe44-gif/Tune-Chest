/**
 * Capos dans la grille d'un set entier. Chaque morceau peut avoir le sien : on reconnaît ses mesures
 * au titre, ou au repère, écrit avant elles. `parts` : `[{ title, capo, heardKey }]`.
 */
import { getCommonCapo } from "../../shared/capo/capos.js";
import { getSetCapoShift } from "../../bridges/sheet.js";
import { isBars } from "./elements.js";

const NO_SHIFT = { semitones: 0, spelling: null };
/** Un titre abrégé plus court ne suffit pas à reconnaître un morceau. */
const SHORTEST_TITLE = 5;
const UNKNOWN_TUNES =
  "Capos différents : ce sont ici les vrais accords. " +
  "Pour qu’ils suivent, écris le titre de chaque morceau dans la grille.";

const getPartShift = ({ capo, heardKey }) => getSetCapoShift(capo, heardKey);

/** `{ semitones, spelling, byElement }` ; `byElement` : l'écart de chaque élément s'ils diffèrent. */
export function getSetShift(parts, elements) {
  const capo = getCommonCapo(parts);
  if (capo !== null) return getSetCapoShift(capo, parts[0]?.heardKey);
  const owners = findOwners(parts, elements);
  if (!owners) return NO_SHIFT;
  const shifts = [...owners].map(([id, part]) => [id, getPartShift(part)]);
  return { ...NO_SHIFT, byElement: Object.fromEntries(shifts) };
}

/** Ce qu'il faut savoir des accords affichés ; rien sans capo. */
export function describeSetShift(parts, elements) {
  const capo = getCommonCapo(parts);
  if (capo === 0) return "";
  if (capo) return `Capo ${capo} : les accords sont ceux que tu joues.`;
  if (!findOwners(parts, elements)) return UNKNOWN_TUNES;
  return "Un capo par morceau : les accords sont ceux que tu joues.";
}

/** Morceau de chaque élément (`Map`), ou `null` s'il en manque un ; le premier peut être sans titre. */
export function findOwners(parts, elements) {
  const found = new Set([parts[0]]);
  let current = parts[0];
  const owners = elements.map((element) => {
    current = findPart(parts, isBars(element) ? element.lb : element.tx) || current;
    found.add(current);
    return [element.id, current];
  });
  return found.size === parts.length ? new Map(owners) : null;
}

/** Lettres et chiffres seulement, sans accents, un espace entre les mots. */
const simplify = (text) =>
  String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Le titre reconnu le plus long : « Compo 12 » n'est pas « Compo 1 ». */
function findPart(parts, text) {
  const written = simplify(text);
  if (!written) return null;
  const known = parts.filter(({ title }) => isSameTitle(simplify(title), written));
  return known.sort((a, b) => b.title.length - a.title.length)[0] || null;
}

const isSameTitle = (title, written) =>
  Boolean(title) &&
  (` ${written} `.includes(` ${title} `) ||
    (written.length >= SHORTEST_TITLE && title.startsWith(written)));
