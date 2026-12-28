/** ✏️ d'un morceau d'un set : lui donner un autre nom, ou mettre un autre morceau à sa place. */
import { askText } from "../../../bridges/common.js";
import { openActionSheet } from "../../../bridges/songs.js";
import { openPicker } from "../repertoire/picker.js";
import { toSetItem } from "../repertoire/sets.js";

/** `entry` : le morceau, tel que décrit par `describeSetItems`. */
export function openTuneOptions(page, { item, tune, title }) {
  const actions = [
    { label: "✏️ Changer son nom", detail: "Seulement dans ce set", action: rename },
    { label: "🔁 Mettre un autre morceau à la place", action: replace },
  ];
  if (tune && item.nm) {
    actions.push({ label: "↩︎ Reprendre son nom d’origine", detail: tune.title, action: reset });
  }
  openActionSheet(title, actions);

  /** Le set a pu être remplacé par la synchro depuis l'affichage. */
  const findItems = () => page.getSet()?.it || [];
  const findCurrent = () => findItems().find(({ id }) => id === item.id);

  async function rename() {
    const answer = await askText("Nom du morceau dans ce set :", title);
    const current = findCurrent();
    if (answer === null || answer === undefined || !current) return;
    renameSetItem(current, tune, answer.trim());
    page.redraw();
  }

  function reset() {
    const current = findCurrent();
    if (!current) return;
    delete current.nm;
    page.redraw();
  }

  /** La tonalité écrite était celle de l'ancien morceau : elle part avec lui. */
  function replace() {
    openPicker(page.band, {
      isReplacing: true,
      onTunes([chosen]) {
        const items = findItems();
        const index = items.findIndex(({ id }) => id === item.id);
        if (index < 0 || !chosen) return;
        const { ins: instruments } = items[index];
        items.splice(index, 1, { ...toSetItem(chosen), ...(instruments && { ins: instruments }) });
      },
      onClose: page.redraw,
    });
  }
}

/** Un nom vide, ou celui du répertoire, laisse le nom d'origine. */
export function renameSetItem(item, tune, name) {
  if (!tune) {
    if (name) item.ti = name;
  } else if (name && name !== tune.title) item.nm = name;
  else delete item.nm;
}
