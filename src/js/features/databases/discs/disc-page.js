/** Un disque ouvert : ses pistes, leurs morceaux, et l'import. */
import { setTextOrRemove } from "../../../shared/dom.js";
import { displayTitle, notify, openTab, toast, toastWarning } from "../../../bridges/common.js";
import { plural } from "../messages.js";
import { createCardDrawer, drawScores } from "../results/list.js";
import { render } from "../templates.js";
import { updateDiscs } from "../the-session/update.js";
import { groupTracks, nameTrackSet } from "./albums.js";
import { createCover } from "./covers.js";
import { importDisc } from "./import-disc.js";
import { createImportForm } from "./import-form.js";

const COVER_SIZE = 110;

/** Rend `{ content, afterShown }` ; `afterShown()` dessine les partitions, une fois à l'écran. */
export function createDiscPage(album, { hasOrder, sessionTunes, onClose }) {
  const { content, refs } = render("disc-page");
  const { artist, title, tracks } = album;
  if (hasOrder) refs.orderHint.remove();
  refs.update.addEventListener("click", () => updateOrder(refs.update));
  refs.back.addEventListener("click", onClose);
  refs.header.prepend(createCover(album, COVER_SIZE));
  refs.title.textContent = title || "?";
  refs.detail.textContent = `${artist} · ${tracks.length} ${plural("morceau", tracks.length)}`;
  refs.importAll.addEventListener("click", () => {
    if (refs.importForm.hasChildNodes()) refs.importForm.replaceChildren();
    else refs.importForm.append(createImportForm(album, sessionTunes));
  });

  const drawer = createCardDrawer(drawTracks);
  function drawTracks() {
    const cards = [];
    const sections = [...groupTracks(tracks)].map(([number, tunes]) =>
      createTrack({ number, tunes }, { album, sessionTunes, drawer, cards }),
    );
    refs.tracks.replaceChildren(...sections);
    drawScores(cards);
  }
  return { content, afterShown: drawTracks };
}

/** Ajoute à `cards` les cartes dont la partition reste à dessiner. */
function createTrack({ number, tunes }, { album, sessionTunes, drawer, cards }) {
  const { track, ...refs } = render("disc-track").refs;
  refs.name.textContent = number ? `Piste ${number}` : "Piste ?";
  const isSet = tunes.length > 1;
  setTextOrRemove(refs.count, isSet && `· ${tunes.length} morceaux`);
  if (!isSet || !number) refs.importSet.remove();
  refs.importSet.addEventListener("click", () => {
    importTrack(refs.importSet, album, number, sessionTunes);
  });
  for (const tune of tunes) {
    const record = sessionTunes.get(String(tune.tuneId));
    if (!record) {
      track.append(createUnknownTune(tune));
      continue;
    }
    const tuneCards = drawer.createCards([{ ...record, k: `${record.k}|${number}` }]);
    track.append(...tuneCards.map(({ card }) => card));
    cards.push(...tuneCards);
  }
  return track;
}

function createUnknownTune({ tuneId, name }) {
  const { card, title, link } = render("unknown-tune").refs;
  title.textContent = displayTitle(name || "Piste sans nom");
  if (/^\d+$/.test(String(tuneId))) link.href = `https://thesession.org/tunes/${tuneId}`;
  else link.remove();
  return card;
}

function importTrack(button, album, number, sessionTunes) {
  const options = { onlyTrack: number, withSets: true };
  const { added, known, sets } = importDisc(album, sessionTunes, options);
  if (!added && !known) {
    toastWarning("Rien à importer", "Pas de partition pour cette piste");
    return;
  }
  button.textContent = "✅ Importée";
  button.disabled = true;
  const details = [nameTrackSet(album, number)];
  if (added) details.push(`${added} ${plural("nouveau", added)} ${plural("morceau", added)}`);
  if (known) details.push(`${known} déjà là`);
  toast(sets ? "📑 Suite importée" : "Suite déjà présente", details.join(" · "));
}

async function updateOrder(button) {
  button.disabled = true;
  button.textContent = "⏳ Téléchargement…";
  try {
    await updateDiscs();
    toast("💿 Discographie à jour", "Ordre des morceaux récupéré");
    if (button.isConnected) openTab("disco");
  } catch (error) {
    button.disabled = false;
    button.textContent = "🔄 Réessayer";
    notify(`Mise à jour impossible : ${error.message || error}`);
  }
}
