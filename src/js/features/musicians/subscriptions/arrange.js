/** Ordre des abonnements dans leur liste, et recherche. Logique pure. */

/** Jusque-là, tous se voient d'un coup d'œil : inutile de rappeler les derniers consultés. */
const SHORT_LIST = 8;

const compareNames = (a, b) =>
  String(a.name).localeCompare(String(b.name), "fr", { sensitivity: "base" });

/** Rend `[{ title, musicians }]`, sans titre quand il n'y a qu'un groupe ; vide si rien ne va. */
export function arrangeSubscriptions(subscriptions, { search, recentIds, normalize, getFullName }) {
  const query = normalize(search);
  const matches = ({ id, name }) => normalize(`${name} ${getFullName(id)}`).includes(query);
  const found = subscriptions.filter(matches).sort(compareNames);
  if (!found.length) return [];
  if (query || subscriptions.length <= SHORT_LIST) return [{ title: "", musicians: found }];
  const recent = recentIds
    .map((recentId) => subscriptions.find(({ id }) => id === recentId))
    .filter(Boolean);
  if (!recent.length) return [{ title: "", musicians: found }];
  return [
    { title: "Derniers consultés", musicians: recent },
    { title: "Tous", musicians: found },
  ];
}
