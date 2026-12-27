/** Écran Corbeille : liste, restauration, vidage. */
import { loadTemplates } from "../../shared/dom.js";
import { formatTimeAgo } from "../../shared/dates.js";
import {
  confirmAction,
  getActiveTab,
  refreshNavigation,
  showScreen,
  toast,
} from "../../bridges/common.js";
import { daysLeft, itemName } from "./entries.js";
import { emptyTrash, getEntries, restore } from "./store.js";
import html from "./trash.html";

const render = loadTemplates(html);

const TRASH_TAB = "pbin";

const KINDS = {
  tunes: { icon: "🎶", label: "Morceau" },
  sets: { icon: "📑", label: "Suite" },
  songs: { icon: "🎵", label: "Chanson" },
};

export async function showTrashScreen() {
  const { content, refs } = render("screen");
  const entries = (await getEntries()).sort((a, b) => b.at - a.at);
  refs.entries.replaceWith(...entries.map(createCard));
  if (entries.length) {
    refs.emptyMessage.remove();
    refs.emptyButton.addEventListener("click", confirmEmpty);
  } else {
    refs.actions.remove();
  }
  if (getActiveTab() === TRASH_TAB) showScreen(content);
}

function createCard(entry) {
  const { content, refs } = render("entry");
  const kind = KINDS[entry.k];
  refs.icon.textContent = kind.icon;
  refs.name.textContent = itemName(entry.it);
  refs.kind.textContent = kind.label;
  refs.age.textContent = formatTimeAgo(entry.at);
  refs.daysLeft.textContent = daysLeft(entry, Date.now());
  refs.restore.addEventListener("click", () => restoreAndRefresh(entry.id));
  return content;
}

async function restoreAndRefresh(id) {
  const item = await restore(id);
  if (item) {
    refreshNavigation();
    toast("↩ Restauré", itemName(item));
  }
  showTrashScreen();
}

async function confirmEmpty() {
  const question = "Vider la corbeille ? Ces éléments seront effacés pour de bon.";
  if (!(await confirmAction(question))) return;
  await emptyTrash();
  showTrashScreen();
}
