/** Signes d'un musicien : créateur de l'appli, membre d'honneur. */
import { loadTemplates } from "../../shared/dom.js";
import html from "./badge.html";
import { getRole } from "./roles.js";

const render = loadTemplates(html);

/** Rend un fragment, vide pour un musicien sans signe. */
export function createBadge(userId) {
  const { superbeta: isCreator, honor: isHonored } = getRole(userId);
  const { refs } = render("badge");
  const badge = document.createDocumentFragment();
  if (isCreator) badge.append(" ", refs.creator);
  if (isHonored) badge.append(" ", refs.honor);
  return badge;
}
