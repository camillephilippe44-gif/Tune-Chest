/** Liste des musiciens en ligne, tenue à jour d'après les messages du serveur. */

let online = new Set();

export const isOnline = (userId) => online.has(userId);

/** `state` : tout le monde, `{ id: { metas: […] } }`. */
export function replaceOnline(state) {
  online = new Set(Object.keys(state).filter((id) => state[id]?.metas?.length));
}

/** Arrivées et départs. Un appareil peut partir pendant qu'un autre, de la même personne, arrive. */
export function updateOnline({ joins = {}, leaves = {} }) {
  for (const id of Object.keys(joins)) online.add(id);
  for (const id of Object.keys(leaves)) {
    if (!joins[id]) online.delete(id);
  }
}

/** Met à jour « ● en ligne » partout où un pseudo est affiché (`data-onl="identifiant"`). */
export function showOnline() {
  for (const element of document.querySelectorAll("[data-onl]")) {
    const isShown = isOnline(element.dataset.onl);
    element.classList.toggle("on", isShown);
    element.textContent = isShown ? "● en ligne" : "";
  }
}
