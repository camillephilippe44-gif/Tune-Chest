/** Agrandir avec deux doigts une partition, une grille ou une suite affichée en plein écran. */
import { updateCssVariables } from "./dom.js";

const MIN = 1;
const MAX = 4;
/** En dessous, le mouvement des doigts ne se voit pas. */
const MIN_CHANGE = 0.01;
/** Pavé tactile d'un ordinateur : distance parcourue pour doubler la taille, environ. */
const WHEEL_SPEED = 200;
const FULL_SCREENS = "#svmod, .full-score";

const watched = new WeakSet();

/**
 * `scroller` : la zone qui défile. Le point entre les doigts reste en place. `canZoom` : faux pendant
 * qu'on écrit.
 */
export function enablePinchZoom(scroller, canZoom = () => true) {
  if (!scroller || watched.has(scroller)) return;
  watched.add(scroller);
  const reset = createResetButton();
  let zoom = MIN;
  let start = null;
  let frame = 0;

  function draw() {
    scroller.classList.toggle("is-pinch-zoomed", zoom !== MIN);
    updateCssVariables(scroller, { "--pinch-zoom": zoom === MIN ? "" : String(zoom) });
    if (!reset.isConnected) (scroller.closest(FULL_SCREENS) || scroller.parentNode).append(reset);
    reset.hidden = zoom === MIN;
    reset.textContent = `${Math.round(zoom * 100)} %`;
  }
  /** Prépare le changement de taille autour d'un point ; la fonction rendue l'affiche. */
  function zoomAround({ x, y }, newZoom) {
    const left = (scroller.scrollLeft + x) / zoom;
    const top = (scroller.scrollTop + y) / zoom;
    zoom = newZoom;
    return () => {
      draw();
      scroller.scrollLeft = left * zoom - x;
      scroller.scrollTop = top * zoom - y;
    };
  }
  const toLocal = ({ x, y }) => {
    const { left, top } = scroller.getBoundingClientRect();
    return { x: x - left, y: y - top };
  };

  reset.addEventListener("click", () => zoomAround({ x: 0, y: 0 }, MIN)());
  scroller.addEventListener(
    "touchstart",
    ({ touches }) => {
      if (touches.length === 2 && canZoom()) start = { distance: measureDistance(touches), zoom };
    },
    { passive: true },
  );
  scroller.addEventListener(
    "touchmove",
    (event) => {
      const { touches } = event;
      if (touches.length !== 2 || !start) return;
      event.preventDefault();
      const newZoom = limit((start.zoom * measureDistance(touches)) / start.distance);
      if (Math.abs(newZoom - zoom) < MIN_CHANGE) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(zoomAround(toLocal(findMiddle(touches)), newZoom));
    },
    { passive: false },
  );
  scroller.addEventListener(
    "touchend",
    ({ touches }) => {
      if (touches.length < 2) start = null;
    },
    { passive: true },
  );
  // Deux doigts sur un pavé tactile : l'ordinateur les annonce comme une molette avec Ctrl.
  scroller.addEventListener(
    "wheel",
    (event) => {
      if (!event.ctrlKey || !canZoom()) return;
      event.preventDefault();
      const newZoom = limit(zoom * Math.exp(-event.deltaY / WHEEL_SPEED));
      zoomAround(toLocal({ x: event.clientX, y: event.clientY }), newZoom)();
    },
    { passive: false },
  );
}

function createResetButton() {
  const button = document.createElement("button");
  button.className = "pinch-zoom-reset";
  button.title = "Revenir à la taille normale";
  return button;
}

const limit = (zoom) => Math.max(MIN, Math.min(MAX, zoom));

const measureDistance = ([a, b]) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

const findMiddle = ([a, b]) => ({
  x: (a.clientX + b.clientX) / 2,
  y: (a.clientY + b.clientY) / 2,
});
