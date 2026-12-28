/**
 * Fichier d'un groupe : `{ app, v, me: nom sous lequel je suis noté, band }`. Il crée un groupe,
 * ou complète les comptes et le répertoire d'un groupe existant ; il ne remplace rien.
 * Calcul pur, testé par tests/unit/band-accounts.test.mjs.
 */
import { addRepertoire, readRepertoire } from "./repertoire-file.js";

const FORMAT = "tune-chest-band";
/** Comptes et musiciens ; le répertoire est lu à part, les dates ne viennent pas d'un fichier. */
const LISTS = ["fr", "frd", "mus", "prd", "stk", "vnt", "cpt", "res"];

export const isBandFile = (file) =>
  file?.app === FORMAT && typeof file.band?.name === "string" && Boolean(file.band.name.trim());

/** `pseudo` : le mien dans l'appli, qui remplace le nom écrit dans le fichier. */
export function readBandFile({ me, band: received }, pseudo) {
  const band = { band: 1, name: received.name.trim(), ...readRepertoire(received, pseudo) };
  for (const name of LISTS) {
    const records = Array.isArray(received[name]) ? received[name] : [];
    band[name] = records.map((record) => ({ ...record }));
  }
  if (!me || !pseudo) return band;
  const rename = (records, field) => {
    for (const record of records) if (record[field] === me) record[field] = pseudo;
  };
  rename(band.fr, "w");
  rename(band.cpt, "w");
  rename(band.res, "w");
  rename(band.mus, "id");
  for (const { t: shares = [] } of band.frd) rename(shares, "n");
  return band;
}

/** Ajoute les lignes du fichier que le groupe n'a pas déjà. Rend leur nombre. */
export function completeBand(band, received) {
  let count = addRepertoire(band, received);
  for (const name of LISTS) {
    band[name] ??= [];
    const known = new Set(band[name].map(({ id }) => id));
    const added = received[name].filter(({ id }) => !known.has(id));
    band[name].push(...added);
    count += added.length;
  }
  return count;
}
