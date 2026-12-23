/** Lieu d'un enregistrement, si la personne l'a demandé dans Réglages : adresse courte et ville. */
import { readSettingText, writeSettingText } from "../../../shared/storage.js";
import { NAME_SEPARATOR, splitName } from "../recognition/names.js";
import { saveRecording } from "../storage/recordings.js";

const KEY = "tc_dgeo";
const OPTIONS = { enableHighAccuracy: false, timeout: 20000, maximumAge: 300000 };
const FRENCH_ADDRESSES = "https://api-adresse.data.gouv.fr/reverse/?limit=1";
const WORLD_ADDRESSES =
  "https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&accept-language=fr";
const EXACT_TYPES = ["housenumber", "street"];
const DEFAULT_NAME = /^Enregistrement du [^·—]*$/;
/** Précision d'environ un mètre. */
const DECIMALS = 5;

export const isPlaceEnabled = () => readSettingText(KEY) === "1";
export const enablePlace = (isOn) => writeSettingText(KEY, isOn ? "1" : "0");

/** Cherche la position sans attendre. Rend une fonction qui la donne, ou `null` si elle manque. */
export function locate() {
  let position = null;
  if (isPlaceEnabled()) {
    navigator.geolocation?.getCurrentPosition(
      ({ coords }) => {
        position = { lat: round(coords.latitude), lon: round(coords.longitude) };
      },
      () => {},
      OPTIONS,
    );
  }
  return () => position;
}
const round = (degrees) => Number(degrees.toFixed(DECIMALS));

/** Rend `{ city, where }`, ou `null`. */
export async function findAddress(position) {
  return (await findFrenchAddress(position)) || (await findWorldAddress(position));
}

async function findFrenchAddress({ lat, lon }) {
  const answer = await fetchJson(`${FRENCH_ADDRESSES}&lon=${lon}&lat=${lat}`);
  const place = answer?.features?.[0]?.properties;
  if (!place) return null;
  const street = EXACT_TYPES.includes(place.type) ? place.name : "";
  return { city: place.city || "", where: joinParts([street, place.city], ", ") };
}

async function findWorldAddress({ lat, lon }) {
  const answer = await fetchJson(`${WORLD_ADDRESSES}&lat=${lat}&lon=${lon}`);
  if (!answer) return null;
  const { address = {} } = answer;
  const { city, town, village, municipality, county } = address;
  const cityName = city || town || village || municipality || county || "";
  const road = address.road || address.pedestrian || address.square;
  const street = joinParts([address.house_number, road], " ") || address.amenity;
  return { city: cityName, where: joinParts([street, cityName], ", ") };
}

const joinParts = (parts, separator) => parts.filter(Boolean).join(separator);

async function fetchJson(url) {
  try {
    const response = await fetch(url);
    return response.ok ? await response.json() : null;
  } catch {
    return null; // Hors connexion : l'adresse sera cherchée plus tard.
  }
}

/** Enregistrements dont l'adresse a déjà été cherchée depuis l'ouverture de l'appli. */
const tried = new Set();

/** Complète un enregistrement fait hors connexion. Rend `true` s'il a changé. */
export async function completeMissingAddress(recordings) {
  for (const recording of recordings) {
    if (recording.lat == null || recording.where || tried.has(recording.id)) continue;
    tried.add(recording.id);
    const address = await findAddress(recording);
    if (!address) continue;
    recording.where = address.where;
    if (address.city) recording.name = addCity(recording.name, address.city);
    await saveRecording(recording);
    return true;
  }
  return false;
}

function addCity(name, city) {
  const [base, ...titles] = splitName(name);
  if (!DEFAULT_NAME.test(base)) return name;
  return [`${base} · ${city}`, ...titles].join(NAME_SEPARATOR);
}
