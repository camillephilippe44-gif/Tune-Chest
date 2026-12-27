/** Tri et mots des concerts reçus. Calcul pur, testé par tests/unit/substitutes.test.mjs. */
export const INVITED = "invited";
export const AVAILABLE = "yes";

const getToday = () => new Date().toLocaleDateString("sv-SE");

const isPast = ({ data }, today) => data.ev.d < today;
export const isGone = ({ data }) => Boolean(data.gone);

/** Invitation à laquelle il faut encore répondre. */
export const isWaiting = (concert, today = getToday()) =>
  concert.status === INVITED && !isGone(concert) && !isPast(concert, today);

/** À venir, le plus proche d'abord ; puis les concerts joués, le plus récent d'abord. */
export function sortConcerts(concerts, today = getToday()) {
  const byDay = (a, b) =>
    `${a.data.ev.d}${a.data.ev.h || ""}`.localeCompare(`${b.data.ev.d}${b.data.ev.h || ""}`);
  const wasPlayed = (concert) =>
    isPast(concert, today) && concert.status === AVAILABLE && !isGone(concert);
  return {
    upcoming: concerts.filter((concert) => !isPast(concert, today)).sort(byDay),
    past: concerts.filter(wasPlayed).sort(byDay).reverse(),
  };
}

export const describeKind = ({ data: { ev: event } }) =>
  event.ty === "c" ? "🎤 Concert" : "🎶 Répétition";

/** Réponse envoyée à celui qui a appelé. `day` : jour en clair. */
export const writeAnswer = ({ data }, isAvailable, day) =>
  `${isAvailable ? "✅ Je suis disponible" : "❌ Je ne suis pas disponible"} pour remplacer ` +
  `dans ${data.band}, le ${day}.`;
