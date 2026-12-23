/** Onglet Setlists : la liste, ou la setlist ouverte. */
import { formatTimeAgo } from "../../shared/dates.js";
import { confirmAction, getSetlists, notify, saveData, showScreen } from "../../shared/legacy.js";
import { countItems } from "../../shared/legacy-setlists.js";
import { syncSharedDocuments } from "../../shared/legacy-sharing.js";
import { createEditor } from "./editor.js";
import { duplicateSetlist } from "./items.js";
import { NONE, selectSetlist, state } from "./state.js";
import { render } from "./templates.js";

export function showSetlistsScreen() {
  syncSharedDocuments();
  draw();
}

/** Redessine après un changement, sans interroger le serveur. */
function draw() {
  const setlist = getSetlists()[state.setlistIndex];
  if (setlist) {
    showScreen(createEditor(setlist, draw));
    return;
  }
  selectSetlist(NONE);
  showScreen(createList());
}

function createList() {
  const { content, refs } = render("list");
  refs.setlists.append(...getSetlists().map(createCard));
  refs.create.addEventListener("click", () => {
    const setlists = getSetlists();
    const name = refs.name.value.trim() || `Setlist ${setlists.length + 1}`;
    setlists.push({ id: Date.now(), name, info: "", items: [], t: Date.now() });
    saveData();
    open(setlists.length - 1);
  });
  return content;
}

function open(index) {
  selectSetlist(index);
  draw();
}

function createCard(setlist, index) {
  const { content, refs } = render("list-card");
  const { sets, tunes, songs } = countItems(setlist);
  const sharing = setlist.sh;
  refs.name.textContent = `${sharing ? "👥 " : ""}${setlist.name}`;
  if (sharing?.by) {
    refs.author.textContent = `Partagée · modifiée par ${sharing.by} ${formatAge(sharing.at)}`;
  } else {
    refs.author.remove();
  }
  refs.sets.textContent = `${sets} suites`;
  refs.tunes.textContent = `${tunes} morceaux`;
  refs.songs.textContent = `${songs} chansons`;
  refs.open.addEventListener("click", () => open(index));
  refs.duplicate.addEventListener("click", () => {
    getSetlists().push(duplicateSetlist(setlist, Date.now()));
    saveData();
    draw();
  });
  refs.remove.addEventListener("click", () => removeSetlist(setlist));
  return content;
}

const formatAge = (date) => (date ? formatTimeAgo(date) : "");

async function removeSetlist(setlist) {
  if (setlist.sh) {
    notify(
      "Setlist partagée : ouvre-la, touche « Membres » puis « Quitter » " +
        "(ou « Arrêter le partage »), avant de la supprimer.",
    );
    return;
  }
  if (!(await confirmAction("Supprimer cette setlist ?"))) return;
  const setlists = getSetlists();
  const index = setlists.indexOf(setlist);
  if (index >= 0) setlists.splice(index, 1);
  saveData();
  draw();
}
