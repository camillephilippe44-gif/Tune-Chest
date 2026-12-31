/** La grille dans l'éditeur : dessin, mesures choisies, suivi de la lecture. */
import { DIAGRAMS_ON_BARS, DIAGRAMS_ON_TOP, getDiagramPlace } from "../../../bridges/diagrams.js";
import { createViewerStrip } from "../../../bridges/grids.js";
import { watchDiagrams } from "../diagram-choice.js";
import { createBarGrid } from "../drawing/bar-grid.js";
import { watchBarPress } from "../../../shared/bar-press.js";
import { mountScrollRail } from "../../../shared/scroll-rail/scroll-rail.js";
import { findFirstVisible, rememberPlace } from "../../../shared/ink/still-page.js";
import { watchSplitPen } from "../../../shared/ink/split-pen.js";
import { listParts } from "../../../shared/music/bar-places.js";
import { findTouchedPlace } from "../drawing/chosen-place.js";
import { selectBar, selectFrom, selectRange, touchBar } from "../model/selection.js";
import { clearCursor, showCursor } from "../playback/cursor.js";
import { settings } from "../settings.js";
import { createWritingBar } from "../../../shared/ink/writing-bar.js";
import { describeBarCut } from "./bar-cut.js";
import { watchHandwriting } from "./handwriting.js";
import { preferences } from "./preferences.js";

const LARGEST_TEXT = 22;

export function mountGrid({ dialog, grid: container, diagramStrip, panel, writingBar }, editor) {
  const { selection } = editor;
  const markSelected = () => {
    const selected = new Set(editor.listSelected());
    for (const bar of container.querySelectorAll(".grid-bar[data-bar]")) {
      bar.classList.toggle("is-selected", selected.has(Number(bar.dataset.bar)));
    }
  };
  container.addEventListener("click", (event) => {
    const bar = event.target.closest(".grid-bar[data-bar]");
    if (!bar) return;
    const index = Number(bar.dataset.bar);
    editor.isFollowing = false;
    if (canChoosePart(index, event)) {
      const { bar: places } = editor.getPlaces();
      editor.choosePart(findTouchedPlace(places, bar, event, editor.grid.ts));
    } else {
      editor.forgetPlaces();
      touchBar(selection, index, { extends: event.shiftKey });
    }
    editor.redraw();
  });
  /** Dans la mesure déjà choisie, toucher un accord choisit sa place. */
  const canChoosePart = (index, { shiftKey }) =>
    !shiftKey &&
    !selection.range &&
    !selection.isExtending &&
    index === selection.current &&
    listParts(editor.getPlaces().bar).length > 1;
  watchBarPress(container, {
    canPress: ({ target }) => !target.closest("input"),
    onChoose(firstCell, lastCell, isPressed) {
      const [first, last] = [firstCell, lastCell].map((cell) => Number(cell.dataset.bar));
      editor.isFollowing = false;
      if (isPressed) selectFrom(selection, first, last);
      else if (first === last) selectBar(selection, first);
      else selectRange(selection, first, last);
      markSelected();
    },
    onEnd: editor.redraw,
  });
  mountScrollRail(dialog, {
    scroller: ".grid-editor-page",
    header: ".grid-editor-header",
    footer: ".grid-editor-panel",
  });
  // Toute la fenêtre : un trait peut partir un peu au-dessus de la grille.
  watchSplitPen(dialog, {
    readBar(cell) {
      if (preferences.isHandwriting && !preferences.writing.isCutting) return null;
      return describeBarCut(editor, Number(cell.dataset.bar));
    },
    onSplit: (cell, bar) => editor.drawBar(Number(cell.dataset.bar), bar),
    onClear: (cells) => editor.clearBars(cells.map((cell) => Number(cell.dataset.bar))),
  });
  watchHandwriting(dialog, editor, { drawBars });
  for (const place of [container, diagramStrip]) {
    watchDiagrams(place, {
      getGrid: () => editor.grid,
      onInstrument: editor.redraw,
      onPosition: editor.commit,
    });
  }
  return { draw, drawBars, follow, markSelected, scrollToSelection };

  function draw() {
    const { isHandwriting } = preferences;
    const putBack = dialog.classList.contains("is-handwriting") !== isHandwriting && holdPlace();
    dialog.classList.toggle("is-handwriting", isHandwriting);
    drawWritingBar();
    drawBars();
    if (putBack) putBack();
  }

  function drawWritingBar() {
    const { isHandwriting, writing } = preferences;
    const bars = isHandwriting ? [createWritingBar(writing, drawWritingBar)] : [];
    writingBar.replaceChildren(...bars);
    panel.classList.toggle("is-folded", isHandwriting && writing.isFolded);
  }

  /** En changeant de mode, les cases changent de taille : la première visible reste en place. */
  function holdPlace() {
    const page = container.closest(".grid-editor-page");
    const cell = findFirstVisible(page, container.querySelectorAll(".grid-bar[data-bar]"));
    const selector = `.grid-bar[data-bar="${cell?.dataset.bar}"]`;
    return rememberPlace(page, () => container.querySelector(selector));
  }

  function drawBars() {
    const place = getDiagramPlace();
    const isOnTop = place === DIAGRAMS_ON_TOP;
    diagramStrip.replaceChildren(
      ...(isOnTop ? [createViewerStrip(editor.grid, editor.showChord)] : []),
    );
    container.replaceChildren(
      createBarGrid(editor.grid, {
        isEditable: true,
        selection: new Set(editor.listSelected()),
        places: selection.range ? null : editor.getPlaces(),
        getBar: editor.getBarAt,
        hasDiagrams: place === DIAGRAMS_ON_BARS,
        textSize: Math.min(settings.textSize, LARGEST_TEXT),
      }),
    );
  }

  /** Montre la mesure entendue. Rend `true` si elle devient la mesure choisie. */
  function follow(time, score) {
    clearCursor(container);
    if (time < 0) return false;
    const { grid, tune } = editor;
    const { bar, element } = showCursor(container, { grid, score, time, partCount: tune.parts });
    const isSame = bar === selection.current;
    if (!element || !editor.isFollowing || selection.range || isSame) return false;
    selectBar(selection, bar);
    markSelected();
    element.scrollIntoView({ block: "nearest" });
    return true;
  }

  function scrollToSelection() {
    const bar = container.querySelector(".is-selected");
    bar?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
}
