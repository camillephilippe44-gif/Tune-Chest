/**
 * Portée infinie, sur grand écran : huit mesures en petit sous la grande portée. Un cadre montre ce
 * qu'on voit ; on le déplace, ou on touche l'endroit voulu. Les flèches changent de huit mesures.
 */
import { loadTemplates, updateCssVariables } from "../../../../shared/dom.js";
import {
  getBarStart,
  listDrawnBars,
  listMainStaves,
} from "../../../../shared/score-view/bar-numbers.js";
import { findGroup, keepInside, listGroups } from "./groups.js";
import html from "./overview.html";

const render = loadTemplates(html);
const LARGE_SCREEN = "(min-width: 600px) and (min-height: 600px)";
/** L'aperçu reste plus petit que la portée, même avec peu de mesures. */
const MAX_SCALE = 0.8;
/** Place pour le premier numéro, à cheval sur sa barre. */
const SIDE = 22;
/** Numéros des mesures, en pixels de l'écran. */
const NUMBER_SIZE = 12;

/** `beforeMove()` : avant que la grande portée ne bouge. */
export function createOverview(session, paper, { beforeMove }) {
  const { refs } = render("overview");
  let groups = [];
  let shown = 0;
  /** Longueur de portée montrée d'un coup ; la même pour tous les groupes. */
  let span = 1;
  /** Longueur de toute la portée, et sa place dans la page qui défile. */
  let width = 0;
  let origin = 0;
  /** Agrandissement de la grande portée : l'aperçu se dessine sans lui. */
  let scale = 1;
  let height = 1;
  /** Distance entre le bord du cadre et le doigt qui le tient, ou `null`. */
  let grip = null;
  let frame = 0;

  const readPlace = () => ({
    left: paper.scrollLeft - origin,
    visible: paper.clientWidth,
    width,
  });

  refs.view.addEventListener("pointerdown", hold);
  refs.view.addEventListener("pointermove", move);
  for (const type of ["pointerup", "pointercancel"]) refs.view.addEventListener(type, release);
  refs.previous.addEventListener("click", () => goToGroup(shown - 1));
  refs.next.addEventListener("click", () => goToGroup(shown + 1));
  paper.addEventListener("scroll", follow, { passive: true });
  addEventListener("resize", draw);

  return { element: refs.overview, draw, stop };

  function stop() {
    cancelAnimationFrame(frame);
    removeEventListener("resize", draw);
  }

  /** À chaque nouveau dessin de la partition. */
  function draw() {
    const svg = paper.querySelector("svg");
    const isUseful =
      session.isLine && session.score.notes.length > 0 && svg && matchMedia(LARGE_SCREEN).matches;
    refs.overview.hidden = !isUseful;
    if (!isUseful) return;
    const box = svg.getBoundingClientRect();
    width = box.width;
    // abcjs agrandit son dessin après coup, et compte déjà cet agrandissement dans sa hauteur.
    scale = width / Number(svg.getAttribute("width"));
    height = Number(svg.getAttribute("height")) / scale;
    origin = box.left - paper.getBoundingClientRect().left + paper.scrollLeft;
    groups = listGroups(listStarts(svg), width);
    refs.overview.hidden = width <= paper.clientWidth + 1;
    if (refs.overview.hidden) return;
    const longest = Math.max(...groups.map(({ start, end }) => end - start));
    span = Math.max(longest + 2 * SIDE, refs.view.clientWidth / MAX_SCALE);
    const copy = svg.cloneNode(true);
    copy.removeAttribute("style");
    refs.drawing.replaceChildren(copy);
    const shrink = span / scale / refs.view.clientWidth;
    updateCssVariables(refs.overview, { "--number-size": `${NUMBER_SIZE * shrink}px` });
    show();
  }

  function listStarts(svg) {
    const [staff] = listMainStaves(svg);
    return listDrawnBars(session.score.visual)
      .filter(({ isFirst }) => isFirst)
      .map((bar) => ({ number: bar.number, x: getBarStart(bar, staff) * scale }));
  }

  function show() {
    const place = readPlace();
    if (grip === null) shown = findGroup(groups, place);
    const start = groups[shown].start - SIDE;
    const box = [start / scale, 0, span / scale, height];
    refs.drawing.setAttribute("viewBox", box.join(" "));
    updateCssVariables(refs.frame, {
      "--frame-left": `${((place.left - start) / span) * 100}%`,
      "--frame-width": `${(place.visible / span) * 100}%`,
    });
    refs.previous.disabled = shown === 0;
    refs.next.disabled = shown === groups.length - 1;
  }

  function follow() {
    if (refs.overview.hidden) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(show);
  }

  function goToGroup(index) {
    beforeMove();
    const group = groups[index];
    if (group) paper.scrollLeft = index ? group.start + origin - SIDE : 0;
  }

  /** Place touchée, le long de la grande portée. */
  function readTouched({ clientX }) {
    const box = refs.drawing.getBoundingClientRect();
    return groups[shown].start - SIDE + ((clientX - box.left) / box.width) * span;
  }
  function hold(event) {
    if (event.button > 0 || grip !== null) return;
    beforeMove();
    refs.view.setPointerCapture(event.pointerId);
    const { left, visible } = readPlace();
    const distance = readTouched(event) - left;
    const isOnFrame = distance >= 0 && distance <= visible;
    grip = isOnFrame ? distance : visible / 2;
    move(event);
  }
  function move(event) {
    if (grip === null) return;
    const left = readTouched(event) - grip;
    paper.scrollLeft = keepInside(groups[shown], left, paper.clientWidth) + origin;
  }
  function release() {
    if (grip === null) return;
    grip = null;
    follow();
  }
}
