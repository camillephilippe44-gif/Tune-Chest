/** Setlist ouverte : nom, date, lieu, éléments dans l'ordre, actions. */
import { addSong, describeError, getSetlists, notify, saveData } from "../../bridges/common.js";
import { createChangeCount } from "../../shared/instruments/badges.js";
import {
  countItems,
  describeItems,
  getItemSong,
  openLive,
  openSongPicker,
} from "../../bridges/setlists.js";
import { createSharingBar, openMembers, startSharing } from "../../bridges/sharing.js";
import { openFullScreen } from "./full-screen.js";
import { createItemCard } from "./item-card.js";
import { canPlaceBefore, moveItem, NOTE, SONG } from "./items.js";
import { openPicker } from "./picker.js";
import { exportPdf, sendToApp, shareText } from "./share.js";
import { NONE, resetItems, selectSetlist, state } from "./state.js";
import { render } from "./templates.js";

/** `refresh` redessine l'écran après un changement. */
export function createEditor(setlist, refresh) {
  linkSongs(setlist);
  const { content, refs } = render("editor");
  refs.back.addEventListener("click", () => {
    selectSetlist(NONE);
    refresh();
  });
  refs.sharing.append(createSharing(setlist, refresh));
  mountDetails(refs, setlist);
  mountActions(refs, setlist, refresh);
  refs.items.append(...createItems(setlist, refresh));
  if (state.movingIndex === NONE) refs.moving.remove();
  if (setlist.items.length) refs.empty.remove();
  return content;
}

/** Une chanson notée par son seul titre est reliée à la bibliothèque de chansons. */
function linkSongs(setlist) {
  for (const item of setlist.items) {
    if (item.k !== SONG || !item.title || getItemSong(item)) continue;
    const song = addSong({ title: item.title, sub: item.sub });
    if (song) item.sid = song.id;
  }
}

function createSharing(setlist, refresh) {
  return createSharingBar(setlist, {
    async onStart({ currentTarget: button }) {
      button.disabled = true;
      try {
        if (await startSharing(setlist)) {
          refresh();
          openMembers(setlist, refresh);
        }
      } catch (error) {
        notify(describeError(error));
      }
      button.disabled = false;
    },
    onMembers() {
      openMembers(setlist, () => {
        // La setlist a pu changer de place, ou disparaître si la personne l'a quittée.
        selectSetlist(getSetlists().indexOf(setlist));
        refresh();
      });
    },
  });
}

function mountDetails(refs, setlist) {
  const { sets, tunes, songs } = countItems(setlist);
  refs.count.textContent = `${sets} suites · ${tunes} morceaux · ${songs} chansons`;
  bindField(refs.name, setlist, "name");
  bindField(refs.date, setlist, "date");
  bindField(refs.place, setlist, "lieu");
}

function bindField(input, setlist, name) {
  input.value = setlist[name] || "";
  input.addEventListener("input", () => {
    setlist[name] = input.value;
    saveData();
  });
}

function mountActions(refs, setlist, refresh) {
  const onClick = (button, action) => button.addEventListener("click", action);
  onClick(refs.addTunes, () => openPicker(setlist, refresh));
  onClick(refs.addSong, () => openSongPicker(setlist, refresh));
  onClick(refs.addNote, () => addNote(setlist, refresh));
  onClick(refs.live, () => openLive(setlist));
  onClick(refs.fullScreen, () => openFullScreen(setlist));
  onClick(refs.exportPdf, () => exportPdf(setlist));
  onClick(refs.shareText, () => shareText(setlist));
  onClick(refs.sendToApp, () => sendToApp(setlist));
}

/** Ajoute une note, ouverte pour écrire son texte. */
export function addNote(setlist, refresh) {
  setlist.items.push({ k: NOTE, title: "Pause" });
  saveData();
  resetItems();
  state.editedIndex = setlist.items.length - 1;
  refresh();
}

/** Cartes des éléments ; pendant un déplacement, un bouton « Placer ici » entre chacune. */
export function createItems(setlist, refresh) {
  const lines = describeItems(setlist);
  const cards = setlist.items.flatMap((item, index) => [
    ...createPlaceButton(setlist, index, refresh),
    createItemCard({ setlist, item, index, line: lines[index], refresh }),
  ]);
  return [
    ...createChangeCount(lines),
    ...cards,
    ...createPlaceButton(setlist, setlist.items.length, refresh),
  ];
}

function createPlaceButton(setlist, before, refresh) {
  if (!canPlaceBefore(state.movingIndex, before)) return [];
  const { content, refs } = render("place");
  refs.button.addEventListener("click", () => {
    moveItem(setlist.items, state.movingIndex, before);
    saveData();
    resetItems();
    refresh();
  });
  return [content];
}
