/** Carte d'une chanson et ses boutons : les mêmes dans Chansons, Live, setlists et Groupe. */
import { setCssVariables } from "../../shared/dom.js";
import { confirmAction, notify } from "../../bridges/common.js";
import { moveToBandTrash, openActionSheet, openSongGrid } from "../../bridges/songs.js";
import { openLyricsEditor } from "./editor/lyrics-editor.js";
import { copyToOwnSongs, deleteSong, describeSong, findBand, isOwnSong } from "./library.js";
import { openPrintDialog } from "./print/print-dialog.js";
import { editSongScore, hasScore } from "./score/song-score.js";
import { getSongColor } from "./setlist-items.js";
import { openShareDialog } from "./share-dialog.js";
import { hasGrid } from "./song-grid.js";
import { openSongInfo } from "./song-info.js";
import { render } from "./templates.js";
import { GRID, LYRICS, SCORE } from "./view-settings.js";
import { openSongView } from "./view/song-view.js";

/** `onChange` redessine l'écran qui contient la carte. */
export function createSongCard(song, onChange) {
  const { content, refs } = render("song-card");
  setCssVariables(refs.card, { "--rc": getSongColor(song) });
  refs.title.textContent = song.title;
  refs.details.textContent = describeSong({ ...song, auth: "" }) || "\u00a0";
  if (song.pub) refs.more.append(" 🌍");
  refs.actions.prepend(createSongButtons(song, onChange));
  refs.open.addEventListener("click", () => openSongView(song, { isFullScreen: true, onChange }));
  refs.summary.addEventListener("click", () => openSongView(song, { onChange }));
  refs.more.addEventListener("click", () => openMenu(song, onChange));
  return content;
}

/** Boutons « Paroles » et « Grille », cochés quand il y en a. Ils montrent, ou créent ce qui manque. */
export function createSongButtons(song, onChange) {
  const { content, refs } = render("song-buttons");
  refs.lyrics.classList.toggle("is-filled", Boolean(song.ltx));
  refs.grid.classList.toggle("is-filled", hasGrid(song));
  refs.lyrics.addEventListener("click", () => {
    if (song.ltx) openSongView(song, { part: LYRICS, onChange });
    else openLyricsEditor(song, onChange);
  });
  refs.grid.addEventListener("click", () => {
    if (hasGrid(song)) openSongView(song, { part: GRID, onChange });
    else openSongGrid(song.id, true, onChange);
  });
  return content;
}

function openMenu(song, onChange) {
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
  openActionSheet(song.title, [
    {
      label: "✏️ Infos",
      detail: "Titre, artiste, tonalité, capo, liens, notes",
      action: () => openSongInfo(song),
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
