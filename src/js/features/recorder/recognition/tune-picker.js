/** Choix d'un morceau par son nom : ceux du catalogue d'abord, puis ceux de The Session. */
import { loadTemplates, openDialog } from "../../../shared/dom.js";
import { loadMelodyPool } from "../../../shared/legacy-search.js";
import { normalizeTitle } from "../../../shared/legacy.js";
import html from "./tune-picker.html";

const render = loadTemplates(html);
const MAX_RESULTS = 14;
const HELP = "Tes morceaux d’abord, puis ceux de The Session.";
const HELP_WITHOUT_DATABASE =
  "Tes morceaux d’abord, puis ceux de The Session " +
  "(base non téléchargée : seulement tes morceaux).";

/** Rend le morceau choisi (`{ k, title, mine, rec… }`), ou `null` si la fenêtre est fermée. */
export function pickTune() {
  return new Promise((resolve) => {
    const { refs } = render("tune-picker");
    let pool = null;
    const close = openDialog(refs.dialog, () => resolve(null));
    const choose = (entry) => {
      resolve(entry);
      close();
    };
    const update = () => showResults(refs, pool, choose);
    refs.close.addEventListener("click", close);
    refs.search.addEventListener("input", update);
    refs.dialog.addEventListener("keydown", (event) => {
      if (event.key === "Escape") close();
      if (event.key === "Enter") refs.results.querySelector("button")?.click();
      if (event.key === "Escape") event.stopPropagation();
    });
    refs.search.focus();
    loadMelodyPool().then(
      (entries) => {
        pool = entries;
        update();
      },
      () => {
        refs.message.textContent = "Impossible de charger les morceaux.";
      },
    );
  });
}

function showResults({ search, message, results }, pool, choose) {
  if (!pool) return;
  const query = normalizeTitle(search.value);
  const found = query ? findEntries(pool, query) : [];
  const hasDatabase = pool.some((entry) => !entry.mine);
  if (!query) message.textContent = hasDatabase ? HELP : HELP_WITHOUT_DATABASE;
  else message.textContent = found.length ? "" : "Aucun morceau trouvé.";
  message.hidden = found.length > 0;
  results.replaceChildren(...found.map((entry) => createResult(entry, choose)));
}

function findEntries(pool, query) {
  const getRank = ({ mine, title, rec: record }) => [
    mine ? 0 : 1,
    normalizeTitle(title).startsWith(query) ? 0 : 1,
    -(record?.tb || 0), // nombre de recueils où il figure
  ];
  const compare = (a, b) => {
    const others = getRank(b);
    const difference = getRank(a)
      .map((rank, index) => rank - others[index])
      .find(Boolean);
    return difference || a.title.localeCompare(b.title);
  };
  return pool
    .filter(({ title }) => normalizeTitle(title).includes(query))
    .sort(compare)
    .slice(0, MAX_RESULTS);
}

function createResult(entry, choose) {
  const { refs } = render("result");
  refs.title.textContent = (entry.mine ? "✓ " : "") + entry.title;
  refs.facts.textContent = [entry.rhythm, entry.key].filter(Boolean).join(" · ");
  refs.button.addEventListener("click", () => choose(entry));
  return refs.button;
}
