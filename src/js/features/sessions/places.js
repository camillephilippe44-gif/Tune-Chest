/** Pays et régions des sessions. La région est écrite « 56 », « IE-Clare », « GB-SCT » ou « BE ». */
import { DEPARTMENTS } from "./departments.js";

export const FRANCE = "FR";
export const ELSEWHERE = "XX";
/** Ancienne façon d'écrire « hors de France ». */
const OLD_ELSEWHERE = "HF";

export const COUNTRIES = [
  [FRANCE, "🇫🇷 France"],
  ["IE", "🇮🇪 Irlande"],
  ["GB", "🇬🇧 Royaume-Uni"],
  ["BE", "🇧🇪 Belgique"],
  ["CH", "🇨🇭 Suisse"],
  ["ES", "🇪🇸 Espagne"],
  ["DE", "🇩🇪 Allemagne"],
  ["NL", "🇳🇱 Pays-Bas"],
  ["IT", "🇮🇹 Italie"],
  ["US", "🇺🇸 États-Unis"],
  ["CA", "🇨🇦 Canada"],
  [ELSEWHERE, "🌍 Autre pays"],
].map(([value, label]) => ({ value, label }));

export const IRISH_COUNTIES = (
  "Antrim Armagh Carlow Cavan Clare Cork Derry Donegal Down Dublin Fermanagh Galway Kerry " +
  "Kildare Kilkenny Laois Leitrim Limerick Longford Louth Mayo Meath Monaghan Offaly Roscommon " +
  "Sligo Tipperary Tyrone Waterford Westmeath Wexford Wicklow"
).split(" ");
const NORTHERN_COUNTIES = ["Antrim", "Armagh", "Derry", "Down", "Fermanagh", "Tyrone"];

const nameCounty = (county) =>
  `Co. ${county}${NORTHERN_COUNTIES.includes(county) ? " (Irlande du Nord)" : ""}`;

/** Découpage de chaque pays qui en a un, avec les mots qui vont avec. */
const DIVISIONS = {
  FR: {
    regions: DEPARTMENTS.map(([code, name]) => ({ value: code, label: `${code} · ${name}` })),
    all: "Tous les départements",
    choose: "Département…",
    missing: "Choisis le département.",
  },
  IE: {
    regions: IRISH_COUNTIES.map((county) => ({
      value: `IE-${county}`,
      label: nameCounty(county),
    })),
    all: "Tous les comtés",
    choose: "Comté…",
    missing: "Choisis le comté.",
  },
  GB: {
    regions: [
      { value: "GB-ENG", label: "Angleterre" },
      { value: "GB-SCT", label: "Écosse" },
      { value: "GB-WLS", label: "Pays de Galles" },
    ],
    all: "Toutes les nations",
    choose: "Nation…",
    missing: "Choisis la nation.",
  },
};
export const getDivision = (country) => DIVISIONS[country];

export function getCountry(region) {
  if (!region) return "";
  if (region === OLD_ELSEWHERE) return ELSEWHERE;
  if (/^\d|^2[AB]$/.test(region)) return FRANCE;
  return region.split("-")[0];
}
const getCountryLabel = (country) =>
  COUNTRIES.find(({ value }) => value === country)?.label || country;
const findRegionLabel = (region) =>
  getDivision(getCountry(region))?.regions.find(({ value }) => value === region)?.label;

/** « 56 · Morbihan », « Co. Clare, Irlande », « Belgique » */
export function describeRegion(region) {
  if (!region) return "";
  const country = getCountry(region);
  const label = findRegionLabel(region);
  if (country === FRANCE) return label || region;
  const countryName = getCountryLabel(country).replace(/^\S+ /, "");
  return label ? `${label}, ${countryName}` : countryName;
}

/** « 56 », « Co. Clare 🇮🇪 », « 🇧🇪 » */
export function abbreviateRegion(region) {
  if (!region) return "";
  const country = getCountry(region);
  if (country === FRANCE) return region;
  const [flag] = getCountryLabel(country).split(" ");
  const name = findRegionLabel(region)?.replace(/ \(.*\)$/, "");
  return name ? `${name} ${flag}` : flag;
}

/** « La Peau de l'Ours, Port-Louis » */
export const describePlace = ({ lieu: venue, ville: town }) =>
  [venue, town].filter(Boolean).join(", ");
