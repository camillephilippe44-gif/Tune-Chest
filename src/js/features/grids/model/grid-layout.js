/**
 * Découpe une grille pour l'affichage. Rend des blocs `{ title, part, place, hasGap, rows }` :
 * `title` = section d'une chanson, `part` = lettre d'une partie (A, A′…), encadrée devant ses lignes ;
 * `place` = hauteur de cette lettre, de 0 en haut à 1 en bas.
 * Une ligne : `{ start, end, hasGap, repeat, repeatRows }` ; `repeat` est écrit à droite s'il existe, au
 * milieu des `repeatRows` lignes qui finissent par celle-ci.
 */
import { last } from "../../../shared/lists.js";
import { getBarsPerLine, hasRepeats } from "./blocks.js";
import { getPartPosition } from "./part-labels.js";
import { listParts, listRows } from "./parts.js";

export function layOutGrid(grid) {
  const barCount = grid.m?.length || 0;
  const { sn: sections } = grid;
  if (sections?.n === barCount && !hasRepeats(grid)) return layOutSections(grid, sections.i);
  const parts = listParts(grid);
  return parts ? layOutParts(grid, parts) : [{ rows: describeRows(listRows(grid)) }];
}

/** La dernière ligne d'un bloc joué plusieurs fois porte le « ×2 ». */
const describeRows = (rows) =>
  rows.map((row, index) => ({
    start: row.start,
    end: row.end,
    hasGap: index > 0 && row.isBlockStart,
    repeat: row.isBlockEnd && row.repeat > 1 ? row.repeat : null,
    repeatRows: rows.filter(({ block }) => block === row.block).length,
  }));

/** Sections d'une chanson, `[[première mesure, nom], …]` : elles n'ont pas forcément 8 mesures. */
function layOutSections(grid, sections) {
  const barsPerLine = getBarsPerLine(grid);
  return sections.map(([start, title], index) => {
    const end = sections[index + 1]?.[0] ?? grid.m.length;
    const rows = [];
    for (let rowStart = start; rowStart < end; rowStart += barsPerLine) {
      const hasGap = rowStart === start && index > 0 && !title;
      rows.push({ start: rowStart, end: Math.min(end, rowStart + barsPerLine), hasGap });
    }
    return { title, rows };
  });
}

function layOutParts(grid, rows) {
  const groups = [];
  for (const row of rows) {
    if (last(groups)?.[0].group === row.group) last(groups).push(row);
    else groups.push([row]);
  }
  return groups.map((group, index) => {
    const [first] = group;
    const previous = index ? last(groups[index - 1]) : null;
    return {
      part: first.label,
      place: (getPartPosition(grid, first.group, group.length) + 1) / (2 * group.length),
      hasGap: Boolean(previous) && (first.isBlockStart || previous.part !== first.part),
      rows: describeRows(group),
    };
  });
}
