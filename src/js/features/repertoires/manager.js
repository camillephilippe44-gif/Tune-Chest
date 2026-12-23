/** Fenêtre « ⚙ Gérer » : créer, renommer et supprimer des répertoires. */
import { openDialog } from "../../shared/dom.js";
import {
  askText,
  confirmAction,
  getActiveTab,
  getData,
  normalizeTitle,
  saveData,
  notify,
} from "../../shared/legacy.js";
import { renameFilteredContext, showSets } from "../../shared/legacy-sets.js";
import { addRepertoire, isKnownRepertoire, listRepertoires } from "../../shared/repertoires.js";
import { countContent, replaceName } from "./model.js";
import { showRepertoires } from "./screen.js";
import { render } from "./templates.js";

export function openManager() {
  const { refs } = render("manager");
  const close = openDialog(refs.dialog, () => {
    if (getActiveTab() === "rep") showRepertoires();
    else showSets();
  });
  const drawList = () => refs.list.replaceChildren(...listRepertoires().map(createRow));
  const createRow = (name) => {
    const row = render("manager-row").refs;
    const count = countContent(name, getData());
    row.name.textContent = name;
    row.count.textContent = `· ${count.sets} suites, ${count.tunes} morceaux`;
    row.rename.addEventListener("click", async () => {
      if (await rename(name)) drawList();
    });
    row.remove.addEventListener("click", async () => {
      if (await remove(name)) drawList();
    });
    return row.row;
  };

  refs.close.addEventListener("click", close);
  refs.add.addEventListener("click", () => {
    const name = refs.newName.value.trim();
    if (!name) return;
    if (isKnownRepertoire(name)) {
      notify("Ce répertoire existe déjà.");
      return;
    }
    addRepertoire(name);
    refs.newName.value = "";
    drawList();
  });
  drawList();
}

async function rename(name) {
  const newName = ((await askText("Nouveau nom ?", name)) || "").trim();
  if (!newName || newName === name) return false;
  const isTaken = listRepertoires().some(
    (other) => other !== name && normalizeTitle(other) === normalizeTitle(newName),
  );
  if (isTaken) {
    notify("Ce nom existe déjà.");
    return false;
  }
  applyName(name, newName);
  return true;
}

async function remove(name) {
  const isConfirmed = await confirmAction(
    `Supprimer le répertoire « ${name} » ? Les suites et morceaux ne sont pas supprimés,` +
      " ils perdent seulement cette étiquette.",
  );
  if (isConfirmed) applyName(name, "");
  return isConfirmed;
}

function applyName(name, newName) {
  replaceName(getData(), listRepertoires(), name, newName);
  renameFilteredContext(name, newName);
  saveData();
}
