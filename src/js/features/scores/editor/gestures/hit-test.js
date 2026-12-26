/** Où sont les notes à l'écran. */
const X_MARGIN = 6;
const Y_MARGIN = 12;
/** Classe posée par abcjs sur chaque note : `abcjs-l0` pour la première ligne. */
const LINE_CLASS = /\babcjs-l(\d+)\b/;

const isVisible = ({ width, height }) => width > 0 || height > 0;
const listBoxes = ({ shapes }) =>
  shapes.map((shape) => shape.getBoundingClientRect()).filter(isVisible);

/** Rectangle qui entoure une note, ou `null`. */
function getBounds(note) {
  const boxes = listBoxes(note);
  if (!boxes.length) return null;
  return {
    left: Math.min(...boxes.map(({ left }) => left)),
    top: Math.min(...boxes.map(({ top }) => top)),
    right: Math.max(...boxes.map(({ right }) => right)),
    bottom: Math.max(...boxes.map(({ bottom }) => bottom)),
  };
}

function findClosest(notes, measureDistance) {
  let closest = null;
  let smallest = Infinity;
  for (const note of notes) {
    const bounds = getBounds(note);
    if (!bounds) continue;
    const distance = measureDistance(bounds);
    if (distance >= smallest) continue;
    smallest = distance;
    closest = { note, bounds };
  }
  return closest;
}

/** Note touchée, avec une petite marge autour. */
export function findNoteAt(notes, x, y) {
  const closest = findClosest(notes, ({ left, right, top, bottom }) => {
    const gapX = Math.max(left - x, x - right, 0);
    const gapY = Math.max(top - y, y - bottom, 0);
    return gapX <= X_MARGIN && gapY <= Y_MARGIN ? gapX * 2 + gapY : Infinity;
  });
  return closest?.note || null;
}

const getLine = ({ shapes: [shape] }) => shape?.getAttribute("class")?.match(LINE_CLASS)?.[1];

/** Notes de la ligne la plus proche en hauteur. */
function listNotesOnLine(notes, y) {
  const closest = findClosest(notes, ({ top, bottom }) => {
    const gapY = Math.max(top - y, y - bottom, 0);
    return gapY + Math.abs(y - (top + bottom) / 2) / 1000;
  });
  return closest ? notes.filter((note) => getLine(note) === getLine(closest.note)) : [];
}

/** Endroit où tomberaient les notes lâchées ici : `{ note, bounds, isAfter }`. */
export function findDropTarget(notes, x, y, movedNotes) {
  const getCenter = ({ left, right }) => (left + right) / 2;
  const line = listNotesOnLine(notes, y).filter((note) => !movedNotes.includes(note));
  const closest = findClosest(line, (bounds) => Math.abs(x - getCenter(bounds)));
  return closest && { ...closest, isAfter: x > getCenter(closest.bounds) };
}

export const listNotesInside = (notes, { left, top, right, bottom }) =>
  notes.filter((note) =>
    listBoxes(note).some(
      (box) => box.right >= left && box.left <= right && box.bottom >= top && box.top <= bottom,
    ),
  );

/** Note la plus proche d'un point : sur la ligne à cette hauteur, puis de gauche à droite. */
export function findNearestNote(notes, x, y) {
  const line = listNotesOnLine(notes, y);
  const closest = findClosest(line, ({ left, right }) => Math.abs(x - (left + right) / 2));
  return closest?.note || null;
}
