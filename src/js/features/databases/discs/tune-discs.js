/** Fenêtre « 💿 Discographie » d'un morceau : les disques où il est joué. */
import { openDialog, setTextOrRemove } from "../../../shared/dom.js";
import { displayTitle, findTune } from "../../../bridges/common.js";
import { createMessage, plural } from "../messages.js";
import { render } from "../templates.js";
import { findSessionId, loadSessionId } from "../tunes.js";
import { findTuneDiscs } from "./albums.js";

const THE_SESSION = "https://thesession.org/tunes";
const WEB_SEARCH = "https://www.google.com/search?q=";
const NOT_LINKED =
  "Ce morceau n’est pas relié à The Session (pas de base chargée, ou titre différent).";
const NO_DISCS =
  "Pas de discographie en mémoire. Dans Ajouter, touche « Mettre à jour The Session » (elle " +
  "charge aussi les disques), ou ouvre la page ci-dessous.";

export async function openTuneDiscs(tuneId) {
  const tune = findTune(tuneId);
  if (!tune) return;
  const searchPage = `${THE_SESSION}/search?q=${encodeURIComponent(tune.title)}`;
  if (!findSessionId(tune)) {
    window.open(searchPage, "_blank");
    return;
  }
  const { dialog, title, discs, link, close } = render("tune-discs").refs;
  title.textContent = `💿 Discographie : ${displayTitle(tune.title)}`;
  close.addEventListener("click", openDialog(dialog));
  const sessionId = await loadSessionId(tune);
  link.href = sessionId ? `${THE_SESSION}/${sessionId}` : searchPage;
  discs.replaceChildren(...(await createList(sessionId)));
}

async function createList(sessionId) {
  if (!sessionId) return [createMessage(NOT_LINKED)];
  const found = await findTuneDiscs(sessionId);
  if (!found) return [createMessage(NO_DISCS)];
  const compare = (a, b) => a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title);
  const count = `${found.length} ${plural("enregistrement", found.length)} sur The Session`;
  return [createMessage(count), ...found.sort(compare).map(createDisc)];
}

function createDisc({ artist, title, number }) {
  const { card, ...refs } = render("tune-disc").refs;
  refs.title.textContent = title || "?";
  refs.artist.textContent = artist;
  setTextOrRemove(refs.track, number && `· piste ${number}`);
  refs.link.href = WEB_SEARCH + encodeURIComponent(`${artist} ${title}`.trim());
  return card;
}
