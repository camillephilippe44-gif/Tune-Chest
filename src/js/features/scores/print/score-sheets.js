/** Feuilles A4 d'une partition, pour l'aperçu et le PDF. */
import { updateCssVariables } from "../../../shared/dom.js";
import { paginate } from "../../../shared/print/pagination.js";
import { createBench, drawSheet, getSheet } from "../../../shared/print/sheets.js";
import { createScorePaper, isLandscape } from "./paper.js";

/** Mise en page hors de l'écran ; `remove()` à la fin. */
export function createScoreSheets(tune, abc) {
  const bench = createBench("score-bench printed-score");
  bench.dataset.abcv = "sc";
  return { draw, remove: () => bench.remove() };

  /** `density` : points par pixel. Rend une image par feuille. */
  function draw(options, density) {
    const sheet = getSheet(isLandscape(options));
    updateCssVariables(bench, { "--paper-width": `${sheet.width}px` });
    const paper = createScorePaper(tune, abc, options);
    bench.replaceChildren(...paper.nodes);
    paper.draw();
    const { top: origin } = bench.getBoundingClientRect();
    const blocks = paper.nodes
      .flatMap(({ children }) => [...children])
      .map((element) => ({ element, box: element.getBoundingClientRect() }))
      .filter(({ box }) => box.height > 0);
    const boxes = blocks.map(({ box }) => ({ top: box.top - origin, bottom: box.bottom - origin }));
    return paginate(boxes, sheet.height).map(({ top, first, last }) => {
      const elements = blocks.slice(first, last + 1).map(({ element }) => element);
      return drawSheet(elements, { bench, sheet, density, top });
    });
  }
}
