/** Pochettes des disques, cherchées sur MusicBrainz et Cover Art Archive. */
import { setCssVariables } from "../../../shared/dom.js";
import { readSetting, writeSetting } from "../../../shared/storage.js";
import { render } from "../templates.js";
import { getAlbumKey } from "./albums.js";

const KEY = "tc_cov";
const SEARCH = "https://musicbrainz.org/ws/2/release-group/?fmt=json&limit=3&query=";
const IMAGES = "https://coverartarchive.org/release-group";
const MIN_SCORE = 70;
/** MusicBrainz demande une seule recherche par seconde. */
const PAUSE_MS = 1100;
const BUSY_PAUSE_MS = 2500;
const BUSY_STATUSES = [429, 503];
const NOT_FOUND = 0;

/** « artiste\u0001disque » → identifiant de la pochette, ou 0 s'il n'y en a pas. */
const known = readSetting(KEY, {});
/** Disque de chaque pochette à l'écran. */
const discs = new WeakMap();
let currentSearch = 0;

const wait = (duration) => new Promise((resolve) => setTimeout(resolve, duration));

export function createCover({ artist, title }, size) {
  const { cover } = render("cover").refs;
  setCssVariables(cover, { "--cover-size": `${size}px` });
  discs.set(cover, { artist, title });
  return cover;
}

/** Remplit les pochettes de `root`, l'une après l'autre. Arrête la recherche précédente. */
export async function loadCovers(root) {
  currentSearch += 1;
  const search = currentSearch;
  for (const cover of root.querySelectorAll(".disc-cover")) {
    if (search !== currentSearch || !cover.isConnected) return;
    const { artist, title } = discs.get(cover);
    const key = getAlbumKey({ artist, title });
    if (known[key]) showImage(cover, known[key]);
    if (key in known || !navigator.onLine || !clean(title)) continue;
    const id = await findCover(artist, title);
    if (id === null) continue;
    known[key] = id;
    writeSetting(KEY, known);
    if (id) showImage(cover, id);
    await wait(PAUSE_MS);
  }
}

function showImage(cover, id) {
  const image = new Image();
  image.alt = "";
  image.referrerPolicy = "no-referrer";
  image.addEventListener("load", () => cover.replaceChildren(image));
  image.src = `${IMAGES}/${id}/front-250`;
}

const clean = (text) =>
  String(text || "")
    .replace(/["\\]/g, " ")
    .trim();

/** Rend 0 si le disque n'est pas trouvé, `null` si la recherche a échoué. */
async function findCover(artist, title) {
  const conditions = [`releasegroup:"${clean(title)}"`];
  if (clean(artist)) conditions.push(`artist:"${clean(artist)}"`);
  try {
    const response = await fetch(SEARCH + encodeURIComponent(conditions.join(" AND ")));
    if (BUSY_STATUSES.includes(response.status)) {
      await wait(BUSY_PAUSE_MS);
      return null;
    }
    if (!response.ok) return NOT_FOUND;
    const [first] = (await response.json())["release-groups"] || [];
    return (first?.score || 0) >= MIN_SCORE ? first.id : NOT_FOUND;
  } catch {
    return null;
  }
}
