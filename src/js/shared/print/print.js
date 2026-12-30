/** Impression d'une page A4, et boutons de réglage des fenêtres « 🖨 Imprimer ». */
import { setCssVariables } from "../dom.js";
import { notify } from "../../bridges/common.js";

const PRINT_DELAY_MS = 80;
const PRINTING = "is-printing";
/** Blanc ajouté de chaque côté sur iPhone, en pixels (mesuré sur iOS 27 : voir print.css). */
const IPHONE_MARGINS = { landscape: 75, portrait: 32 };

/** Un choix écrit sur un bouton : un nombre, ou un nom. */
const readChoice = (text) => (Number.isNaN(Number(text)) ? text : Number(text));

/**
 * Relie les réglages aux boutons `data-option` et `data-value`, et aux cases `data-check`.
 * `onChange(name)` est appelée après chaque changement. Rend la fonction qui montre les choix.
 */
export function bindPrintOptions(dialog, options, onChange) {
  const buttons = [...dialog.querySelectorAll("[data-option]")];
  const inputs = [...dialog.querySelectorAll("[data-check]")];
  const markChosen = () => {
    for (const input of inputs) input.checked = Boolean(options[input.dataset.check]);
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
  for (const input of inputs) {
    const name = input.dataset.check;
    input.addEventListener("change", () => {
      options[name] = input.checked;
      onChange(name);
    });
  }
  return markChosen;
}

/** Imprime `nodes`. `width` : largeur de la page, en pixels, le temps de la préparer. */
export function printPage(nodes, { isLandscape, width }) {
  document.querySelectorAll(".print-output, .print-frame").forEach((old) => old.remove());
  const output = document.createElement("div");
  output.className = "print-output";
  const iphoneMargin = isLandscape ? IPHONE_MARGINS.landscape : IPHONE_MARGINS.portrait;
  setCssVariables(output, {
    "--paper-width": `${width}px`,
    "--iphone-margin": `${iphoneMargin}px`,
  });
  output.append(createPageRule(isLandscape), ...nodes);
  document.body.append(output);
  setTimeout(() => {
    try {
      printAlone(output);
    } catch (error) {
      console.warn(error);
      notify("Impression impossible sur cet appareil.");
    }
  }, PRINT_DELAY_MS);
}

/**
 * Imprime depuis une page à part. L'iPhone fait attendre l'impression, sans rien afficher, tant que
 * la page qui la demande a un échange en cours avec le serveur : l'appli en a souvent.
 */
function printAlone(output) {
  const frame = document.createElement("iframe");
  frame.className = "print-frame";
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  document.body.append(frame);
  const page = frame.contentDocument;
  const style = page.createElement("style");
  style.textContent = readAppStyle();
  page.documentElement.lang = document.documentElement.lang;
  page.documentElement.className = PRINTING;
  page.title = document.title;
  page.head.append(style);
  page.body.className = PRINTING;
  page.body.append(output);
  frame.contentWindow.focus();
  frame.contentWindow.print();
}

/** Style de l'appli, recopié pour ne rien avoir à charger. */
function readAppStyle() {
  const sheets = [...document.styleSheets].filter(({ href }) => isOwnAddress(href));
  return sheets.flatMap(({ cssRules }) => [...cssRules].map((rule) => rule.cssText)).join("\n");
}

/** Le navigateur interdit de lire le style venu d'un autre site. */
const isOwnAddress = (href) => !href || new URL(href).origin === location.origin;

/** Orientation de la feuille : une règle « @page » ne peut pas dépendre d'une classe. */
function createPageRule(isLandscape) {
  const rule = document.createElement("style");
  rule.textContent = `@page { size: A4 ${isLandscape ? "landscape" : "portrait"}; margin: 12mm; }`;
  return rule;
}
