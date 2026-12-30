/**
 * Barre de défilement toujours visible, à droite : on la fait glisser au doigt, au stylet ou à la
 * souris. Le milieu de l'écran reste libre pour choisir et tracer.
 */
import { setCssVariables } from "../dom.js";

const SMALLEST_THUMB = 48;
/** En dessous, il n'y a presque rien à faire défiler. */
const SMALLEST_SCROLL = 8;

/**
 * Suit `host`, même redessiné. `scroller` : sélecteur de ce qui défile ; `header` et `footer` : ce qui
 * reste fixé par-dessus, en haut et en bas.
 */
export function mountScrollRail(host, { scroller, header, footer }) {
  const rail = document.createElement("div");
  rail.className = "scroll-rail";
  rail.ariaHidden = "true";
  const thumb = document.createElement("span");
  rail.append(thumb);
  let isWaiting = false;
  /** Écart entre le doigt et le haut du curseur. */
  let grabbed = null;

  new MutationObserver(updateSoon).observe(host, { childList: true, subtree: true });
  new ResizeObserver(updateSoon).observe(host);
  host.addEventListener("scroll", updateSoon, { capture: true, passive: true });
  rail.addEventListener("pointerdown", start);
  rail.addEventListener("pointermove", follow);
  for (const name of ["pointerup", "pointercancel"]) {
    rail.addEventListener(name, () => {
      grabbed = null;
    });
  }
  updateSoon();

  function updateSoon() {
    if (isWaiting) return;
    isWaiting = true;
    requestAnimationFrame(() => {
      isWaiting = false;
      update();
    });
  }

  function update() {
    if (rail.parentNode !== host) host.append(rail);
    const { top, height, thumbHeight, range, scrolled } = measure();
    rail.hidden = range < SMALLEST_SCROLL;
    setCssVariables(rail, {
      "--rail-top": `${top}px`,
      "--rail-height": `${height}px`,
      "--thumb-height": `${thumbHeight}px`,
      "--thumb-top": `${range ? (scrolled / range) * (height - thumbHeight) : 0}px`,
    });
  }

  function measure() {
    const find = (selector) => (selector ? host.querySelector(selector) : null);
    const content = find(scroller);
    if (!content) return { top: 0, height: 0, thumbHeight: 0, range: 0, scrolled: 0 };
    const box = content.getBoundingClientRect();
    const top = Math.max(box.top, find(header)?.getBoundingClientRect().bottom || 0);
    const footerBox = find(footer)?.getBoundingClientRect();
    const bottom = Math.min(box.bottom, footerBox?.height ? footerBox.top : Infinity);
    const height = Math.max(0, bottom - top);
    const { scrollHeight, clientHeight, scrollTop: scrolled } = content;
    const thumbHeight = Math.max(SMALLEST_THUMB, (height * clientHeight) / scrollHeight);
    return { content, top, height, thumbHeight, range: scrollHeight - clientHeight, scrolled };
  }

  function start(event) {
    event.preventDefault();
    rail.setPointerCapture(event.pointerId);
    const { top, height } = thumb.getBoundingClientRect();
    const isOnThumb = event.clientY >= top && event.clientY <= top + height;
    grabbed = isOnThumb ? event.clientY - top : height / 2;
    follow(event);
  }

  function follow({ clientY }) {
    if (grabbed === null) return;
    const { content, top, height, thumbHeight, range } = measure();
    if (content) content.scrollTop = ((clientY - grabbed - top) / (height - thumbHeight)) * range;
  }
}
