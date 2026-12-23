/** Listes déroulantes du menu ⚙ (src/index.html) : la valeur en place, et ce qui change ensuite. */

const choices = [];

/** `read()` rend la valeur en place ; `write(valeur, libellé)` enregistre celle qu'on choisit. */
export function mountChoice(id, { read, write }) {
  const select = document.getElementById(id);
  select.addEventListener("change", () => write(select.value, select.selectedOptions[0].text));
  choices.push({ select, read });
}

/** À chaque ouverture du menu : un réglage peut avoir changé ailleurs dans l'appli. */
export function showChoices() {
  for (const { select, read } of choices) select.value = read();
}
