/** Aperçu d'un titre de la setlist : on le déplie en touchant le titre, on le referme de même. */
import { stopPlayback } from "../../../bridges/common.js";
import { render } from "../templates.js";
import { createPreviewContent, drawScores } from "./content.js";

const CONTROLS = "button, input, textarea, select, a";
/** Aperçu ouvert, un seul à la fois : son élément, et de quoi le refermer. */
let opened = { key: null, close: () => {} };

/**
 * `trigger` : zone à toucher ; `toggle` : bouton ▾. `itemKey` retrouve l'élément quand l'écran est
 * redessiné ; `refresh` redessine l'écran (mon capo change les tonalités affichées).
 */
export function mountPreview(card, { trigger, toggle, item, itemKey, setlist, refresh }) {
  let preview = null;
  show(false);
  if (opened.key === itemKey) open();
  toggle.addEventListener("click", change);
  trigger.addEventListener("click", ({ target }) => {
    if (!target.closest(CONTROLS)) change();
  });

  function change() {
    if (preview) {
      close();
      opened = { key: null, close: () => {} };
      return;
    }
    opened.close();
    open();
  }

  function open() {
    opened = { key: itemKey, close };
    fill();
    show(true);
  }

  function fill() {
    const next = render("preview").refs.preview;
    next.append(...createPreviewContent({ item, setlist, refresh, redraw: fill }));
    if (preview) preview.replaceWith(next);
    else card.append(next);
    preview = next;
    // Une partition se dessine à la largeur de sa place : il faut qu'elle soit à l'écran.
    requestAnimationFrame(() => next.isConnected && drawScores(next));
  }

  function close() {
    if (!preview) return;
    if (preview.querySelector("[data-pl]")) stopPlayback();
    preview.remove();
    preview = null;
    show(false);
  }

  function show(isOpen) {
    toggle.textContent = isOpen ? "▴" : "▾";
    toggle.ariaExpanded = String(isOpen);
  }
}
