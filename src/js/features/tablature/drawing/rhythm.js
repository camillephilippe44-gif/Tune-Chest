/** Dessine le rythme sous une ligne de tablature. */
import { describeRhythm } from "../model/rhythm-signs.js";
import { createShape, measure } from "./svg.js";

const NO_GROUP = -1;
const DOT_RADIUS = 1.1;
/** Une ligature peut dépasser de la portée jusqu'à cette hauteur. */
const BEAM_HEIGHT = 70;
const TOLERANCE = 1.5;
/** Hauteurs du rythme, sous la dernière corde. */
const TOP = 3;
export const RHYTHM_HEIGHT = 15;

/** `numbers` : chiffres de la ligne (tab-numbers.js) ; `staff` et `tablature` : cadres des portées. */
export function createRhythm(drawing, numbers, { staff, tablature, lineClass }) {
  const beamBoxes = [...drawing.querySelectorAll(".abcjs-beam-elem")]
    .map(measure)
    .filter((box) => box && box.y > staff.y - BEAM_HEIGHT && box.y < tablature.y);
  const notes = numbers
    .filter(({ box }) => box?.width)
    .map(({ box, duration, staffNote }) => ({
      x: box.x + box.width / 2,
      duration,
      group: findGroup(staffNote && measure(staffNote), beamBoxes),
    }));
  const end = tablature.y + tablature.height;
  const signs = describeRhythm(notes, { top: end + TOP, bottom: end + RHYTHM_HEIGHT });

  const group = createShape("g", { class: `tablature-extra tablature-rhythm ${lineClass}` });
  group.append(
    ...signs.stems.map((d) => createShape("path", { d })),
    ...signs.beams.map((d) => createShape("path", { d, class: "is-beam" })),
    ...signs.dots.map(({ x, y }) => createShape("circle", { cx: x, cy: y, r: DOT_RADIUS })),
  );
  return group;
}

/** Notes reliées par la même ligature sur la portée. */
function findGroup(note, beams) {
  if (!note) return NO_GROUP;
  return beams.findIndex(
    ({ x, width }) => note.x + note.width >= x - TOLERANCE && note.x <= x + width + TOLERANCE,
  );
}
