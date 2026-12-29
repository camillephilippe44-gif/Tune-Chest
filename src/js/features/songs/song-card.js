/** Carte d'une chanson et ses boutons : les mêmes dans Chansons, Live, setlists et Groupe. */
import { setCssVariables, setTextOrRemove } from "../../shared/dom.js";
import { confirmAction, notify, saveData, toast } from "../../bridges/common.js";
import {
  bindListenButton,
  moveToBandTrash,
  openActionSheet,
  openSongGrid,
} from "../../bridges/songs.js";
import { openLyricsFinder } from "./find/lyrics-finder.js";
import { copyToOwnSongs, deleteSong, describeSong, findBand, isOwnSong } from "./library.js";
import { openPrintDialog } from "./print/print-dialog.js";
import { editSongScore, hasScore } from "./score/song-score.js";
import { getSongColor } from "./setlist-items.js";
import { openShareDialog } from "./share-dialog.js";
import { hasGrid } from "./song-grid.js";
import { openSongInfo } from "./song-info.js";
import { render } from "./templates.js";
import { getPlayedSong } from "./transposition.js";
import { GRID, LYRICS, SCORE } from "./view-settings.js";
import { openLyricsEditor } from "./editor/lyrics-editor.js";
import { openVersionsMenu } from "./versions-menu.js";
import { hasLyrics } from "./lyrics-versions.js";
import { followInstruments } from "../../shared/instruments/instruments.js";
import { createInstrumentBadges } from "../../shared/instruments/badges.js";
import { findPlayableLink, listSongLinks } from "../../shared/links.js";
import { openSongView } from "./view/song-view.js";

/**
 * `onChange` redessine l'écran qui contient la carte ; `showsLearned` : bouton « Je la connais » ;
 * `onEdit` : ouvre les réglages de la chanson dans le groupe, avec un crayon sur la carte ;
 * `hasInstruments` : montre les instruments de chacun.
 */
export const createSongCard = (song, onChange, options) =>
  buildSongCard(song, onChange, options).content;

/** Rend `{ content, refs }`, pour compléter la carte. */
export function buildSongCard(song, onChange, options = {}) {
  const { showsLearned = false, onEdit, hasInstruments = false } = options;
  const { content, refs } = render("song-card");
  setCssVariables(refs.card, { "--rc": getSongColor(song) });
  refs.title.textContent = song.title;
  setTextOrRemove(refs.details, describeSong({ ...getPlayedSong(song), auth: "" }));
  const musicians = hasInstruments && followInstruments([song.ins])[0];
  if (musicians) refs.instruments.append(createInstrumentBadges(musicians));
  else refs.instruments.remove();
  const recording = findPlayableLink(listSongLinks(song));
  if (recording) bindListenButton(refs.listen, { url: recording.u, name: song.title });
  else refs.listen.remove();
  if (onEdit) refs.edit.addEventListener("click", onEdit);
  else refs.edit.remove();
  if (song.pub) refs.more.append(" 🌍");
  if (!song.learn || !isOwnSong(song)) refs.learning.remove();
  refs.actions.prepend(createSongButtons(song, onChange));
  if (showsLearned) refs.summary.after(createLearnedButton(song, onChange));
  refs.open.addEventListener("click", () => openSongView(song, { isFullScreen: true, onChange }));
  refs.summary.addEventListener("click", () => openSongView(song, { onChange }));
  refs.more.addEventListener("click", () => openSongMenu(song, onChange, { onInfo: onEdit }));
  return { content, refs };
}

function createLearnedButton(song, onChange) {
  const { learned } = render("song-learned").refs;
  learned.addEventListener("click", () => toggleLearning(song, onChange));
  return learned;
}

function toggleLearning(song, onChange) {
  if (song.learn) delete song.learn;
  else song.learn = true;
  saveData();
  onChange();
  toast(song.learn ? "📚 À apprendre" : "📚 Retiré de « À apprendre »", song.title);
}

