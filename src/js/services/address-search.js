/**
 * Salles et adresses, pour proposer un lieu précis : Photon (OpenStreetMap) connaît le nom des lieux
 * dans tous les pays, la Géoplateforme de l'IGN les adresses françaises. Seul le texte tapé est envoyé.
 */
import { searchFrenchAddresses } from "./road-distance.js";

const PHOTON = "https://photon.komoot.io/api/";
const LONGEST_WAIT_MS = 8000;
const LONGEST_TEXT = 200;
const MAX_RESULTS = 5;
/** Arrêts de bus, rues et communes : ce ne sont pas des salles. */
const NOT_VENUES = ["highway", "place", "boundary", "railway", "public_transport", "waterway"];

/** Lieux connus par leur nom : `[{ name, address }]`. */
export async function searchVenues(text) {
  const places = await askPhoton(text);
  const venues = places.filter(({ name, osm_key: kind }) => name && !NOT_VENUES.includes(kind));
  return removeDoubles(venues.map((place) => ({ name: place.name, address: writeAddress(place) })));
}

/** Adresses : `[{ address }]`, françaises d'abord. Un service en panne n'empêche pas l'autre. */
export async function searchAddresses(text) {
  const [french, world] = await Promise.allSettled([searchFrenchAddresses(text), askPhoton(text)]);
  if (french.status === "rejected" && world.status === "rejected") throw french.reason;
  const abroad = (world.value || []).filter(
    ({ countrycode }) => countrycode !== "FR" || !french.value,
  );
  const addresses = [...(french.value || []), ...abroad.map(writeAddress)];
  return removeDoubles(addresses.map((address) => ({ address })));
}

async function askPhoton(text) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LONGEST_WAIT_MS);
  try {
    const query = new URLSearchParams({ q: text.slice(0, LONGEST_TEXT), lang: "fr", limit: "8" });
    const response = await fetch(`${PHOTON}?${query}`, { signal: controller.signal });
    if (!response.ok) throw new Error(`Photon : ${response.status}`);
    const { features = [] } = await response.json();
    return features.map(({ properties }) => properties);
  } finally {
    clearTimeout(timer);
  }
}

/** « 10 Rue Colbert, 56100 Lorient » ; le pays seulement hors de France. */
export function writeAddress(place) {
  const { name, housenumber, street, postcode, city, country, countrycode } = place;
  const isStreet = place.osm_key === "highway";
  const road = [housenumber, street || (isStreet ? name : "")].filter(Boolean).join(" ");
  const town = [postcode, city || (isStreet ? "" : place.county)].filter(Boolean).join(" ");
  const parts = [road, town || (street ? "" : name), countrycode !== "FR" && country];
  return parts.filter(Boolean).join(", ");
}

function removeDoubles(results) {
  const known = new Map();
  for (const result of results) {
    const key = `${result.name || ""}|${result.address}`;
    if (result.address && !known.has(key)) known.set(key, result);
  }
  return [...known.values()].slice(0, MAX_RESULTS);
}
