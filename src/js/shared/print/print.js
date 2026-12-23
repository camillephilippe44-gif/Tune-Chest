/** Impression d'une page A4, et boutons de réglage des fenêtres « 🖨 Imprimer ». */
import { setCssVariables } from "../dom.js";
import { notify } from "../../bridges/common.js";

const PRINT_DELAY_MS = 80;
const PRINTING = "is-printing";

/** Un choix écrit sur un bouton : un nombre, ou un nom. */
const readChoice = (text) => (Number.isNaN(Number(text)) ? text : Number(text));

/**
 * Relie les réglages aux boutons `data-option` et `data-value`, et aux cases `data-check`.
 * `onChange(name)` est appelée après chaque changement.
 */
export function bindPrintOptions(dialog, options, onChange) {
  const buttons = [...dialog.querySelectorAll("[data-option]")];
  const markChosen = () => {
    for (const { classList, dataset } of buttons) {
      classList.toggle("on", String(options[dataset.option]) === dataset.value);
    }
  };
  markChosen();
  for (const button of buttons) {
    button.addEventListener("click", () => {
      const { option, value } = button.dataset;
      options[option] = readChoice(value);
      markChosen();
      onChange(option);
    });
  }
  for (const input of dialog.querySelectorAll("[data-check]")) {
    const name = input.dataset.check;
    input.checked = Boolean(options[name]);
    input.addEventListener("change", () => {
      options[name] = input.checked;
      onChange(name);
    });
  }
}

/** Imprime `nodes`. `width` : largeur de la page, en pixels, le temps de la préparer. */
export function printPage(nodes, { isLandscape, width }) {
  document.querySelector(".print-output")?.remove();
  const output = document.createElement("div");
  output.className = "print-output";
  setCssVariables(output, { "--paper-width": `${width}px` });
  output.append(createPageRule(isLandscape), ...nodes);
  document.body.append(output);
  document.body.classList.add(PRINTING);
  const finish = () => document.body.classList.remove(PRINTING);
  window.addEventListener("afterprint", finish, { once: true });
  setTimeout(() => {
    try {
      window.print();
    } catch {
      notify("Impression impossible sur cet appareil.");
    }
  }, PRINT_DELAY_MS);
}

/** Orientation de la feuille : une règle « @page » ne peut pas dépendre d'une classe. */
function createPageRule(isLandscape) {
  const rule = document.createElement("style");
  rule.textContent = `@page { size: A4 ${isLandscape ? "landscape" : "portrait"}; margin: 12mm; }`;
  return rule;
}
