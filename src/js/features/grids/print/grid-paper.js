/** Feuilles A4 d'une grille : titre centré, diagrammes et mesures, recopiés en images. */
import { parseChord } from "../../../bridges/chords.js";
import { displayTitle } from "../../../bridges/common.js";
import { DIAGRAMS_ON_BARS, DIAGRAMS_ON_TOP } from "../../../bridges/diagrams.js";
import { createViewerStrip } from "../../../bridges/grids.js";
import { updateCssVariables } from "../../../shared/dom.js";
import { transposeChord } from "../../../shared/music/chord-names.js";
import { getKeyLabel } from "../../../shared/music/tune-keys.js";
import { paginate } from "../../../shared/print/pagination.js";
import { createBench, drawSheet, getSheet } from "../../../shared/print/sheets.js";
import { fitGrids } from "../drawing/auto-fit.js";
import { createBarGrid } from "../drawing/bar-grid.js";
import { simplifyChord } from "../model/chord-name.js";
import { settings } from "../settings.js";
import { render } from "../templates.js";

/** Taille des accords, en pixels ; la plus grande qui tient sur une page est choisie. */
const SIZES = { min: 12, max: 34 };
const SMALLEST = 9;

export const isLandscape = ({ or: orientation }) => orientation === "l";

/** Mise en page hors de l'écran ; `remove()` à la fin. */
export function createGridPaper(tune, grid) {
  const bench = createBench("grid-paper");
  return { draw, remove: () => bench.remove() };

  /**
   * `or`, `hd`, `dg` : réglages ; `zoom` : 1 pour la plus grande taille qui tient sur une page ;
   * `density` : points par pixel. Rend une image par feuille.
   */
  function draw({ zoom, density, ...options }) {
    const sheet = getSheet(isLandscape(options));
    updateCssVariables(bench, { "--paper-width": `${sheet.width}px` });
    const fits = (textSize) => layOut(textSize, options, sheet).pages.length < 2;
    let size = SIZES.max;
    while (size > SIZES.min && !fits(size)) size--;
    const { blocks, pages } = layOut(Math.max(SMALLEST, size * zoom), options, sheet);
    return pages.map(({ top, first, last: end }) =>
      drawSheet(blocks.slice(first, end + 1), { bench, top, sheet, density }),
    );
  }

  function layOut(textSize, { hd: hasDetails, dg: place }, { height }) {
    const heading = createHeading(tune, grid, { hasDetails, place });
    const bars = createBarGrid(grid, { textSize, hasDiagrams: place === DIAGRAMS_ON_BARS });
    bench.replaceChildren(heading, bars);
    fitGrids(bench);
    const blocks = [heading, ...bars.children];
    const { top } = bench.getBoundingClientRect();
    const boxes = blocks.map((block) => {
      const box = block.getBoundingClientRect();
      return { top: box.top - top, bottom: box.bottom - top };
    });
    return { blocks, pages: paginate(keepDiagramsWithBars(blocks, boxes), height) };
  }
}

/** Une ligne de diagrammes reste avec les mesures qui la suivent. */
function keepDiagramsWithBars(blocks, boxes) {
  return boxes.map((box, index) =>
    blocks[index].matches(".grid-diagram-row") ? { ...box, bottom: boxes[index + 1].bottom } : box,
  );
}

function createHeading(tune, grid, { hasDetails, place }) {
  const { content, refs } = render("grid-paper-heading");
  refs.title.textContent = displayTitle(tune.title);
  const details = [
    tune.rhythm,
    getKeyLabel(tune),
    grid.capo && `capo ${grid.capo}`,
    tune.comp,
  ].filter(Boolean);
  if (hasDetails) refs.details.textContent = details.join(" · ");
  else refs.details.remove();
  if (place === DIAGRAMS_ON_TOP) refs.diagrams.append(...listDiagrams(grid));
  else refs.diagrams.remove();
  return content.firstElementChild;
}

/** Les accords tels qu'on les lit sur la grille : capo et niveau d'affichage compris. */
function listDiagrams(grid) {
  const strip = createViewerStrip(grid, (chord) =>
    simplifyChord(transposeChord(chord, -(grid.capo || 0)), settings.chordLevel, parseChord),
  );
  return [...strip.querySelectorAll("[data-dgn] svg")];
}
