/** Fenêtre « 🔀 Versions » : toutes les versions d'un morceau sur The Session. */
import { openDialog, setTextOrRemove } from "../../../shared/dom.js";
import { getNotes } from "../../../shared/catalog-tunes.js";
import {
  getOpeningBars,
  hasGrid,
  parseTune,
  renderPlayableScore,
  renderPreview,
  togglePlayback,
} from "../../../bridges/tune.js";
import {
  confirmAction,
  countPartsAndBars,
  displayTitle,
  findTune,
  getActiveTab,
  notify,
  openTab,
  playTunes,
  refreshNavigation,
  saveData,
  stopPlayback,
  toast,
} from "../../../bridges/common.js";
import { describeAgreement, describeLength, getUsualLength } from "./usual-version.js";
import { createMessage, plural } from "../messages.js";
import { render } from "../templates.js";
import { isOldFormat } from "../the-session/update.js";
import { loadSessionId, loadSessionTunes, THE_SESSION as SESSION_SOURCE } from "../tunes.js";

const THE_SESSION = "https://thesession.org/tunes";
const NOT_LINKED =
  "Ce morceau n’est pas relié à The Session (base non chargée, ou titre différent). Charge la " +
  "base dans « Ajouter un morceau », ou importe-le depuis la recherche pour le relier.";
const OLD_DATABASE =
  "Pour voir les autres versions, mets la base à jour une fois dans « Ajouter un morceau ».";

export async function openSessionVersions(tuneId) {
  const tune = findTune(tuneId);
  if (!tune) return;
  const { dialog, title, versions, link, close: closeButton } = render("session-versions").refs;
  title.textContent = `🔀 Versions : ${displayTitle(tune.title)}`;
  const close = openDialog(dialog, stopPlayback);
  closeButton.addEventListener("click", close);

  const sessionId = await loadSessionId(tune);
  const record = (await loadSessionTunes()).get(String(sessionId));
  if (!record) {
    versions.replaceChildren(createMessage(NOT_LINKED));
    link.textContent = "Chercher sur The Session ↗";
    link.href = `${THE_SESSION}/search?q=${encodeURIComponent(tune.title)}`;
    return;
  }
  link.textContent = "Ouvrir sur The Session ↗";
  link.href = `${THE_SESSION}/${sessionId}`;
  const list = [record, ...(record.alts || [])];
  const usual = getUsualLength(record);
  const cards = list.map(({ abc, key }, index) =>
    createVersion({ abc, key, number: index + 1, usual }, tune, async () => {
      if (await applyVersion(tune, { abc, number: index + 1, sessionId })) close();
    }),
  );
  const intro = [createMessage(describe(list.length))];
  const agreement = usual && describeAgreement(usual);
  if (agreement) intro.push(createMessage(`✓ Durée la plus fréquente : ${agreement}.`));
  if (!record.alts && isOldFormat()) intro.unshift(createMessage(OLD_DATABASE));
  versions.replaceChildren(...intro, ...cards.map(({ card }) => card));
  for (const { drawScore } of cards) drawScore();
}

const describe = (count) =>
  `${count} ${plural("version", count)} sur The Session. « Utiliser » remplace la partition de ton ` +
  "morceau (titre, notes, répertoires, niveau… sont conservés).";

function createVersion({ abc, key, number, usual }, tune, onUse) {
  const { card, ...refs } = render("session-version").refs;
  let isOpen = false;
  refs.number.textContent = `version ${number}`;
  refs.key.textContent = key;
  fillLength(refs.length, abc, usual);
  const isCurrent = getNotes(abc) === getNotes(tune.abc);
  (isCurrent ? refs.use : refs.current).remove();
  refs.use.addEventListener("click", onUse);
  refs.play.addEventListener("click", () => togglePlayback(refs.play, "■", () => playTunes([abc])));
  const drawScore = () => {
    refs.preview.textContent = isOpen ? "▴" : "👁";
    refs.score.classList.toggle("clickable-score", isOpen);
    try {
      if (isOpen) renderPlayableScore(refs.score, abc);
      else renderPreview(refs.score, getOpeningBars(abc));
    } catch (error) {
      console.warn("Partition illisible", error);
    }
  };
  const toggle = () => {
    isOpen = !isOpen;
    stopPlayback();
    drawScore();
  };
  refs.preview.addEventListener("click", toggle);
  // Partition ouverte : toucher une note la joue. Le bouton « ABC » garde son rôle.
  refs.score.addEventListener("click", ({ target }) => {
    if (!isOpen && !target.closest(".abcsw")) toggle();
  });
  return { card, drawScore };
}

/** « 32 mes. · 2 parties », et ✓ si c'est la durée de la plupart des versions. */
function fillLength(tag, abc, usual) {
  const { bars, parts } = countPartsAndBars(abc);
  const isUsual = usual && usual.count > 1 && usual.bars === bars;
  setTextOrRemove(tag, bars && `${isUsual ? "✓ " : ""}${describeLength({ bars, parts })}`);
}

/** Rend `true` si la partition a été remplacée. */
async function applyVersion(tune, { abc, number, sessionId }) {
  const question = `Remplacer la partition de « ${tune.title} » par la version ${number} ?`;
  if (!(await confirmAction(`${question} Ta partition actuelle sera perdue.`))) return false;
  const version = parseTune(abc);
  if (!version) {
    notify("ABC invalide.");
    return false;
  }
  const hadGrid = hasGrid(tune);
  const { key, parts, bars, rhythm, grid } = version;
  Object.assign(tune, { abc: version.abc, key, parts, bars, src: SESSION_SOURCE, tsid: sessionId });
  // Elle décrivait les notes remplacées.
  delete tune.vs;
  if (rhythm && rhythm !== "?") tune.rhythm = rhythm;
  if (!hadGrid && grid) tune.grid = grid;
  saveData();
  refreshNavigation();
  openTab(getActiveTab());
  const advice = hadGrid ? " · vérifie ta grille d’accords" : "";
  toast(`Version ${number} appliquée`, tune.title + advice);
  return true;
}
