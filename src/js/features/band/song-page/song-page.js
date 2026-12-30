/** Page d'une chanson du groupe : tout se modifie sur place, comme sur celle d'un set. */
import { setCssVariables } from "../../../shared/dom.js";
import { createDurationField } from "../../../shared/duration/duration-field.js";
import { createCapoChoices } from "../../../shared/capo/capo-choice.js";
import { changeMySet, getMySet } from "../../../services/my-sets.js";
import { saveData, scrollToTop, translate } from "../../../bridges/common.js";
import { getSongSettings } from "../../../bridges/band.js";
import { createLiveChoice } from "../../../bridges/live-view.js";
import { practiseTitles } from "../../../bridges/practice.js";
import { createSongButtons } from "../../../bridges/setlists.js";
import { createSongAttachments } from "../../../bridges/songs.js";
import { formatDuration } from "../../../shared/duration/duration.js";
import { mountPageParts, summarizeNote } from "../folds/page-parts.js";
import { canUseCapo } from "../my-instruments.js";
import { toSongTitle } from "../practice/practice-page.js";
import { bindReserve } from "../repertoire/reserve.js";
import { createSongPlayers, mountPlayers } from "../set-page/players.js";
import { mountSingers } from "./singers.js";
import { updateView } from "../store.js";
import { render } from "../templates.js";

const FIELDS_IN_SETLISTS = ["title", "sub"];
const NUMBERS = ["bpm"];

export function createSongPage(band, song, refresh) {
  const { content, refs } = render("song-page");
  const settings = getSongSettings();
  const page = {
    band,
    song,
    /** La chanson telle qu'elle est enregistrée : la synchro a pu la remplacer. */
    getSong: () => band.songs.find(({ id }) => id === song.id) || song,
    change,
    redraw,
  };

  setCssVariables(refs.main, { "--rc": settings.getColor(song) });
  refs.back.addEventListener("click", goBack);
  refs.options.addEventListener("click", () => settings.openMenu(page.getSong(), redraw));
  refs.practise.addEventListener("click", () => {
    const { item, name } = toSongTitle(page.getSong());
    practiseTitles(name, [item], { onClose: redraw });
  });
  for (const input of content.querySelectorAll("[data-field]")) bindField(input);
  refs.key.addEventListener("change", redraw);
  mountSingers(refs, page);
  refs.duration.replaceWith(
    createDurationField(song.du, { onInput: (seconds) => change("du", seconds) }),
  );
  bindReserve(refs.reserve, song, change);
  mountLyrics();
  refs.instruments.append(...createSongPlayers(page));
  mountPlayers(refs, page);
  mountPersonal();
  refs.live.replaceWith(createLiveChoice(toSongTitle(song)));
  settings.fillLinks(refs.links, song);
  refs.attachments.replaceWith(createSongAttachments(song));
  mountPageParts(content, {
    d: [song.key, formatDuration(song.du)].filter(Boolean).join(" · "),
    m: summarizeNote(getMySet(`song/${song.id}`).nt),
    n: summarizeNote(song.notes),
  });
  return content;

  /** Un champ vide est retiré ; une chanson garde toujours un titre. */
  function change(name, value) {
    const current = page.getSong();
    if (value) current[name] = value;
    else if (name === "title") return;
    else delete current[name];
    if (FIELDS_IN_SETLISTS.includes(name)) settings.updateInSetlists(current, name);
    saveData();
  }

  function bindField(input) {
    const { field } = input.dataset;
    input.value = song[field] ?? "";
    input.addEventListener("input", () => change(field, readField(field, input.value)));
  }

  function mountLyrics() {
    refs.buttons.append(createSongButtons(song, redraw));
    const name = settings.getLyricsName(song);
    refs.lyricsChoice.textContent = name
      ? `📝 ${translate("Mes paroles")} : ${name} ▾`
      : translate("📝 Plusieurs paroles");
    refs.lyricsChoice.addEventListener("click", () =>
      settings.openLyricsChoice(page.getSong(), redraw),
    );
  }

  /** Mon capo et mes notes, jamais écrits dans la chanson du groupe. */
  function mountPersonal() {
    const mineId = `song/${song.id}`;
    if (canUseCapo(band)) {
      const { key, capo } = settings.getPlayedSong(song);
      const mine = { id: song.id, title: translate("Mon capo"), key, capo };
      const choose = (_id, fret) => {
        settings.chooseOwnCapo(page.getSong(), fret);
        redraw();
      };
      refs.capo.append(...createCapoChoices([mine], choose));
      refs.helpWithoutCapo.remove();
    } else refs.helpWithCapo.remove();
    refs.ownNotes.value = getMySet(mineId).nt || "";
    refs.ownNotes.addEventListener("input", () => {
      changeMySet(mineId, "nt", refs.ownNotes.value.trim() ? refs.ownNotes.value : "");
      saveData();
    });
  }

  function redraw() {
    const position = window.scrollY;
    saveData();
    refresh();
    window.scrollTo(0, position);
  }

  function goBack() {
    updateView({ s: null });
    refresh();
    scrollToTop();
  }
}

function readField(field, text) {
  if (!NUMBERS.includes(field)) return text.trim() ? text : "";
  return Math.max(0, parseInt(text, 10) || 0);
}
