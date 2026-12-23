/** Gabarits de l'administration et de la boîte à retours. */
import { loadTemplates } from "../../shared/dom.js";
import { requestServer } from "../../bridges/common.js";
import admin from "./admin.html";
import dashboard from "./dashboard.html";
import feedback from "./feedback.html";
import { isMissingFromServer } from "./server.js";

export const render = loadTemplates(admin + dashboard + feedback);

export function createMessage(text) {
  const { content, refs } = render("message");
  refs.text.textContent = text;
  return content;
}

/** Ouvre une fenêtre plein écran. Échap la ferme aussi, grâce à son bouton « Fermer ». */
export function openPanel(name) {
  document.querySelector(`.admin-${name}`)?.remove();
  const { refs } = render(name);
  refs.close.addEventListener("click", () => refs.panel.remove());
  document.body.append(refs.panel);
  return refs;
}

/** Lit des données sur le serveur. Sans réponse, explique pourquoi dans `container`, et rend `null`. */
export async function loadInto(container, { path, options, name, retry }) {
  container.replaceChildren(createMessage("Chargement…"));
  try {
    return await requestServer(path, options);
  } catch (error) {
    container.replaceChildren(
      isMissingFromServer(error, name)
        ? createMissingNotice(name, retry)
        : createMessage(`Erreur : ${error.message || ""}`),
    );
    return null;
  }
}

function createMissingNotice(name, retry) {
  const { content, refs } = render("missing");
  refs.name.textContent = name;
  refs.retry.addEventListener("click", retry);
  return content;
}
