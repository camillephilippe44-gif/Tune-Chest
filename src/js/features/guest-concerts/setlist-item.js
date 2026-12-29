/** Titre d'une setlist reçue : il se déplie pour montrer morceaux, grille, liens et paroles. */
import { SONG_COLOR } from "../../shared/song-color.js";
import { writeFirstNames } from "../../bridges/band-names.js";
import { setCssVariables, setTextOrRemove } from "../../shared/dom.js";
import { displayTitle, openSong, stopPlayback } from "../../bridges/common.js";
import { createTuneDiscsButton } from "../../bridges/discography.js";
import {
  isFilledGrid,
  openGridOf,
  playWrittenScore,
  prepareVisitedSong,
} from "../../bridges/musicians.js";
import { rhythmColor } from "../../bridges/setlists.js";
import { fitSlantedCells } from "../../bridges/sheet.js";
import { createFreeSheet, openLink } from "../../bridges/songs.js";
import { renderPlayableScore, togglePlayback } from "../../bridges/tune.js";
import { describeLink, getLinkIcon } from "../../shared/links.js";
import { mountNote } from "./note-field.js";
import { getNote } from "./notes.js";
import { render } from "./templates.js";

const HEADING = "t";
const SONG = "c";

export function createItem(concertId, item, { number, onLeave }) {
  if (item.k === HEADING) return createHeading(item);
  const { content, refs } = render("guest-item");
  setCssVariables(refs.item, { "--rc": item.k === SONG ? SONG_COLOR : rhythmColor(item.r) });
  refs.number.textContent = `${number}.`;
  refs.title.textContent = item.t;
  setTextOrRemove(refs.details, [item.s, item.r].filter(Boolean).join(" · "));
  setTextOrRemove(refs.reminder, [writeFirstNames(item.who), item.txt].filter(Boolean).join(" / "));
  const showMine = (text) => {
    refs.mine.textContent = text && `📝 ${text}`;
  };
  showMine(getNote(concertId, item.id));
  mountNote(refs.note, concertId, item.id, showMine);
  // Le contenu n'est préparé qu'à la première ouverture : une setlist peut avoir trente titres.
  refs.item.addEventListener("toggle", () => {
    if (!refs.item.open) stopPlayback();
    else if (!refs.content.hasChildNodes()) fillContent(refs.content, item, onLeave);
  });
  return content;
}

function createHeading({ t: title, who, txt }) {
  const { content, refs } = render("guest-heading");
  refs.title.textContent = title;
  setTextOrRemove(refs.reminder, [writeFirstNames(who), txt].filter(Boolean).join(" / "));
  return content;
}

function fillContent(container, item, onLeave) {
  const { content, refs } = render("guest-item-content");
  refs.links.append(...(item.l || []).map(({ u: link, n: name }) => createLink(link, name)));
  if (!item.l) refs.links.remove();
  setTextOrRemove(refs.arrangement, item.nt);
  setTextOrRemove(refs.instruments, item.ins && `🎻 ${item.ins}`);
  if (!item.so) refs.song.remove();
  refs.song.addEventListener("click", () => openSong(prepareVisitedSong(item.so)));
  refs.tunes.append(...(item.tu || []).map((tune) => createTune(tune, onLeave)));
  container.append(content);
  if (!item.g) refs.sheet.remove();
  else {
    refs.sheet.append(createFreeSheet(item.g));
    fitSlantedCells(refs.sheet);
  }
}

function createLink(link, name) {
  const button = document.createElement("button");
  button.translate = false;
  button.textContent = `${getLinkIcon(link)} ${name || describeLink(link)?.site || link}`;
  button.addEventListener("click", () => openLink(link, name));
  return button;
}

function createTune(tune, onLeave) {
  const { content, refs } = render("guest-tune");
  refs.tune.append(createTuneDiscsButton(tune, { onLeave }));
  refs.title.textContent = displayTitle(tune.title);
  const keys = [tune.key, ...(tune.pk || [])].filter((key) => key && key !== "?");
  setTextOrRemove(
    refs.details,
    [tune.rhythm, [...new Set(keys)].join(" → ")].filter(Boolean).join(" · "),
  );
  if (!isFilledGrid(tune.grid)) refs.grid.remove();
  refs.grid.addEventListener("click", () => openGridOf(tune));
  if (!tune.abc) {
    refs.showScore.remove();
    refs.play.remove();
    refs.score.remove();
    return content;
  }
  refs.showScore.addEventListener("click", () => {
    refs.score.hidden = !refs.score.hidden;
    if (!refs.score.hasChildNodes()) renderPlayableScore(refs.score, tune.abc);
  });
  refs.play.dataset.l = refs.play.textContent;
  refs.play.addEventListener("click", () =>
    togglePlayback(refs.play, "■ Stop", () => playWrittenScore(tune.abc)),
  );
  return content;
}
