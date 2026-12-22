/** Lecture de thesession.org (données publiques, sans compte). */

const SITE = "https://thesession.org";
const PAGE_SIZE = 50;
const MAX_PAGES = 60;
const MAX_MEMBERS = 30;

export async function fetchMemberName(memberId) {
  const member = await fetchJson(`${SITE}/members/${memberId}`);
  return member.name || "";
}

/** Membres dont le pseudo ressemble à `name` : `{ id, name }`. */
export async function searchMembers(name) {
  const answer = await fetchJson(`${SITE}/members/search?q=${encodeURIComponent(name)}`);
  const members = answer.members || answer.items || [];
  return members.slice(0, MAX_MEMBERS).map((member) => ({
    id: String(member.id || member.url?.match(/members\/(\d+)/)?.[1] || ""),
    name: member.name || "",
  }));
}

export const fetchTune = (tuneId) => fetchJson(`${SITE}/tunes/${tuneId}`);
export const fetchTunebook = (memberId, onProgress) =>
  fetchAllPages(`${SITE}/members/${memberId}/tunebook`, "tunes", onProgress);
export const fetchSets = (memberId, onProgress) =>
  fetchAllPages(`${SITE}/members/${memberId}/sets`, "sets", onProgress);

/** `onProgress` reçoit le nombre d'éléments déjà lus. */
async function fetchAllPages(url, listName, onProgress) {
  const all = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const answer = await fetchJson(`${url}?perpage=${PAGE_SIZE}&page=${page}`);
    const items = answer?.[listName] || answer?.items || answer?.tunes || answer?.settings || [];
    all.push(...items);
    onProgress(all.length);
    if (!items.length || (answer.pages && page >= answer.pages)) break;
  }
  return all;
}

async function fetchJson(url) {
  const separator = url.includes("?") ? "&" : "?";
  const response = await fetch(`${url}${separator}format=json`, { cache: "no-store" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}
