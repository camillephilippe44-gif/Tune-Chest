/** Groupes de musiciens : ce qui est enregistré, et ce qui est affiché. */
import { getActiveTab, getCollection, getData, saveData } from "../../bridges/common.js";
import { readSetting, writeSetting } from "../../shared/storage.js";

const VIEW_KEY = "tc_bdv";

/**
 * Vue en cours, gardée sur l'appareil. Noms courts, déjà enregistrés sur les appareils :
 * `c` position du groupe, `v` écran (a agenda, t tâches, r répertoire, s setlists, m comptes),
 * ou p, « Réviser » ;
 * `r` partie du répertoire (u sets, m morceaux, c chansons, k en commun), `s` set ouvert,
 * `past` dates passées montrées, `mine` seulement mes tâches,
 * `off` musiciens écartés et `min` nombre voulu dans « En commun », `fs` taille des grilles.
 * `m` partie des comptes (f frais, v ventes, c compta, r réserves).
 * Frais : eg (regroupement, accounts/expense-groups.js), et (l liste, t tableau), er (lignes du
 * tableau : e dates, m mois).
 * fo : parties ouvertes des pages de suite et de chanson (folds/) ; rd : cartes du répertoire dépliées.
 * Setlists : l (celle qui est ouverte), lp (la proposition ouverte), pl (les passées montrées),
 * pk (natures montrées dans « Répertoire ») et po (leur tri : n nom, r rythme, t type).
 * Le répertoire garde plusieurs parties dans r (uc : sets et chansons), et son tri dans ro.
 */
export const view = { c: 0, v: "a", past: 0, mine: 0, ...readSetting(VIEW_KEY, {}) };

export function updateView(changes) {
  Object.assign(view, changes);
  writeSetting(VIEW_KEY, view);
}

/**
 * Listes d'un groupe : dates, tâches, chansons, setlists, morceaux, anciennes suites, sets, sondages,
 * comptes (voir accounts/expenses.js et accounts/treasury.js),
 * setlists (`sl` : anciennes setlists partagées à part, avec leurs propres invitations).
 */
const LISTS = ["ev", "todo", "songs", "sl", "rt", "rs", "zs", "polls", "sls"].concat(
  ["fr", "frd", "mus", "prd", "stk", "vnt", "cpt", "res"], // Comptes
  ["ctc", "fic", "chk", "nts"], // Contacts, fiches techniques, listes à cocher, bloc-notes
);

export const getBands = () => getCollection("bands");
export const isBandTab = () => /^(band|bd[atcrsmp])$/.test(getActiveTab());

/** Morceau ou chanson de l'un des groupes. */
export function findBandItem(id) {
  const hasId = (item) => item.id === String(id);
  for (const band of getBands()) {
    const item = band.songs?.find(hasId) || band.rt?.find(hasId);
    if (item) return item;
  }
  return undefined;
}

/** Complète un groupe ancien ou reçu : chaque liste existe. */
export function normalizeBand(band) {
  for (const name of LISTS) {
    if (!Array.isArray(band[name])) band[name] = [];
  }
  for (const set of band.zs) {
    if (!Array.isArray(set.it)) set.it = [];
  }
}

export function createBand(name) {
  const bands = getBands();
  // gd : guide des premiers pas ; tar : un tarif au kilomètre que le groupe fixera lui-même.
  const tar = [{ id: "t1", n: "Tarif du groupe" }];
  bands.push({ band: 1, name, ev: [], todo: [], songs: [], sl: [], gd: 1, tar });
  updateView({ c: bands.length - 1 });
  saveData();
}

/** Ajoute un groupe lu dans un fichier, et l'affiche. */
export function addBand(band) {
  const bands = getBands();
  normalizeBand(band);
  bands.push(band);
  updateView({ c: bands.length - 1, v: "m" });
  saveData();
}

export function deleteBand(band) {
  getData().bands = getBands().filter((other) => other !== band);
  updateView({ c: 0 });
  saveData();
}
