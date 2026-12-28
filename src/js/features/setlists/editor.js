/** Setlist ouverte : nom, date, lieu, éléments dans l'ordre, actions. */
import { addSong, describeError, getSetlists, notify, saveData } from "../../bridges/common.js";
import { createChangeCount } from "../../shared/instruments/badges.js";
import {
  countItems,
  describeItems,
  getItemSong,
  getPresenterColors,
  openLive,
  openSongPicker,
} from "../../bridges/setlists.js";
import { createSharingBar, openMembers, startSharing } from "../../bridges/sharing.js";
import { createPresentationTimes } from "./duration/presentation-times.js";
import { createDurationSummary } from "./duration/summary.js";
import { openFullScreen } from "./full-screen.js";
import { createItemCard } from "./item-card.js";
import { NOTE, SONG } from "./items.js";
import { openPicker } from "./picker.js";
import { EXPORT, openOutputDialog, PRINT } from "./print/output-dialog.js";
import { sendToApp, shareText } from "./share.js";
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
  mountSettings(refs.settings, setlist, refresh);
  mountActions(refs, setlist, refresh);
  refs.items.append(...createItems(setlist, refresh));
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

/** Durées moyennes des présentations ; la durée totale suit quand on referme. */
function mountSettings(settings, setlist, refresh) {
  settings.append(createPresentationTimes(setlist));
  settings.addEventListener("toggle", () => settings.open || refresh());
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
  onClick(refs.exportPdf, () => openOutputDialog(setlist, EXPORT));
  onClick(refs.print, () => openOutputDialog(setlist, PRINT));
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

/** Cartes des éléments, dans l'ordre. */
export function createItems(setlist, refresh) {
  const lines = describeItems(setlist);
  const getColor = getPresenterColors(setlist);
  const cards = setlist.items.map((item, index) =>
    createItemCard({ setlist, item, index, line: lines[index], getColor, refresh }),
  );
  return [...createDurationSummary(setlist), ...createChangeCount(lines), ...cards];
}
