/** Où sont les portées, les notes et les barres à l'écran, pour écrire dessus au stylet. */
import { getPitch, isRest, listHeads } from "../abc/notes.js";
import { readNoteAt } from "../abc/score.js";
import { isBlank } from "./measures.js";

const GAPS = 4;
const EDGE = 1;
/** Première note de la ligne du bas, selon la clé. */
const BOTTOM_PITCHES = { treble: 2, bass: -10, alto: -4 };

const getCenter = ({ left, right }) => (left + right) / 2;
const getBounds = (shape) => shape?.getBoundingClientRect();

/** Portées visibles : `[{ top, bottom, gap }]`, en pixels. Celles des tablatures ont une autre hauteur. */
export function listStaves(paper) {
  const boxes = [...paper.querySelectorAll(".abcjs-staff")].map(getBounds);
  const heights = boxes.map(({ height }) => height).filter(Boolean);
  const usual = Math.min(...heights);
  return boxes
    .filter(({ height }) => height && Math.abs(height - usual) <= EDGE)
    .map(({ top, bottom, height }) => ({ top, bottom, gap: height / GAPS }));
}

/** Portée la plus proche de cette hauteur. */
export const findStaff = (staves, y) =>
  staves.reduce((best, staff) => (getGap(staff, y) < getGap(best, y) ? staff : best), staves[0]);
const getGap = ({ top, bottom }, y) => Math.abs(y - (top + bottom) / 2);

function getBottomPitch({ visual }) {
  const staff = (visual?.lines || []).flatMap(({ staff: list = [] }) => list)[0];
  return BOTTOM_PITCHES[staff?.clef?.type] ?? BOTTOM_PITCHES.treble;
}
/** Hauteur d'un rond, en numéro de note ; `y` en interlignes depuis la ligne du haut. */
export const toPitch = (score, y) => getBottomPitch(score) + Math.round((GAPS - y) * 2);
const toHeight = (score, pitch) => GAPS - (pitch - getBottomPitch(score)) / 2;

const isOnStaff = (box, { top, bottom, gap }) =>
  box && box.width + box.height > 0 && box.bottom > top - gap * 3 && box.top < bottom + gap * 3;

/** Rond d'une note, ou dessin d'un silence. */
export const getHeadBox = ({ element, shapes }) =>
  getBounds(element.abselem?.heads?.[0]?.graphelem || shapes[0]);

/** Barres écrites : `[{ start, position, box }]`. */
export function listBars({ visual, abc, toPosition }) {
  const end = abc.trimEnd().length;
  return (visual?.lines || [])
    .flatMap(({ staff: list = [] }) => list.slice(0, 1))
    .flatMap(({ voices = [] }) => voices[0] || [])
    .filter(({ el_type: type, startChar }) => type === "bar" && startChar != null)
    .map((element) => ({
      start: toPosition(element.startChar),
      position: toPosition(element.endChar),
      box: getBounds(element.abselem?.elemset?.[0]),
    }))
    .filter(({ start, box }) => start < end && box);
}

/** Notes et silences visibles, sans les places libres : `{ note, index }`. */
export const listVisible = (score) =>
  score.notes.map((note, index) => ({ note, index })).filter(({ note }) => !isBlank(score, note));

/** Notes et barres de cette portée, de gauche à droite : `{ x, index, position, isBar }`. */
export function listPlaces(score, staff) {
  const notes = listVisible(score).map(({ note, index }) => ({
    index,
    position: note.textEnd,
    box: getHeadBox(note),
  }));
  const bars = listBars(score).map((bar) => ({ ...bar, isBar: true }));
  return [...notes, ...bars]
    .filter(({ box }) => isOnStaff(box, staff))
    .map(({ index, position, isBar, box }) => ({ x: getCenter(box), index, position, isBar }))
    .sort((a, b) => a.x - b.x);
}

/** Notes de cette portée, en interlignes : `[{ index, x, heads: [y] }]` ; un silence n'a pas de rond. */
export function listSights(score, staff) {
  return listVisible(score)
    .map(({ note, index }) => ({ note, index, box: getHeadBox(note) }))
    .filter(({ box }) => isOnStaff(box, staff))
    .map(({ note, index, box }) => {
      const written = readNoteAt(score.abc, note);
      const isSilent = !written || isRest(written);
      const heads = isSilent
        ? []
        : listHeads(written).map((head) => toHeight(score, getPitch(head)));
      return { index, x: getCenter(box) / staff.gap, heads };
    })
    .sort((a, b) => a.x - b.x);
}
