/** Carte « 📤 Exporter » de l'écran Sauvegarde. */
import { getSets, notify } from "../../bridges/common.js";
import { saveTextFile } from "../../shared/save-file.js";
import { getCategory, getCategoryLabel } from "./category.js";
import { buildExport } from "./export.js";
import { createMessage, render } from "./templates.js";

const PREVIEW_LENGTH = 20000;
const choices = { scope: "all", format: "json", selectedIndexes: [], correctsKeys: false };

export function drawExportCard() {
  const container = document.getElementById("excard");
  if (!container) return;
  const { content, refs } = render("export");
  const { text, tuneCount, setCount } = buildExport(choices);
  const size = Math.max(1, Math.round(text.length / 1024));
  refs.summary.textContent = `${tuneCount} morceaux · ${setCount} suites · ${size} Ko`;
  refs.text.value = text.slice(0, PREVIEW_LENGTH);
  bindChoices(refs);
  refs.copy.addEventListener("click", () => copyExport(refs.text));
  refs.save.addEventListener("click", saveExport);
  container.replaceChildren(content);
}

function bindChoices({ scope, format, sets, keysRow, correctsKeys }) {
  const change = (changes) => {
    Object.assign(choices, changes);
    drawExportCard();
  };
  scope.value = choices.scope;
  scope.addEventListener("change", () => change({ scope: scope.value }));
  format.value = choices.format;
  format.addEventListener("change", () => change({ format: format.value }));
  if (choices.format === "abc") {
    correctsKeys.checked = choices.correctsKeys;
    correctsKeys.addEventListener("change", () => change({ correctsKeys: correctsKeys.checked }));
  } else {
    keysRow.remove();
  }
  if (choices.scope === "some") sets.replaceWith(...listSetChoices(change));
  else sets.remove();
}

function listSetChoices(change) {
  if (!getSets().length) return [createMessage("Aucune suite enregistrée.")];
  return getSets().map((set, index) => {
    const { row, check, name, category } = render("export-set").refs;
    const others = choices.selectedIndexes.filter((selected) => selected !== index);
    check.checked = choices.selectedIndexes.includes(index);
    check.addEventListener("change", () =>
      change({ selectedIndexes: check.checked ? [...others, index] : others }),
    );
    name.textContent = set.name;
    category.textContent = getCategoryLabel(getCategory(set));
    return row;
  });
}

async function copyExport(preview) {
  const { text } = buildExport(choices);
  if (!text) {
    notify("Rien à exporter.");
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    notify("Copié.");
  } catch {
    preview.select();
    notify("Sélectionné : copie-le à la main.");
  }
}

async function saveExport() {
  const { scope, format } = choices;
  const { text } = buildExport(choices);
  if (!text) {
    notify(scope === "some" ? "Choisis au moins une suite." : "Rien à exporter.");
    return;
  }
  const content = scope === "all" ? "catalogue" : "suites";
  const extension = format === "json" ? "json" : "txt";
  const isSaved = await saveTextFile(`tune-chest-${content}.${extension}`, text);
  notify(isSaved ? "Fichier prêt." : "Enregistrement impossible : copie le texte.");
}
