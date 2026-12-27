/**
 * Fichier d'un groupe : `{ app, v, me: nom sous lequel je suis noté, band }`. Il crée toujours un
 * nouveau groupe, gardé sur l'appareil tant qu'on n'y invite personne ; il ne remplace rien.
 * Calcul pur, testé par tests/unit/band-accounts.test.mjs.
 */
const FORMAT = "tune-chest-band";
/** Comptes et musiciens : le reste d'un groupe ne vient pas d'un fichier. */
const LISTS = ["fr", "frd", "mus", "prd", "stk", "vnt", "cpt", "res"];

export const isBandFile = (file) =>
  file?.app === FORMAT && typeof file.band?.name === "string" && Boolean(file.band.name.trim());

/** `pseudo` : le mien dans l'appli, qui remplace le nom écrit dans le fichier. */
export function readBandFile({ me, band: received }, pseudo) {
  const band = { band: 1, name: received.name.trim() };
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
