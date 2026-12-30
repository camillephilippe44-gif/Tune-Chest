/** Rubriques des réglages du groupe : une liste, et une page par rubrique dans la même fenêtre. */

const HOME = "home";
const TITLES = {
  home: "Réglages du groupe",
  contact: "Coordonnées du groupe",
  rates: "Tarifs au kilomètre",
  types: "Types de frais",
  themes: "Frais annexes",
};

/** `onHome` : appelée à chaque retour à la liste, pour remettre ses résumés à jour. */
export function mountSettingsPages(refs, onHome) {
  for (const button of refs.home.querySelectorAll("[data-page]")) {
    button.addEventListener("click", () => showPage(button.dataset.page));
  }
  refs.back.addEventListener("click", () => showPage(HOME));
  showPage(HOME);

  function showPage(name) {
    for (const page of Object.keys(TITLES)) refs[page].hidden = page !== name;
    refs.title.textContent = TITLES[name];
    refs.back.hidden = name === HOME;
    refs.home.parentElement.scrollTop = 0;
    if (name === HOME) onHome();
  }
}
