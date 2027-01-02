/** Fenêtre « ＋ Ajouter » du répertoire Céilí : depuis Mes morceaux, ou depuis les bases. */
import { openDialog } from "../../shared/dom.js";
import { isCeilidhTune, listCeilidhTunes } from "../../shared/ceilidh-tunes.js";
import { mountTuneChoice } from "../../bridges/band.js";
import { displayTitle, getTunes, saveData, stopPlayback, toast } from "../../bridges/common.js";
import { playScores } from "./play-scores.js";
import { createWatch, mountOpening } from "../../shared/score-view/tune-opening.js";
import { chooseByEar } from "../../bridges/search.js";
import { matchesQuery } from "../../bridges/tune.js";
import { describeTune } from "./figure-card.js";
import { storeFound } from "./found-tune.js";
import { isSameTune } from "./model/repeats.js";
import { render } from "./templates.js";

const MAX_OWN = 30;
const TYPING_DELAY_MS = 250;

export function openAddTunes(onClose) {
  const { refs } = render("add-tunes");
  const close = openDialog(refs.dialog, () => {
    stopPlayback();
    onClose();
  });
  refs.close.addEventListener("click", close);
  const addAndRedraw = (tune) => {
    addFound(tune);
    drawOwn();
  };
  const searchDatabases = mountTuneChoice(refs.databases, addAndRedraw);
  refs.listen.addEventListener("click", () => chooseByEar(addAndRedraw));
  const watch = createWatch();
  let timer = null;
  refs.search.addEventListener("input", () => {
    drawOwn();
    clearTimeout(timer);
    timer = setTimeout(() => {
      refs.elsewhere.hidden = !refs.search.value.trim();
      searchDatabases(refs.search.value);
    }, TYPING_DELAY_MS);
  });
  drawOwn();

  function drawOwn() {
    const query = refs.search.value.trim();
    const found = getTunes()
      .filter((tune) => !isCeilidhTune(tune) && !tune.draft)
      .filter(({ title }) => !query || matchesQuery(title, query))
      .sort((a, b) => a.title.localeCompare(b.title));
    refs.ownTitle.hidden = !found.length;
    refs.own.replaceChildren(...found.slice(0, MAX_OWN).map(createOwnRow));
  }

  function createOwnRow(tune) {
    const { content, refs: row } = render("picker-tune");
    row.title.textContent = displayTitle(tune.title);
    row.details.textContent = `${tune.rhythm} · ${describeTune(tune)}`;
    if (tune.abc) mountOpening({ ...row, holder: row.extras }, tune, watch);
    else for (const part of [row.play, row.extras]) part.remove();
    row.play.addEventListener("click", () => playScores(row.play, [tune.abc]));
    row.add.textContent = "＋";
    row.add.ariaLabel = "Ajouter";
    row.add.addEventListener("click", () => {
      tune.kl = true;
      saveData();
      drawOwn();
    });
    return content;
  }
}

/** Le même morceau est peut-être déjà dans Mes morceaux : il y est coché, sans copie. */
function addFound(tune) {
  const title = displayTitle(tune.title);
  if (listCeilidhTunes().some((other) => isSameTune(other, tune))) {
    toast("Déjà dans le répertoire Céilí", title);
    return;
  }
  storeFound(tune);
  saveData();
  toast("Ajouté au répertoire Céilí", title);
}
