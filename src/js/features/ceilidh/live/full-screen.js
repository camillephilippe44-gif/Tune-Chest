/**
 * Programme en grand, pour le lire, le corriger pendant la soirée, et ouvrir le Live. Chaque figure a
 * les débuts de partitions de ses morceaux, comme l'aperçu des suites.
 */
import { addOptions, setCssVariables, setTextOrRemove } from "../../../shared/dom.js";
import { getRhythmColor } from "../../../bridges/tune.js";
import { render } from "../templates.js";
import { choosePages, isBySet, startCeilidhLive } from "./live.js";
import { openLiveFix } from "./live-fix.js";
import { createWatch } from "../../../shared/score-view/tune-opening.js";
import { isTimed } from "../model/programs.js";
import { createOpening } from "./opening.js";
import { getFigureName, getSetName, listTunes } from "./titles.js";

const PAGES = { figure: "Une page par figure", set: "Une page par set" };

/** `onClose` redessine l'écran d'où l'on vient ; `place` : ce que l'on jouait, en quittant le Live. */
export function openFullScreen(part, onClose = () => {}, place = null) {
  document.querySelector(".ceilidh-full")?.remove();
  const { refs } = render("full-screen");
  const watch = createWatch(refs.window);
  /** Élément de chaque set et de chaque figure. */
  const shown = new Map();

  refs.name.textContent = part.name;
  refs.sets.append(...part.sets.map(createSet));
  mountLive();
  refs.close.addEventListener("click", () => {
    refs.window.remove();
    onClose();
  });
  document.body.append(refs.window);
  if (place) (shown.get(place.figure) || shown.get(place.set))?.scrollIntoView();

  function mountLive() {
    addOptions(
      refs.pages,
      Object.entries(PAGES).map(([value, label]) => ({ value, label })),
    );
    refs.pages.value = isBySet() ? "set" : "figure";
    refs.pages.addEventListener("change", () => choosePages(refs.pages.value === "set"));
    if (place) refs.live.textContent = "▶ Reprendre";
    refs.live.addEventListener("click", () => {
      refs.window.remove();
      startCeilidhLive(part, {
        place,
        onLeave: (reached) => openFullScreen(part, onClose, reached),
      });
    });
  }

  function createSet(set) {
    const { refs: parts } = render("full-screen-set");
    // Un seul set : son nom est déjà celui de l'écran.
    if (part.sets.length === 1 && set.name === part.name) parts.title.remove();
    else parts.title.textContent = getSetName(part, set);
    parts.set.classList.toggle("is-timed", isTimed(set));
    parts.set.append(...set.figs.map((figure, index) => createFigure(set, figure, index)));
    shown.set(set, parts.set);
    return parts.set;
  }

  function createFigure(set, figure, index) {
    const { refs: parts } = render("full-screen-figure");
    setCssVariables(parts.figure, { "--rc": getRhythmColor(figure.r) });
    parts.title.textContent = getFigureName(figure, index, set);
    setTextOrRemove(parts.remark, figure.n);
    parts.fix.addEventListener("click", () => openLiveFix(set, figure, () => redraw(set, figure)));
    const tunes = listTunes(figure);
    if (tunes.length) parts.empty.remove();
    parts.tunes.append(...tunes.map((described) => createOpening(described, watch)));
    shown.set(figure, parts.figure);
    return parts.figure;
  }

  /** La figure corrigée reste où elle était à l'écran. */
  function redraw(set, figure) {
    const getTop = () => shown.get(figure).getBoundingClientRect().top;
    const top = getTop();
    shown.get(set).replaceWith(createSet(set));
    if (set.figs.includes(figure)) refs.window.scrollTop += getTop() - top;
  }
}
