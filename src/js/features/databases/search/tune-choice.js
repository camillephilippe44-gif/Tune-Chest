/** Recherche dans toutes les bases pour choisir un morceau, sans passer par l'onglet Ajouter. */
import { createMessage } from "../messages.js";
import { readRecord } from "../results/add-record.js";
import { createTuneList } from "../results/list.js";
import { loadTunes } from "../tunes.js";
import { putUsualFirst } from "../versions/usual-version.js";
import { createDownload } from "./download.js";
import { searchRecords } from "./engine.js";
import { loadAllTunes } from "./panel.js";

const MIN_LETTERS = 2;

/**
 * Les résultats sont dessinés dans `container` ; `onChoose` reçoit le morceau choisi. Rend la
 * fonction qui lance la recherche d'un titre.
 */
export function mountTuneChoice(container, onChoose) {
  const added = new Set();
  let records = [];
  let lastQuery = "";
  const list = createTuneList(container, () => records, {
    isAdded: ({ k: key }) => added.has(key),
    onAdd(record) {
      const tune = readRecord(record);
      if (!tune) return;
      added.add(record.k);
      onChoose(tune);
    },
  });
  return search;

  async function search(text) {
    const query = text.trim();
    lastQuery = query;
    if (query.length < MIN_LETTERS) {
      show([]);
      return;
    }
    const hasSession = (await loadTunes()).length > 0;
    const tunes = await loadAllTunes();
    if (query !== lastQuery || !container.isConnected) return;
    show(searchRecords(tunes, query, { prepare: putUsualFirst }));
    if (!hasSession) {
      container.append(createDownload("no-database", () => search(lastQuery)));
    } else if (!records.length) container.append(createMessage("Rien à afficher ici."));
  }

  function show(newRecords) {
    records = newRecords;
    list.closeScore();
    list.draw();
  }
}
