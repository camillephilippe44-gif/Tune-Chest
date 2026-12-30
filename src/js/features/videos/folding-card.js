/** Une vidéo de la liste : son nom ; dépliée, son contenu. */
import { render } from "./templates.js";

const openIds = new Set();
/** Elle seule : la vidéo demandée se voit tout de suite. */
export function unfold(id) {
  openIds.clear();
  openIds.add(id);
}

/** `open(card, close)` pose le contenu, et rend la fonction qui l'enlève. */
export function createFoldingCard({ id, name, facts }, open) {
  const { card, ...refs } = render("video-card").refs;
  let closeContent = null;
  refs.name.textContent = name;
  refs.facts.textContent = facts;
  const show = () => {
    const isOpen = openIds.has(id);
    card.classList.toggle("is-open", isOpen);
    refs.toggle.setAttribute("aria-expanded", isOpen);
    closeContent?.();
    closeContent = isOpen ? open(card, close) : null;
  };
  function close() {
    openIds.delete(id);
    show();
  }
  refs.toggle.addEventListener("click", () => {
    if (!openIds.delete(id)) openIds.add(id);
    show();
  });
  show();
  return card;
}
