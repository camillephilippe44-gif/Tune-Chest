/**
 * Essai d'un recueil libre : cent reels d'O'Neill (1903), transcrits par Trish O'Neil. Le fichier est
 * dans src/recueils/, avec sa licence ; il n'est téléchargé que si on le demande. Proposé seulement
 * dans la version de test.
 */
import { notify, toast } from "../../../bridges/common.js";
import { readAppPath } from "../../../shared/apps.js";
import { loadTemplates } from "../../../shared/dom.js";
import { VERSION_LABEL } from "../../../version.js";
import { importAbcText } from "../import/abc-files.js";
import { loadTunes, replaceTunes } from "../tunes.js";
import template from "./oneill.html";

export const ONEILL = "O’Neill 1903";
const FILE = "recueils/oneill-1176-1275.abc";
const ADD = "＋ O’Neill 1903 (essai : 100 reels)";
const REMOVE = "Retirer O’Neill 1903";
const render = loadTemplates(template);

const isTestVersion = () =>
  VERSION_LABEL.includes("β") || readAppPath(globalThis.location.pathname).isTest;

/** Leur licence demande de nommer les transcripteurs. */
export const createOneillCredit = () => render("oneill-credit").refs.credit;

/** Bouton pour ajouter ou retirer le recueil, et sa mention ; vide hors de la version de test. */
export function createOneillRow(onChange) {
  if (!isTestVersion()) return [];
  const { row, toggle } = render("oneill-row").refs;
  let isAdded = false;
  const show = async () => {
    isAdded = (await loadTunes()).some(({ src }) => src === ONEILL);
    toggle.textContent = isAdded ? REMOVE : ADD;
  };
  toggle.addEventListener("click", async () => {
    toggle.disabled = true;
    try {
      if (isAdded) await replaceTunes([], [ONEILL]);
      else await add();
      onChange();
    } catch (error) {
      console.warn("Recueil non chargé", error);
      notify("Recueil non chargé : vérifie la connexion, puis réessaie.");
    }
    await show();
    toggle.disabled = false;
  });
  show();
  return [row, createOneillCredit()];
}

async function add() {
  const response = await fetch(FILE);
  if (!response.ok) throw new Error(`Erreur ${response.status}`);
  const count = await importAbcText(await response.text(), ONEILL);
  toast(`${count} morceaux importés`, ONEILL);
}
