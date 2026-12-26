/** Importer des morceaux et des suites d'un autre musicien. */
import { getActiveTab, openTab, stopPlayback } from "../../../bridges/common.js";
import { openImport } from "../../../bridges/musicians.js";

const REDRAW_DELAY_MS = 120;
/** Onglets qui montrent les morceaux d'autres musiciens : musiciens, répertoires d'une session. */
const TABS = ["mus", "ses", "off"];

/** `from` : de qui ils viennent, écrit sur chaque morceau. */
export function importTunes(tunes, sets, from) {
  stopPlayback();
  openImport({
    app: "tune-chest",
    v: 2,
    from,
    tunes: tunes.map(withoutPersonalNotes),
    sets: sets.map(({ name, ids, cat, tr, kb }) => ({ name, ids, cat, ctx: [], tr, kb })),
    onImported: refreshAtSamePlace,
  });
}

/** Le niveau, la date d'ajout et les avis de l'autre musicien ne sont pas les miens. */
function withoutPersonalNotes({ lvl, added, pop, diff, ...tune }) {
  return tune;
}

/** Les morceaux importés passent à « ✓ chez toi », sans que la liste remonte en haut. */
function refreshAtSamePlace() {
  const tab = getActiveTab();
  if (!TABS.includes(tab)) return;
  const top = window.scrollY;
  const restore = () => window.scrollTo(0, top);
  openTab(tab);
  requestAnimationFrame(() => {
    restore();
    setTimeout(restore, REDRAW_DELAY_MS);
  });
}
