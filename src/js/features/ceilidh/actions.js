/** Boutons communs à un programme entier et à un seul set : remplir, écouter, montrer, exporter. */
import { confirmAction, notify, saveData } from "../../bridges/common.js";
import { openActionSheet } from "../../bridges/sets.js";
import { SHARE_DETAIL, SHARE_LABEL } from "../../shared/print/export-labels.js";
import { exportProgram } from "./export/export.js";
import { playLikeCeilidh, practisePart } from "./practice.js";
import { openGridChecks } from "./grid-check-dialog.js";
import { listScoresAtTempo } from "./figure-speed.js";
import { openFullScreen } from "./live/full-screen.js";
import { listGroupTunes } from "./model/group-repertoires.js";
import { listGridChecks } from "./model/grid-check.js";
import { refillFigures } from "./model/fill-program.js";
import { countCeilidhTunes, listFigures, listFigureTunes, listScores } from "./model/programs.js";
import { playBeginnings, playScores } from "./play-scores.js";
import { openKnown } from "./known/dialog.js";
import { replaceInFigure } from "./locate.js";
import { reportWhenDone } from "./review/send.js";
import { shareProgram } from "./share.js";
import { getOpenProgram, state } from "./state.js";
import { render } from "./templates.js";

/** `part` : le programme, ou `{ name, sets: [set] }` pour un seul set. */
export function createActions(part, { filledMessage, redraw, onIncludeOthers = () => {} }) {
  const { content, refs } = render("actions");
  refs.includeOthers.checked = state.includesOthers;
  if (hasGroupTunes()) refs.includeLabel.textContent = "Inclure aussi mon répertoire";
  refs.includeOthers.addEventListener("change", () => {
    state.includesOthers = refs.includeOthers.checked;
    onIncludeOthers();
  });
  refs.fill.addEventListener("click", () => askToRefill(listFigures(part), filledMessage, redraw));
  refs.play.addEventListener("click", () => playSets(refs.play, part.sets));
  refs.beginnings.addEventListener("click", () =>
    playBeginnings(refs.beginnings, listFigures(part).flatMap(listFigureTunes)),
  );
  refs.fullScreen.addEventListener("click", () => openFullScreen(part, redraw));
  refs.practise.addEventListener("click", () => openPractice(part, redraw));
  refs.export.addEventListener("click", () => openExport(part));
  refs.known.hidden = !listFigures(part).some(({ items }) => items.length);
  refs.known.addEventListener("click", () => askWhatIsKnown(part, redraw));
  const checkCount = listGridChecks(part).length;
  refs.gridChecks.hidden = !checkCount;
  refs.gridChecks.textContent = `🎸 Grilles à vérifier (${checkCount})`;
  refs.gridChecks.addEventListener("click", () => openGridChecks(part, redraw));
  return content;
}

/** « Je connais ? », sur un programme ou un seul set. */
export const askWhatIsKnown = (part, redraw) =>
  openKnown(part, {
    onReplace: (line) => replaceInFigure(line, redraw),
    onClose: () => reportWhenDone(getOpenProgram(), redraw),
  });

/** Un set d'un trait, comme au céilí, ou les morceaux un par un. */
function openPractice(part, redraw) {
  const sets = part.sets.filter((set) => listScores(set.figs).length);
  if (!sets.length) {
    notify("Aucun morceau à réviser pour l’instant : remplis d’abord les figures.");
    return;
  }
  const isAlone = part.sets.length === 1;
  openActionSheet("🔁 Réviser", [
    {
      label: "Morceau par morceau",
      detail: "Partition, grilles et enregistrement de chaque titre",
      action: () => practisePart(getOpenProgram(), part, { onClose: redraw }),
    },
    ...sets.map((set) => ({
      label: isAlone ? "💃 Comme au céilí" : `💃 ${set.name}`,
      detail: "D’un trait : chaque morceau le bon nombre de fois, au tempo de sa figure",
      action: () => playLikeCeilidh(set, redraw),
    })),
  ]);
}

const openExport = (part) =>
  openActionSheet(`📤 ${part.name}`, [
    {
      label: "🌐 Page interactive",
      detail: "À garder ou à envoyer : elle s’ouvre et se joue sans l’appli",
      action: () => exportProgram(part),
    },
    { label: SHARE_LABEL, detail: SHARE_DETAIL, action: () => shareProgram(part) },
  ]);

function refill(figures, filledMessage, redraw) {
  const badCount = refillFigures(figures, getOpenProgram(), state.includesOthers);
  saveData();
  redraw();
  const plural = badCount > 1 ? "s" : "";
  notify(
    badCount ? `${badCount} figure${plural} sans combinaison exacte (voir ⚠).` : filledMessage,
  );
}

/** Tout remplir efface ce qui a été choisi : on demande d'abord. */
async function askToRefill(figures, filledMessage, redraw) {
  const question = "Remplacer les morceaux déjà choisis par d’autres, au hasard ?";
  const hasTunes = figures.some(({ items }) => items.length);
  if (!hasTunes || (await confirmAction(question))) refill(figures, filledMessage, redraw);
}

/** Chaque morceau une fois, au tempo de sa figure. */
export function playSets(button, sets) {
  const { scores, speeds } = listScoresAtTempo(sets);
  playScores(button, scores, { speeds });
}
/** Le groupe du programme ouvert a son répertoire : les figures se remplissent avec lui. */
const hasGroupTunes = () => listGroupTunes(getOpenProgram()).length > 0;

/** « · aucun morceau tagué Céilí… », ou rien. */
export const describeMissingTags = () =>
  countCeilidhTunes() || hasGroupTunes()
    ? ""
    : " · aucun morceau tagué Céilí : tous tes morceaux du bon rythme sont utilisés";

/** Champ du nom ; un nom vide est refusé. */
export function bindName(input, named) {
  input.value = named.name;
  input.addEventListener("change", () => {
    named.name = input.value.trim() || named.name;
    saveData();
  });
}
