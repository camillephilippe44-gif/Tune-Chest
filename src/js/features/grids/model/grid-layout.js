/**
 * Découpe une grille pour l'affichage. Rend des blocs `{ title, part, hasGap, rows }` :
 * `title` = section d'une chanson, `part` = lettre d'une partie (A, A′…), encadrée devant ses lignes.
 * Une ligne : `{ start, end, hasGap, repeat }` ; `repeat` est écrit au bout de la ligne s'il existe.
 */
import { last } from "../../../shared/lists.js";
import { getBarsPerLine, hasRepeats } from "./blocks.js";
import { listParts, listRows } from "./parts.js";

export function layOutGrid(grid) {
  const barCount = grid.m?.length || 0;
  const { sn: sections } = grid;
  if (sections?.n === barCount && !hasRepeats(grid)) return layOutSections(grid, sections.i);
  const parts = listParts(grid);
  return parts ? layOutParts(parts) : [{ rows: listRows(grid).map(describeRow) }];
}

/** Dernière ligne d'un bloc joué plusieurs fois : on y écrit « ×2 ». */
const describeRow = (row, index) => ({
  start: row.start,
  end: row.end,
  hasGap: index > 0 && row.isBlockStart,
  repeat: row.isBlockEnd && row.repeat > 1 ? row.repeat : null,
});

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

function layOutParts(rows) {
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
      hasGap: Boolean(previous) && (first.isBlockStart || previous.part !== first.part),
      rows: group.map(describeRow),
    };
  });
}
