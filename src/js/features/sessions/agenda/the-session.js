/** Sessions du monde entier recensées sur thesession.org. */
import { fetchTheSessionPlaces } from "../../../shared/legacy-sessions.js";

let places = null;

/** Rend `[{ id, name, town, lat, lon }]`, gardé jusqu'à la fermeture de l'appli. */
export async function loadTheSessionPlaces() {
  if (!places) places = readPlaces(await fetchTheSessionPlaces());
  return places;
}

/** Le fichier a changé de forme plusieurs fois : on accepte toutes celles qu'on a vues. */
export function readPlaces(file) {
  const rows = Array.isArray(file) ? file : file.sessions || file.features || [];
  return rows.map(readPlace).filter(({ lat, lon }) => {
    const isKnown = Number.isFinite(lat) && Number.isFinite(lon);
    return isKnown && (lat !== 0 || lon !== 0);
  });
}

function readPlace(row) {
  const place = row.properties || row;
  const venue = place.venue && typeof place.venue === "object" ? place.venue : {};
  const [geoLon, geoLat] = row.geometry?.coordinates || [];
  const town = [place.town, place.city, place.town?.name, venue.town].find(
    (name) => typeof name === "string" && name,
  );
  const lat = place.latitude ?? place.lat ?? venue.latitude ?? venue.lat ?? geoLat;
  const lon = place.longitude ?? place.lon ?? place.lng ?? venue.longitude ?? venue.lon ?? geoLon;
  const venueName = typeof place.venue === "string" ? place.venue : venue.name;
  return {
    id: place.id ?? place.session_id,
    name: String(place.name || venueName || "Session"),
    town: town || "",
    lat: Number(lat ?? NaN),
    lon: Number(lon ?? NaN),
  };
}
