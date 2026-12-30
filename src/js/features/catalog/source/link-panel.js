/** Choix d'une vidéo ou d'un lien : ceux de « En ligne », ou un nouveau. */
import { displayTitle, notify } from "../../../bridges/common.js";
import { createLinkLabel } from "../link-label.js";
import { openLink } from "../open-link.js";
import { getPreferredPlatform } from "../platforms.js";
import { render } from "../templates.js";
import { bindField, fillFields } from "./fields.js";

export function createLinkPanel(tune, draft) {
  const { content, refs } = render("source-link");
  const { list, link, who, paste, search } = refs;
  bindField(link, draft, "u");
  bindField(who, draft, "w");
  list.append(...(tune.links || []).map(createChoice));

  const platform = getPreferredPlatform();
  search.textContent = `Chercher sur ${platform.name}`;
  search.addEventListener("click", () => {
    const title = displayTitle(tune.title);
    openLink(platform.getSearchUrl(title, title));
  });
  if (!navigator.clipboard?.readText) paste.remove();
  paste.addEventListener("click", async () => {
    try {
      const text = await navigator.clipboard.readText();
      fillFields(draft, { u: [link, findUrl(text)] });
    } catch {
      notify("Impossible de lire le presse-papiers : colle le lien dans le champ.");
    }
  });
  // Le texte partagé par une appli contient parfois une phrase autour du lien.
  link.addEventListener("change", () => fillFields(draft, { u: [link, findUrl(link.value)] }));
  return content;

  function createChoice(saved) {
    const button = document.createElement("button");
    button.append(...createLinkLabel(saved), saved.n ? ` · ${saved.n}` : "");
    button.classList.toggle("p", saved.u === draft.u);
    button.addEventListener("click", () => {
      for (const other of list.children) other.classList.toggle("p", other === button);
      fillFields(draft, { u: [link, saved.u], w: [who, saved.n || saved.c] });
    });
    return button;
  }
}

const findUrl = (text) => /https?:\/\/\S+/.exec(text)?.[0] ?? text.trim();
