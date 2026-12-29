/** Titres trouvés sur thesession.org : en toucher un charge sa partition, avec les boutons habituels. */
import { notify } from "../../../bridges/common.js";
import { setTextOrRemove } from "../../../shared/dom.js";
import { createMessage } from "../messages.js";
import { createTuneList } from "../results/list.js";
import { render } from "../templates.js";
import { fetchRecord, searchOnline } from "./online.js";

const FEWEST_LETTERS = 3;
/** Le temps de finir d'écrire : une seule demande au site par recherche. */
const TYPING_DELAY_MS = 500;
const OFFLINE = "Recherche en ligne impossible (connexion ?).";

let waiting = null;
let request = null;

export function stopOnlineSearch(container) {
  clearTimeout(waiting);
  request?.abort();
  container.replaceChildren();
}

export function showOnlineResults(container, query) {
  stopOnlineSearch(container);
  if (query.length < FEWEST_LETTERS) return;
  container.append(createMessage("Recherche sur The Session…"));
  waiting = setTimeout(() => search(container, query), TYPING_DELAY_MS);
}

async function search(container, query) {
  const current = new AbortController();
  request = current;
  try {
    const found = await searchOnline(query, current.signal);
    if (current.signal.aborted) return;
    container.replaceChildren(
      ...(found.length ? found.map(createResult) : [createMessage("Aucun morceau trouvé.")]),
    );
  } catch {
    if (!current.signal.aborted) container.replaceChildren(createMessage(OFFLINE));
  }
}

function createResult({ tid: tuneId, title, rhythm, alias }) {
  const { content, refs } = render("online-result");
  refs.title.textContent = title;
  setTextOrRemove(refs.alias, alias && `aussi appelé « ${alias} »`);
  refs.rhythm.textContent = rhythm;
  refs.open.addEventListener("click", async () => {
    refs.open.disabled = true;
    try {
      const record = await fetchRecord(tuneId);
      const list = document.createElement("div");
      refs.open.replaceWith(list);
      createTuneList(list, () => [record]).draw();
    } catch (error) {
      console.warn("The Session", error);
      notify("Impossible de charger ce morceau. Réessaie dans un moment.");
      refs.open.disabled = false;
    }
  });
  return content;
}
