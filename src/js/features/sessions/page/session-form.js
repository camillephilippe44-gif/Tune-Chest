/** Ce que la fiche « Nouvelle session » enregistre, et ce qui manque pour l'enregistrer. Logique pure. */
import { getDivision } from "../places.js";

const MIN_NAME_LENGTH = 2;
const isRegular = (frequency) => frequency === "weekly" || frequency === "monthly";

/**
 * `values` : textes du formulaire. `position` : `{ lat, lon }` ou `null`.
 * Rend la session, avec les noms de colonnes du serveur.
 */
export function buildSession(values, position, isConcert) {
  const { name, venue, address, town, country, region, frequency, time, info } = values;
  const session = {
    name,
    lieu: venue || null,
    adresse: address || null,
    ville: town || null,
    departement: getDivision(country) ? region || null : country,
    lat: position?.lat ?? null,
    lon: position?.lon ?? null,
    freq: frequency,
    weekday: isRegular(frequency) ? Number(values.weekday) : null,
    nth: frequency === "monthly" ? Number(values.rank) : null,
    date: (frequency === "once" && values.date) || null,
    heure: time || null,
    info: info || null,
  };
  return isConcert ? { ...session, kind: "concert", link: values.link || null } : session;
}

/** Phrase à montrer, ou rien si la fiche est complète. */
export function findProblem(session, country) {
  if (session.kind === "concert" && !session.date) return "Choisis la date du concert.";
  if (session.name.length < MIN_NAME_LENGTH) return "Donne un nom à la session.";
  if (!session.departement) return getDivision(country).missing;
  return "";
}