/** Boutons « Paroles » et « Grille », cochés quand il y en a. Ils montrent, ou créent ce qui manque. */
export function createSongButtons(song, onChange) {
  const { content, refs } = render("song-buttons");
  refs.lyrics.classList.toggle("is-filled", hasLyrics(song));
  refs.grid.classList.toggle("is-filled", hasGrid(song));
  refs.lyrics.addEventListener("click", () => {
    if (hasLyrics(song)) openSongView(song, { part: LYRICS, onChange });
    else findLyrics(song, onChange);
  });
  refs.grid.addEventListener("click", () => {
    if (hasGrid(song)) openSongView(song, { part: GRID, onChange });
    else openSongGrid(song.id, true, onChange);
  });
  return content;
}

/** Cherche des paroles, puis montre celles qu'on a choisies. */
const findLyrics = (song, onChange) =>
  openLyricsFinder(song, {
    onChosen: () => openSongView(song, { part: LYRICS, onChange }),
    onChange,
  });

/** `onInfo` : ce que fait « Infos », absent si `null` ; sinon la fenêtre des infos s'ouvre. */
export function openSongMenu(song, onChange, { onInfo = () => openSongInfo(song) } = {}) {
  const band = findBand(song);
  const share = {
    label: `📤 Partager${song.pub ? " 🌍" : ""}`,
    detail: isOwnSong(song) ? "Envoyer à un musicien, rendre publique" : "Envoyer à un musicien",
    action: () => openShareDialog(song),
  };
  const copyToMine = {
    label: "⬇ Copier chez moi",
    detail: "Une copie dans 🎵 Mes chansons",
    action: () => {
      copyToOwnSongs(song);
      notify(`« ${song.title} » copiée dans 🎵 Chansons.`);
    },
  };
  const learning = {
    label: song.learn ? "✓ Je la connais" : "📚 À apprendre",
    detail: song.learn ? "La retirer de « À apprendre »" : "La retrouver dans « À apprendre »",
    action: () => toggleLearning(song, onChange),
  };
  const infos = {
    label: "✏️ Infos",
    detail: "Titre, artiste, tonalité, capo, liens, notes",
    action: onInfo,
  };
  openActionSheet(song.title, [
    ...(isOwnSong(song) ? [learning] : []),
    ...(onInfo ? [infos] : []),
    {
      label: hasLyrics(song) ? "🔍 Chercher d’autres paroles" : "🔍 Chercher les paroles",
      detail: "Sur internet, avec le choix entre plusieurs versions",
      action: () => findLyrics(song, onChange),
    },
    {
      label: "📝 Plusieurs paroles",
      detail: "Texte complet, chœurs… : chacun choisit ce qu’il voit",
      action: () => openVersions(song, onChange),
    },
    {
      label: hasScore(song) ? "🎼 Partition" : "🎼 Ajouter une partition",
      detail: "Facultatif : la mélodie, avec les paroles sous les notes",
      action: () => openScore(song, onChange),
    },
    share,
    { label: "🖨 Imprimer", action: () => openPrintDialog(song) },
    ...(band ? [copyToMine] : []),
    {
      label: "🗑 Supprimer",
      detail: band ? "Va dans la corbeille du groupe" : "",
      isDanger: true,
      action: () => removeSong(song, band, onChange),
    },
  ]);
}

function openVersions(song, onChange) {
  const show = () => openSongView(song, { part: LYRICS, onChange });
  openVersionsMenu(song, {
    onChange() {
      onChange();
      show();
    },
    onWrite: () => openLyricsEditor(song, show),
  });
}

/** Montre la partition de la chanson, ou l'écrit s'il n'y en a pas encore. */
function openScore(song, onChange) {
  const show = () => openSongView(song, { part: SCORE, onChange });
  if (hasScore(song)) show();
  else {
    editSongScore(song, () => {
      onChange();
      show();
    });
  }
}

async function removeSong(song, band, onChange) {
  if (band) moveToBandTrash(band, song);
  else {
    const question =
      `Supprimer la chanson « ${song.title} » ? ` + "Les setlists qui l’utilisent la perdront.";
    if (!(await confirmAction(question))) return;
    deleteSong(song);
  }
  onChange();
}
