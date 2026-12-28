/** Fenêtre « Copier chez moi » : sets, morceaux et chansons du groupe, à cocher. */
import { openDialog } from "../../../shared/dom.js";
import { copyData } from "../../../shared/lists.js";
import { createRepertoireButtons } from "../../../shared/repertoires.js";
import { importFromBand } from "../../../bridges/band.js";
import { getTunes, stopPlayback } from "../../../bridges/common.js";
import { render } from "../templates.js";
import { createOwnedFinder, hasSameKey, listGroups, pickSongs, pickTunes } from "./choices.js";

export function openCopyDialog(band) {
  stopPlayback();
  const { refs } = render("copy-home");
  const close = openDialog(refs.dialog);
  const isOwned = createOwnedFinder(getTunes());
  // Les chansons ne sont pas cochées d'avance : tout le monde ne chante pas.
  const groups = listGroups(band).map((group) => ({
    ...group,
    chosen: new Set(group.areSongs ? [] : group.entries),
  }));
  let contexts = [];

  refs.close.addEventListener("click", close);
  refs.all.addEventListener("click", () => chooseTunes(true));
  refs.none.addEventListener("click", () => chooseTunes(false));
  refs.confirm.addEventListener("click", copy);
  refs.groups.append(...groups.map(createGroup));
  drawContexts();
  update();

  function createGroup(group) {
    const { content, refs: parts } = render("copy-group");
    parts.name.textContent = group.name;
    parts.name.translate = !group.isOwnName;
    parts.group.classList.toggle("is-songs", Boolean(group.areSongs));
    parts.checked.addEventListener("change", () => {
      group.chosen = new Set(parts.checked.checked ? group.entries : []);
      update();
    });
    const rows = group.entries.map((entry) => createEntry(entry, group));
    parts.entries.append(...rows.map(({ row }) => row));
    group.update = () => {
      const { size } = group.chosen;
      parts.checked.checked = size === group.entries.length;
      parts.checked.indeterminate = size > 0 && size < group.entries.length;
      parts.count.textContent = `${size}/${group.entries.length}`;
      for (const { box, entry } of rows) box.checked = group.chosen.has(entry);
    };
    return content;
  }

  function createEntry(entry, group) {
    const { refs: parts } = render("copy-entry");
    parts.title.textContent = entry.title;
    if (!entry.tune || !isOwned(entry.tune)) parts.owned.remove();
    parts.checked.addEventListener("change", () => {
      if (parts.checked.checked) group.chosen.add(entry);
      else group.chosen.delete(entry);
      update();
    });
    return { row: parts.row, box: parts.checked, entry };
  }

  function chooseTunes(isChosen) {
    for (const group of groups) {
      if (!group.areSongs) group.chosen = new Set(isChosen ? group.entries : []);
      else if (!isChosen) group.chosen = new Set();
    }
    update();
  }

  function listChosen() {
    const entries = groups.flatMap(({ chosen }) => [...chosen]);
    return { tunes: pickTunes(entries), songs: pickSongs(entries) };
  }

  function update() {
    for (const group of groups) group.update();
    const { tunes, songs } = listChosen();
    const count = tunes.length + songs.length;
    refs.confirm.disabled = !count;
    refs.confirm.textContent = count ? `⬇ Copier chez moi (${count})` : "⬇ Copier chez moi";
  }

  function drawContexts() {
    const buttons = createRepertoireButtons(contexts, (chosen) => {
      contexts = chosen;
      drawContexts();
    });
    refs.contexts.replaceChildren(...buttons);
  }

  function copy() {
    const { tunes, songs } = copyData(listChosen());
    close();
    importFromBand({
      from: band.name,
      tunes,
      songs: songs.map((song) => ({ ...song, ctx: contexts })),
      contexts,
      // Même titre dans une autre tonalité : une version de plus. Rien n'est remplacé.
      isNewVersion: ({ mine, received }) => !mine.abc || !hasSameKey(mine, received),
    });
  }
}
