/** Regroupe les mêmes plantages : calculs seulement. */

/** `errors` : de la plus récente à la plus ancienne. Rend `[{ message, source, errors… }]`. */
export function groupErrors(errors) {
  const groups = new Map();
  for (const error of errors) {
    const key = `${error.msg}|${error.src || ""}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(error);
  }
  return [...groups.values()].map(createGroup);
}

function createGroup(errors) {
  const [latest] = errors;
  return {
    errors,
    message: latest.msg,
    source: latest.src || "",
    stack: latest.stack || "",
    latestDate: latest.created_at,
    userCount: listUnique(errors, "user_id").length,
    hasUnknownUsers: errors.some((error) => !error.user_id),
    devices: listUnique(errors, "device"),
    versions: listUnique(errors, "app_version"),
  };
}

const listUnique = (errors, field) => [
  ...new Set(errors.map((error) => error[field]).filter(Boolean)),
];

/** Découpe une liste en paquets : l'adresse d'une demande au serveur a une longueur limitée. */
export function chunk(list, size) {
  const chunks = [];
  for (let start = 0; start < list.length; start += size) {
    chunks.push(list.slice(start, start + size));
  }
  return chunks;
}
