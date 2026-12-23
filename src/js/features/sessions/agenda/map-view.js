/** Carte de l'agenda : sessions ReelMate, concerts, sessions recensées sur The Session. */
import { getLanguage } from "../../../bridges/common.js";
import { describePlace, FRANCE } from "../places.js";
import { describeSchedule, findNextDate } from "../schedule.js";
import { agenda } from "../state.js";
import { fetchSessions } from "../store.js";
import { render } from "../templates.js";
import { isConcert } from "./agenda-items.js";
import { getSessionSymbol } from "./list.js";
import { mountMiniMap } from "./mini-map.js";
import { loadTheSessionPlaces } from "./the-session.js";

/** Centre et zoom de départ : latitude, longitude, zoom. */
const STARTS = {
  FR: [46.6, 2.5, 5],
  IE: [53.4, -8, 6],
  GB: [54, -2.5, 5],
  BE: [50.6, 4.6, 7],
  CH: [46.8, 8.2, 7],
  DE: [51, 10, 5],
  ES: [40, -3.7, 5],
  IT: [42.5, 12.5, 5],
  US: [39, -97, 4],
  CA: [50, -90, 3],
};

export async function showMap(container, openSession) {
  const { content, refs } = render("map-view");
  container.replaceChildren(content);
  for (const layer of Object.keys(agenda.layers)) {
    refs[layer].checked = agenda.layers[layer];
    refs[layer].addEventListener("change", () => {
      agenda.layers[layer] = refs[layer].checked;
      showMap(container, openSession);
    });
  }
  const points = [...(await listOwnPoints()), ...(await listTheSessionPoints(refs.status))];
  if (!refs.map.isConnected) return;
  const [lat, lon, zoom] = STARTS[agenda.country] || STARTS[FRANCE];
  mountMiniMap(refs.map, points, {
    start: { lat, lon, zoom },
    createPopup: ({ session, place }) =>
      session ? createSessionPopup(session, openSession) : createPlacePopup(place),
  });
}

async function listOwnPoints() {
  try {
    agenda.sessions ??= await fetchSessions();
  } catch (error) {
    console.warn("Sessions non chargées", error);
    return [];
  }
  const { reelmate, concerts } = agenda.layers;
  return agenda.sessions
    .filter(({ lat, lon }) => lat != null && lon != null)
    .filter((session) => (isConcert(session) ? concerts && findNextDate(session) : reelmate))
    .map((session) => ({
      lat: Number(session.lat),
      lon: Number(session.lon),
      name: session.name,
      kind: isConcert(session) ? "is-concert" : "is-session",
      session,
    }));
}

async function listTheSessionPoints(status) {
  if (!agenda.layers.theSession) return [];
  status.textContent = "Chargement des sessions de The Session…";
  try {
    const places = await loadTheSessionPlaces();
    status.textContent = `${places.length} sessions recensées sur thesession.org`;
    return places.map((place) => ({ ...place, kind: "is-the-session", place }));
  } catch (error) {
    console.warn("The Session indisponible", error);
    status.textContent = "Sessions de The Session indisponibles (connexion ?).";
    return [];
  }
}

function createSessionPopup(session, openSession) {
  const { content, refs } = render("session-popup");
  refs.symbol.textContent = getSessionSymbol(session);
  refs.name.textContent = session.name;
  refs.place.textContent = describePlace(session);
  refs.schedule.textContent = describeSchedule(session, getLanguage());
  refs.open.addEventListener("click", () => openSession(session));
  return content;
}

function createPlacePopup({ id, name, town }) {
  const { content, refs } = render("place-popup");
  refs.name.textContent = name;
  refs.town.textContent = `${town} · recensée sur The Session`;
  if (id == null) refs.link.remove();
  refs.link.href = `https://thesession.org/sessions/${encodeURIComponent(id)}`;
  return content;
}
