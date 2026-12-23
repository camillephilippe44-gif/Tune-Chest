/** Quand on déplie une ligne, son bord du haut ne bouge pas à l'écran, même si la liste change. */

/** Attributs qui repèrent une ligne et la retrouvent après un nouveau dessin de la liste. */
const ROW_ATTRIBUTES = ["data-id", "data-set-index", "data-dc", "data-mu", "data-tsx"];
const ROWS = ROW_ATTRIBUTES.map((name) => `[${name}]`).join(",");
const NOT_ROWS = "#azbar, .xb, [role=dialog], .overlay";
/** Durée pendant laquelle la ligne est retenue : le temps que son contenu se dessine. */
const HOLD_MS = 900;
const HIDDEN_ABOVE = 20;

/** Ligne retenue : `{ selector, top, scroller, startTime }`, ou `null`. */
let held = null;

export function keepOpenedRowInPlace() {
  document.addEventListener("click", holdRow, true);
  for (const gesture of ["wheel", "touchmove", "keydown"]) {
    addEventListener(gesture, release, { passive: true, capture: true });
  }
}

function release() {
  held = null;
}

function holdRow({ target }) {
  if (!target.closest || target.closest(NOT_ROWS) || isInFixedPanel(target)) return;
  const row = target.closest(ROWS);
  if (!row) return;
  const { top } = row.getBoundingClientRect();
  if (top < -HIDDEN_ABOVE || top > innerHeight) return;
  const attribute = ROW_ATTRIBUTES.find((name) => row.hasAttribute(name));
  const selector = `[${attribute}="${CSS.escape(row.getAttribute(attribute))}"]`;
  held = { selector, top, scroller: findScroller(row), startTime: performance.now() };
  requestAnimationFrame(putBack);
}

function putBack() {
  if (!held || performance.now() - held.startTime > HOLD_MS) return;
  const row = [...document.querySelectorAll(held.selector)].find(isInList);
  if (row) {
    const move = row.getBoundingClientRect().top - held.top;
    if (Math.abs(move) > 1) scrollListBy(row, move);
  }
  requestAnimationFrame(putBack);
}

function scrollListBy(row, distance) {
  const scroller = held.scroller?.isConnected ? held.scroller : findScroller(row);
  (scroller || window).scrollBy({ top: distance, behavior: "instant" });
}

/** Élément qui défile autour de la ligne, ou `null` si c'est la page entière. */
function findScroller(row) {
  return (
    listParents(row).find((parent) => {
      const canScroll = /auto|scroll/.test(getComputedStyle(parent).overflowY);
      return canScroll && parent.scrollHeight > parent.clientHeight + 2;
    }) || null
  );
}

const isInList = (row) => row.offsetParent !== null && !isInFixedPanel(row);

/** Fenêtre ou panneau posé par-dessus la page (`main` est fixe sur grand écran, sans en être un). */
function isInFixedPanel(element) {
  return [element, ...listParents(element)].some(
    (parent) => getComputedStyle(parent).position === "fixed" && !parent.matches("main"),
  );
}

function listParents(element) {
  const parents = [];
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    if (parent === document.body) break;
    parents.push(parent);
  }
  return parents;
}
