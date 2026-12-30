/**
 * Mes choix d'affichage du Live, gardés sur cet appareil (`tc_lvsee`) : un téléphone et une
 * tablette n'ont pas la même place. `{ [titre]: { lv, lg, ls, hl, hp }, live: { c, s, hl, hp } }`
 * (my-live.js, my-heads.js). Avant la 6.46, ils suivaient le compte, dans `mySets` : tant que rien
 * n'est changé ici, on part d'eux.
 */
import { getCatalogue } from "./catalogue.js";
import { getMySet } from "./my-sets.js";

const STORAGE_KEY = "tc_lvsee";
const FIELDS = ["lv", "lg", "ls", "hl", "hp"];
/** Le réglage de tous les titres. */
export const ALL_TITLES = "live";
const ALL_FIELDS = [...FIELDS, "c", "s"];

function readAll() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

function writeAll(choices) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(choices));
  } catch (error) {
    console.warn("Stockage plein", error);
  }
}

export const getLiveChoice = (key) => {
  const saved = readAll();
  return (saved ? saved[key] : getMySet(key)) || {};
};

/** Un champ vide est retiré. Enregistré tout de suite. */
export function changeLiveChoice(key, name, value) {
  const saved = readAll() || copyFromAccount();
  const choice = { ...saved[key], [name]: value };
  if (!value) delete choice[name];
  saved[key] = choice;
  if (!Object.keys(choice).length) delete saved[key];
  writeAll(saved);
}

export const listLiveChoiceKeys = () =>
  Object.keys(readAll() || copyFromAccount()).filter((key) => key !== ALL_TITLES);

function copyFromAccount() {
  const copy = {};
  for (const [key, mine] of Object.entries(getCatalogue().mySets || {})) {
    const names = (key === ALL_TITLES ? ALL_FIELDS : FIELDS).filter((name) => mine[name]);
    // « lists » range mes listes à cocher sous le même nom, « ls ».
    if (key === "lists" || !names.length) continue;
    copy[key] = Object.fromEntries(names.map((name) => [name, mine[name]]));
  }
  return copy;
}
