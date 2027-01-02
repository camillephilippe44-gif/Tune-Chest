/** Boutons communs à un programme entier et à un seul set : remplir, écouter, montrer, exporter. */
import { confirmAction, notify, saveData } from "../../bridges/common.js";
import { openActionSheet } from "../../bridges/sets.js";
import { SHARE_DETAIL, SHARE_LABEL } from "../../shared/print/export-labels.js";
import { exportProgram } from "./export/export.js";
import { practisePart } from "./practice.js";
import { openFullScreen } from "./live/full-screen.js";
import { listGroupTunes } from "./model/group-repertoires.js";
import { refillFigures } from "./model/fill-program.js";
import { countCeilidhTunes, listFigures, listFigureTunes, listScores } from "./model/programs.js";
import { playBeginnings, playScores } from "./play-scores.js";
import { openKnown } from "./known/dialog.js";
import { replaceInFigure } from "./locate.js";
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
  refs.play.addEventListener("click", () => playFigures(refs.play, listFigures(part)));
  refs.beginnings.addEventListener("click", () =>
    playBeginnings(refs.beginnings, listFigures(part).flatMap(listFigureTunes)),
  );
  refs.fullScreen.addEventListener("click", () => openFullScreen(part, redraw));
  refs.practise.addEventListener("click", () => {
    if (!practisePart(getOpenProgram(), part, { onClose: redraw })) {
      notify("Aucun morceau à réviser pour l’instant : remplis d’abord les figures.");
    }
  });
  refs.export.addEventListener("click", () => openExport(part));
  refs.known.hidden = !listFigures(part).some(({ items }) => items.length);
  refs.known.addEventListener("click", () =>
    openKnown(part, { onReplace: (line) => replaceInFigure(line, redraw), onClose: () => {} }),
  );
  return content;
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

export function playFigures(button, figures) {
  playScores(button, listScores(figures));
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
