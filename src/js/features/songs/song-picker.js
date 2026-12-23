/** Fenêtre qui ajoute des chansons à une setlist : en choisir, ou en créer une. */
import { addOptions, openDialog } from "../../shared/dom.js";
import { confirmAction, getSongs, listRhythms, notify, saveData } from "../../shared/legacy.js";
import { listContexts } from "../../shared/legacy-setlists.js";
import { matchesQuery } from "../../shared/legacy-tune.js";
import { addSong, deleteSong, TUNE_TYPE } from "./library.js";
import { SONG } from "./setlist-items.js";
import { render } from "./templates.js";
import { listRepertoires } from "../../shared/repertoires.js";

const NO_CONTEXT = "__none";
const toOption = (value) => ({ value, label: value });

export function openSongPicker(setlist, onClose) {
  const { refs } = render("song-picker");
  const close = openDialog(refs.dialog, onClose);
  const present = new Set(setlist.items.filter(({ k }) => k === SONG).map(({ sid }) => sid));
  const selected = new Set();

  addOptions(refs.rhythm, listRhythms().map(toOption));
  for (const select of [refs.context, refs.filter]) {
    addOptions(select().map(toOption));
  }
  refs.filter.addEventListener("change", () => {
    refs.context.value = refs.filter.value === NO_CONTEXT ? "" : refs.filter.value;
    draw();
  });
  refs.search.addEventListener("input", draw);
  refs.close.addEventListener("click", close);
  refs.create.addEventListener("click", create);
  refs.add.addEventListener("click", () => {
    addToSetlist([...selected].map((id) => getSongs().find((song) => song.id === id)));
  });
  draw();
  showTotal();

  function addToSetlist(songs) {
    setlist.items.push(...songs.filter(Boolean).map(createItem));
    saveData();
    close();
  }

  function create() {
    const title = refs.title.value.trim();
    if (!title) {
      notify("Donne un titre.");
      return;
    }
    const contexts = refs.context.value ? [refs.context.value] : [];
    const artist = refs.artist.value.trim();
    addToSetlist([addSong(title, artist, contexts, refs.type.value, refs.rhythm.value)]);
  }

  function draw() {
    const text = refs.search.value;
    const context = refs.filter.value;
    const songs = getSongs()
      .filter(({ title }) => !text || matchesQuery(title, text))
      .filter((song) => !context || hasContext(song, context))
      .sort((a, b) => a.title.localeCompare(b.title));
    refs.choices.replaceChildren(...songs.map(createChoice));
    if (!songs.length) refs.choices.append(createEmptyMessage(Boolean(text || context)));
  }

  function createChoice(song) {
    const { content, refs: row } = render("song-choice");
    const isPresent = present.has(song.id);
    row.choice.classList.toggle("is-present", isPresent);
    row.title.textContent = song.title;
    const tags = [...(song.ctx || []), ...(isPresent ? ["déjà dans la setlist"] : [])];
    if (song.ty === TUNE_TYPE) row.details.append(createTag("morceau"));
    if (song.sub) row.details.append(createArtist(song.sub));
    row.details.append(...tags.map(createTag));
    row.isSelected.checked = selected.has(song.id);
    row.isSelected.addEventListener("change", () => {
      if (row.isSelected.checked) selected.add(song.id);
      else selected.delete(song.id);
      showTotal();
    });
    row.remove.addEventListener("click", async () => {
      if (!(await confirmAction("Supprimer cette chanson de ta bibliothèque ?"))) return;
      deleteSong(song);
      draw();
    });
    return content;
  }

  function showTotal() {
    refs.add.textContent = `Ajouter (${selected.size})`;
  }
}

const hasContext = ({ ctx = [] }, context) =>
  context === NO_CONTEXT ? !ctx.length : ctx.includes(context);

const createItem = ({ id, title, sub, ty, r }) => ({ k: SONG, sid: id, title, sub, ty, r });

function createTag(label) {
  const { content, refs } = render("tag");
  refs.tag.textContent = label;
  content.prepend(" ");
  return content;
}

function createArtist(name) {
  const { content, refs } = render("artist");
  refs.artist.textContent = name;
  content.prepend(" ");
  return content;
}

function createEmptyMessage(isFiltered) {
  const { content, refs } = render("no-song");
  refs.message.textContent =
    `Aucune chanson enregistrée${isFiltered ? " avec ce filtre" : ""}. ` +
    "Crée-en une ci-dessus : elle sera proposée aux prochaines setlists.";
  return content;
}
