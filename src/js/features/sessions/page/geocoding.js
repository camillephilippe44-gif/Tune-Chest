/** Recherche d'une adresse : en France par la Base Adresse Nationale, ailleurs par OpenStreetMap. */
import { COUNTRIES, ELSEWHERE, FRANCE, IRISH_COUNTIES } from "../places.js";

const FRENCH_SERVICE = "https://api-adresse.data.gouv.fr/search/";
const WORLD_SERVICE = "https://nominatim.openstreetmap.org/search";
const MAX_RESULTS = "5";
/** Code postal à partir duquel la Corse est la Haute-Corse. */
const NORTH_CORSICA = 20200;

/** Rend `[{ label, town, country, region, lat, lon }]` ; `region` : voir places.js. */
export async function findAddresses(query, country) {
  if (country === FRANCE) return readFrenchAddresses(await fetchFrench(query));
  return readWorldAddresses(await fetchWorld(query, country));
}

async function fetchFrench(query) {
  const parameters = new URLSearchParams({ limit: MAX_RESULTS, q: query });
  const response = await fetch(`${FRENCH_SERVICE}?${parameters}`);
  return response.json();
}

async function fetchWorld(query, country) {
  const parameters = new URLSearchParams({
    format: "jsonv2",
    addressdetails: "1",
    limit: MAX_RESULTS,
    "accept-language": "fr",
    q: query,
  });
  if (country !== ELSEWHERE) parameters.set("countrycodes", country.toLowerCase());
  const response = await fetch(`${WORLD_SERVICE}?${parameters}`);
  return response.json();
}

export function readFrenchAddresses({ features = [] }) {
  return features.map(({ properties, geometry }) => {
    const [lon, lat] = geometry.coordinates;
    const [department] = String(properties.context || "").split(",");
    const { label, city: town } = properties;
    return { label, town, country: FRANCE, region: department.trim(), lat, lon };
  });
}

export function readWorldAddresses(places) {
  return (places || []).map(({ display_name: label, address = {}, lat, lon }) => {
    const { city, town, village, hamlet, municipality } = address;
    const country = readCountry(address);
    return {
      label,
      town: city || town || village || hamlet || municipality || "",
      country,
      region: readRegion(address, country),
      lat: Number(lat),
      lon: Number(lon),
    };
  });
}

/** L'Irlande du Nord est rangée avec les comtés d'Irlande. */
function readCountry({ country_code: code = "", state = "" }) {
  const country = code.toUpperCase();
  if (country === "GB" && /Ireland|Irlande/.test(state)) return "IE";
  return COUNTRIES.some(({ value }) => value === country) ? country : ELSEWHERE;
}

function readRegion(address, country) {
  const readers = { IE: readCounty, GB: readNation, FR: readDepartment };
  return readers[country] ? readers[country](address) : country;
}

const simplify = (text) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

function readCounty({ county, state_district: district }) {
  const name = String(county || district || "")
    .replace(/^(County|Co\.?|Comté( de)?)\s+/i, "")
    .replace("Londonderry", "Derry")
    .trim();
  const known = IRISH_COUNTIES.find((candidate) => simplify(candidate) === simplify(name));
  return known ? `IE-${known}` : "IE";
}

function readNation({ state = "" }) {
  const name = simplify(state);
  if (/scot|ecos/.test(name)) return "GB-SCT";
  if (/wales|galles/.test(name)) return "GB-WLS";
  if (/engl|angl/.test(name)) return "GB-ENG";
  return "GB";
}

function readDepartment({ postcode = "" }) {
  if (postcode.startsWith("97")) return postcode.slice(0, 3);
  if (postcode.startsWith("20")) return Number(postcode) < NORTH_CORSICA ? "2A" : "2B";
  return postcode.slice(0, 2);
}
