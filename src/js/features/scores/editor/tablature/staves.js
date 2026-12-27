/** Où sont les lignes de tablature, leurs cordes et leurs chiffres à l'écran. */

const TAB_STAVES = ".abcjs-staff.abcjs-v1";
const LINE_CLASS = /\babcjs-l(\d+)\b/;
/** Au-dessus de la première corde et sous la dernière, un clic compte encore. */
const Y_MARGIN = 7;
/** Première note d'une partition vide : après la clé et le chiffrage. */
const FIRST_NOTE_SPACE = 70;

const readLine = (shape) => LINE_CLASS.exec(shape?.getAttribute("class"))?.[1];
const getCenter = ({ left, right }) => (left + right) / 2;

/** Lignes de tablature : `[{ line, left, top, bottom }]`, de la corde aiguë à la corde grave. */
const listStaves = (paper) =>
  [...paper.querySelectorAll(TAB_STAVES)].map((staff) => {
    const { left, top, bottom } = staff.getBoundingClientRect();
    return { line: readLine(staff), left, top, bottom };
  });

/** Milieu d'une note : son chiffre, sinon sa tête sur la portée. */
export function getNoteX({ shapes: [shape], element }) {
  const number = shape?._tb?.[0];
  const text = number?.matches("text") ? number : number?.querySelector("text");
  const head = element.abselem?.heads?.[0]?.graphelem;
  const drawn = text || head || shape;
  return drawn ? getCenter(drawn.getBoundingClientRect()) : null;
}

/** Corde et note touchées : `{ string, note }`, ou `null` hors de la tablature. */
export function findPlace(paper, notes, count, { x, y }) {
  const staff = listStaves(paper).find(
    ({ top, bottom }) => y >= top - Y_MARGIN && y <= bottom + Y_MARGIN,
  );
  if (!staff) return null;
  const gap = (staff.bottom - staff.top) / (count - 1);
  const string = Math.max(0, Math.min(count - 1, Math.round((y - staff.top) / gap)));
  const distances = notes
    .filter(({ shapes }) => readLine(shapes[0]) === staff.line)
    .map((note) => ({ note, distance: Math.abs(getNoteX(note) - x) }))
    .sort((a, b) => a.distance - b.distance);
  return { string, note: distances[0]?.note || null };
}

/** Centre d'une case à l'écran : `{ x, y, gap }`. Sans note, le début de la partition. */
export function locate(paper, note, string, count) {
  const staves = listStaves(paper);
  const staff = note ? staves.find(({ line }) => line === readLine(note.shapes[0])) : staves[0];
  if (!staff) return null;
  const gap = (staff.bottom - staff.top) / (count - 1);
  const x = note ? getNoteX(note) : staff.left + FIRST_NOTE_SPACE;
  return x == null ? null : { x, y: staff.top + string * gap, gap };
}
