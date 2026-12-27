/**
 * Lieux et kilomètres par la route, par le service public et gratuit de l'IGN (Géoplateforme).
 * Seuls les noms de lieux tapés y sont envoyés.
 */
const SERVER = "https://data.geopf.fr";
const LONGEST_WAIT_MS = 12000;
const MAX_PLACES = 5;

async function read(path, parameters) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LONGEST_WAIT_MS);
  try {
    const address = `${SERVER}${path}?${new URLSearchParams(parameters)}`;
    const response = await fetch(address, { signal: controller.signal });
    if (!response.ok) throw new Error(`Géoplateforme : ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

/** Lieux `{ n: nom, c: [longitude, latitude] }` : les communes d'abord, puis les adresses. */
export async function searchPlaces(text) {
  const search = { q: text.slice(0, 200), limit: MAX_PLACES };
  const [towns, addresses] = await Promise.all([
    read("/geocodage/search", { ...search, type: "municipality" }),
    read("/geocodage/search", search),
  ]);
  const places = new Map();
  for (const feature of [...(towns.features || []), ...(addresses.features || [])]) {
    const place = toPlace(feature);
    if (!places.has(place.n)) places.set(place.n, place);
  }
  return [...places.values()].slice(0, MAX_PLACES);
}

/** Adresses françaises en clair, la plus proche du texte d'abord. */
export async function searchFrenchAddresses(text) {
  const { features = [] } = await read("/geocodage/search", {
    q: text.slice(0, 200),
    limit: MAX_PLACES,
  });
  return features.map(({ properties }) => properties.label);
}

function toPlace({ properties, geometry }) {
  const { label, type, postcode } = properties;
  const name = type === "municipality" && postcode ? `${label} (${postcode.slice(0, 2)})` : label;
  return { n: name, c: geometry.coordinates };
}

/** Kilomètres d'un aller en voiture, arrondis à l'unité. */
export async function measureRoad(from, to) {
  const route = await read("/navigation/itineraire", {
    resource: "bdtopo-osrm",
    start: from.join(","),
    end: to.join(","),
    profile: "car",
    optimization: "fastest",
    getSteps: "false",
    distanceUnit: "kilometer",
  });
  if (!Number.isFinite(route.distance)) throw new Error("Trajet introuvable");
  return Math.round(route.distance);
}
