/** Petits changements de la feuille à l'écran, sans la redessiner : le curseur reste en place. */
const LABELS = ".free-handle b, .free-offset b";

/** Remplace les repères d'un élément par ceux de `updated`, le même élément redessiné. */
export function replaceLabels(item, updated) {
  const shown = item.querySelectorAll(LABELS);
  const labels = updated.querySelectorAll(LABELS);
  if (shown.length !== labels.length) {
    item.querySelector(".free-handle").replaceChildren(...labels);
    return;
  }
  labels.forEach((label, index) => shown[index].replaceWith(label));
}

/** Ferme le panneau et enlève les marques du choix. */
export function hideSelection(root) {
  root.querySelector(".tool-panel")?.remove();
  for (const element of root.querySelectorAll(".is-selected, .on")) {
    element.classList.remove("is-selected", "on");
  }
  for (const mark of root.querySelectorAll(".chosen-place")) mark.remove();
}
