/** Groupes de musiciens : ce qui est enregistré, et ce qui est affiché. */
import { getActiveTab, getCollection, getData, saveData } from "../../shared/legacy.js";
import { readSetting, writeSetting } from "../../shared/storage.js";

const VIEW_KEY = "tc_bdv";

/**
 * Vue en cours, gardée sur l'appareil. Noms courts, partagés avec l'ancien code :
 * `c` position du groupe, `v` écran (a agenda, t tâches, r répertoire, s setlists),
 * `r` partie du répertoire (u sets, m morceaux, c chansons, k en commun), `s` set ouvert,
 * `past` dates passées montrées, `mine` seulement mes tâches,
 * `off` musiciens écartés et `min` nombre voulu dans « En commun », `fs` taille des grilles.
 */
export const view = { c: 0, v: "a", past: 0, mine: 0, ...readSetting(VIEW_KEY, {}) };

export function updateView(changes) {
  Object.assign(view, changes);
  writeSetting(VIEW_KEY, view);
}

/** Listes d'un groupe : dates, tâches, chansons, setlists, morceaux, anciennes suites, sets, sondages. */
const LISTS = ["ev", "todo", "songs", "sl", "rt", "rs", "zs", "polls"];

export const getBands = () => getCollection("bands");
export const isBandTab = () => /^(band|bd[atcrs])$/.test(getActiveTab());

/** Vrai si l'invitation reçue concerne un groupe. */
export function isBandInvitation(invitation) {
  const document = invitation?.shared_docs;
  if (!document) return false;
  return document.kind === "band" || /^👥 Groupe · /.test(document.title || "");
}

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
  bands.push({ band: 1, name, ev: [], todo: [], songs: [], sl: [] });
  updateView({ c: bands.length - 1 });
  saveData();
}

export function deleteBand(band) {
  getData().bands = getBands().filter((other) => other !== band);
  updateView({ c: 0 });
  saveData();
}
