/** Télécharge les morceaux et les disques de The Session, et les garde sur l'appareil. */
import { DISCS, replaceRecords } from "../../../shared/database.js";
import { readSetting, writeSetting } from "../../../shared/storage.js";
import { forgetAlbums } from "../discs/albums.js";
import { reorderImportedSets } from "../discs/reorder-sets.js";
import { THE_SESSION, replaceTunes } from "../tunes.js";
import { downloadJson } from "./files.js";
import {
  addAliases,
  addPopularity,
  createDiscRecords,
  createTuneRecords,
  toRows,
} from "./records.js";

const TUNES_KEY = "sessioncat_ts";
const DISCS_KEY = "sessioncat_rec3";
/** Depuis la version 2, chaque fiche a ses autres versions. */
const FORMAT = 2;
const EMPTY = "vide";

/** Dernier téléchargement des morceaux : `{ t: date, n: nombre, v: format }`, ou `null`. */
export const getTunesUpdate = () => readSetting(TUNES_KEY, null);
export const getDiscsDate = () => Number(readSetting(DISCS_KEY, 0));
/** Vrai si la base date d'avant les « autres versions ». */
export function isOldFormat() {
  const update = getTunesUpdate();
  return Boolean(update) && update.v !== FORMAT;
}

/** `say(texte)` raconte l'avancement. Rend le nombre de morceaux. */
export async function updateTunes(say = () => {}) {
  const data = await downloadJson("tunes.json", (size) => say(`Téléchargement… ${size} Mo`));
  say("Traitement…");
  const records = createTuneRecords(toRows(data, "tunes"));
  if (!records.length) throw new Error(EMPTY);
  say("Autres noms et popularité…");
  await addDetails(records);
  await replaceTunes(records, [THE_SESSION]);
  writeSetting(TUNES_KEY, { t: Date.now(), n: records.length, v: FORMAT });
  say("Discographies…");
  try {
    await updateDiscs();
  } catch (error) {
    console.warn("Disques indisponibles", error);
  }
  return records.length;
}

/** Sans ces deux fichiers, la recherche marche quand même. */
async function addDetails(records) {
  try {
    addAliases(records, toRows(await downloadJson("aliases.json"), "aliases"));
  } catch (error) {
    console.warn("Autres noms indisponibles", error);
  }
  try {
    addPopularity(records, toRows(await downloadJson("tune_popularity.json"), "tunes"));
  } catch (error) {
    console.warn("Popularité indisponible", error);
  }
}

export async function updateDiscs() {
  const rows = toRows(await downloadJson("recordings.json"), "recordings");
  const records = createDiscRecords(rows);
  if (!records.length) throw new Error(EMPTY);
  await replaceRecords(DISCS, records, () => true);
  writeSetting(DISCS_KEY, Date.now());
  forgetAlbums();
  await reorderImportedSets();
}
