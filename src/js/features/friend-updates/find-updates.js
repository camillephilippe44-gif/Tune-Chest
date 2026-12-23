/** Cherche les morceaux importés d'un ami que celui-ci a modifiés depuis (aucun accès à l'écran). */
import { normalizeTitle } from "../../bridges/common.js";
import { normalizeAbc } from "../../shared/music/abc-text.js";

/** Emplacement de la version préférée ; les autres versions ont leur numéro dans `alts`. */
export const FAVORITE = "favorite";

const VERSION_NAME = /^Version de (.+)$/;

/** Ami dont vient une version ajoutée ; vide si elle ne vient de personne. */
const readOrigin = ({ from, lbl }) => from || VERSION_NAME.exec(lbl || "")?.[1] || "";

/** Versions du morceau qui viennent d'un ami. */
export function listImported(tune) {
  const others = (tune.alts || []).map((version, slot) => ({
    slot,
    version,
    friend: readOrigin(version),
  }));
  // `from` d'un morceau : « Ana (session) ».
  const friend = tune.from ? String(tune.from).split(" (")[0] : "";
  return [{ slot: FAVORITE, version: tune, friend }, ...others].filter(
    (imported) => imported.friend && imported.version.abc,
  );
}

/** `catalogs` : nom d'un ami → ses morceaux. Rend `[{ slot, friend, abc, key, bars, parts, notes }]`. */
export function findUpdates(tune, catalogs) {
  const owned = [tune, ...(tune.alts || [])].map(({ abc }) => normalizeAbc(abc));
  return listImported(tune)
    .map(({ slot, version, friend }) => {
      const change = findChange(tune, version, owned, catalogs.get(friend) || []);
      return change && { slot, friend, ...change };
    })
    .filter(Boolean);
}

function findChange(tune, version, owned, friendTunes) {
  const title = normalizeTitle(tune.title);
  const candidates = friendTunes
    .filter((other) => other.abc && normalizeTitle(other.title) === title)
    .map((other) => ({ ...other, notes: normalizeAbc(other.abc) }));
  const currentNotes = normalizeAbc(version.abc);
  if (candidates.some(({ notes }) => notes === currentNotes)) return null;
  const change = candidates.find(({ notes }) => !owned.includes(notes));
  if (!change) return null;
  // `fa` : ses notes au moment de l'import ; `fs` : celles que la personne a déjà refusées.
  const { abc, key, bars, parts, notes } = change;
  if (notes === (version.fa || currentNotes) || notes === version.fs) return null;
  return { abc, key, bars, parts, notes };
}
