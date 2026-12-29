/**
 * Réglages propres à un groupe, partagés entre ses membres. Calcul pur, testé.
 *
 * `band.tar` : tarifs au kilomètre `{ id, n: nom, r: centimes du kilomètre }` ; `band.tfr` : types
 * de frais `{ id, n }` ; `band.tan` : thèmes des frais annexes `{ id, n }` ;
 * `band.dev` : devise ; `band.inf` : `{ ml, tel, web, adm: facturation }`.
 * Un groupe qui n'a rien réglé garde les valeurs de départ, qui ne sont pas enregistrées. Un groupe
 * créé depuis la 6.40 n'a pas de tarif : il écrit le sien à son premier trajet, ou dans ses réglages.
 */
export const DEFAULT_CURRENCY = "EUR";
export const CURRENCIES = ["EUR", "GBP", "CHF", "USD", "CAD", "AUD", "DKK", "NOK", "SEK", "PLN"];

/** Identifiants fixes : deux membres qui les changent en même temps ne créent pas de doublon. */
const DEFAULT_RATES = [
  { id: "t1", n: "1 ou 2 personnes", r: 20 },
  { id: "t2", n: "3 et +, sono, camion", r: 25 },
];
const DEFAULT_TYPES = [
  { id: "f1", n: "Péage" },
  { id: "f2", n: "Stationnement" },
  { id: "f3", n: "Repas" },
  { id: "f4", n: "Abonnement" },
];
const DEFAULT_THEMES = [
  { id: "a1", n: "Site internet" },
  { id: "a2", n: "Abonnements" },
  { id: "a3", n: "Matériel" },
  { id: "a4", n: "Communication" },
];
const DEFAULTS = { tar: DEFAULT_RATES, tfr: DEFAULT_TYPES, tan: DEFAULT_THEMES };

export const getCurrency = (band) => band.dev || DEFAULT_CURRENCY;
/** `name` : `tar`, `tfr` ou `tan`. */
export const listChoices = (band, name) => band[name] || DEFAULTS[name];

/** Liste à modifier : les valeurs de départ y sont recopiées la première fois. */
export function editChoices(band, name) {
  if (!band[name]) band[name] = DEFAULTS[name].map((choice) => ({ ...choice }));
  return band[name];
}

/**
 * Tarifs proposés pour un trajet. `usedRate` : celui d'un trajet déjà noté, gardé même s'il a
 * changé depuis dans les réglages. Vide si le groupe n'a encore fixé aucun tarif.
 */
export function listRates(band, usedRate) {
  const rates = listChoices(band, "tar").filter(({ r }) => r > 0);
  if (!usedRate || rates.some(({ r }) => r === usedRate)) return rates;
  return [...rates, { id: "old", n: "Tarif de ce trajet", r: usedRate }];
}

/** Premier tarif du groupe, écrit en notant un trajet. */
export function saveFirstRate(band, rate) {
  const rates = editChoices(band, "tar");
  if (rates.length) rates[0].r = rate;
  else rates.push({ id: "t1", n: "Tarif du groupe", r: rate });
}

const listNames = (band, name) =>
  listChoices(band, name)
    .map(({ n }) => n)
    .filter(Boolean);
export const listTypeNames = (band) => listNames(band, "tfr");
export const listThemeNames = (band) => listNames(band, "tan");

/** Tarif au kilomètre : « 0,529 » → 52,9 centimes ; `null` si ce n'en est pas un. */
export function parseRate(text) {
  const clean = text.replace(/[\s\u00a0\u202f]|\p{Sc}|\/km/gu, "").replace(",", ".");
  const rate = Math.round(Number(clean) * 1000) / 10;
  return rate > 0 && Number.isFinite(rate) ? rate : null;
}

/** Coordonnées écrites en bas des mails du groupe. */
export const listContactLines = ({ inf: details = {} }) =>
  [details.tel, details.ml, details.web].filter(Boolean);
