/** Carte d'un morceau dans Mes morceaux et À apprendre, repliée ou ouverte. */
import { setCssVariables, setTextOrRemove } from "../../shared/dom.js";
import { getActiveTab, stopPlayback } from "../../bridges/common.js";
import { isWideLayout } from "../../bridges/catalog.js";
import { createTuneDiscs } from "../../bridges/discography.js";
import { getRhythmColor, playPreview, togglePlayback } from "../../bridges/tune.js";
import { createActions } from "./actions.js";
import { closePanel, isSectionOpen } from "./card-state.js";
import { createDraftPanel } from "./draft.js";
import { createEditSection } from "./edit-section.js";
import { createInfoSection } from "./info-section.js";
import { createLearningPanel } from "./learning.js";
import { createLinksSection } from "./links-section.js";
import { redrawList } from "./redraw.js";
import { createMissingScore, createScorePanel } from "./score-panel.js";
import { createSetLine } from "./sets-of-tune.js";
import { render } from "./templates.js";
import { createTuneHead } from "./tune-head.js";
import { isOnFace } from "./tune-row.js";
import { getSource, isForeign } from "./source.js";
import { createSourceLine } from "./source/source-line.js";
import { createVersionButtons, createVersionsSection } from "./versions.js";
import { getOpenTuneId, setOpenTuneId } from "./state.js";

export const isTuneOpen = (tune) => String(tune.id) === String(getOpenTuneId());

/** Carte repliée. `isSelected` : son morceau est ouvert à côté, sur grand écran. */
export function createClosedCard(tune, { isSelected = false } = {}) {
  const refs = createCard(tune, { isOpen: false });
  refs.card.classList.toggle("wsel", isSelected);
  if (tune.abc) refs.preview.dataset.p4 = tune.id;
  else refs.preview.remove();
  if (tune.note) refs.noteText.textContent = tune.note;
  else refs.note.remove();
  refs.card.addEventListener("click", ({ target }) => {
    if (isOnFace(target) && !isSelected) toggleOpen(tune);
  });
  return refs.card;
}

export function createOpenCard(tune) {
  const { card, preview, note } = createCard(tune, { isOpen: true });
  preview.remove();
  note.remove();
  card.classList.add("op");
  card.append(...(isForeign(tune) ? createForeignBody(tune, card) : createOwnBody(tune, card)));
  card.addEventListener("click", ({ target }) => {
    if (target.closest(".tcx") && !isWideLayout()) toggleOpen(tune);
  });
  return card;
}

const createScore = (tune) => (tune.abc ? createScorePanel(tune) : createMissingScore(tune));

const createOwnBody = (tune, card) => [
  createSetLine(tune),
  createVersionButtons(tune),
  createScore(tune),
  createSourceLine(tune),
  createDraftPanel(tune, card),
  createLearningPanel(tune),
  createActions(tune, card),
  ...createSections(tune, card),
];
const createForeignBody = (tune, card) =>
  [
    createScore(tune),
    createActions(tune, card),
    isSectionOpen("discs", tune) && createTuneDiscs(tune),
  ].filter(Boolean);

function createSections(tune, card) {
  const isInfoOpen = isSectionOpen("info", tune);
  return [
    isSectionOpen("links", tune) && createLinksSection(tune),
    isSectionOpen("discs", tune) && createTuneDiscs(tune),
    isSectionOpen("versions", tune) && createVersionsSection(tune),
    isInfoOpen && createInfoSection(tune),
    (isInfoOpen || isSectionOpen("edit", tune)) && createEditSection(tune, card),
  ].filter(Boolean);
}

function createCard(tune, { isOpen }) {
  const { refs } = render("tune-card");
  refs.card.dataset.id = tune.id;
  setCssVariables(refs.card, { "--rc": getRhythmColor(tune.rhythm) });

  const { content, play } = createTuneHead(tune, {
    after: createOpenButton(tune, isOpen),
    showsLearning: getActiveTab() !== "learn",
  });
  play?.addEventListener("click", () => togglePlayback(play, "■", () => playPreview(tune)));
  refs.card.prepend(content);
  setTextOrRemove(refs.remark, getSource()?.describe?.(tune));
  return refs;
}

function createOpenButton(tune, isOpen) {
  const { button } = render("open-button").refs;
  button.textContent = isOpen ? "▴" : "👁";
  button.classList.toggle("p", isOpen);
  button.setAttribute("aria-label", isOpen ? "Refermer" : "Ouvrir le morceau");
  button.addEventListener("click", () => toggleOpen(tune));
  return button;
}

function toggleOpen(tune) {
  setOpenTuneId(isTuneOpen(tune) ? null : String(tune.id));
  closePanel("set");
  stopPlayback();
  redrawList();
}
