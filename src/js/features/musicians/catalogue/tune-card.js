/** Carte d'un morceau dans le catalogue d'un musicien. */
import { setCssVariables, setTextOrRemove } from "../../../shared/dom.js";
import { displayTitle, levelSymbol, playTunes, stopPlayback } from "../../../shared/legacy.js";
import { describeMusician } from "../../../shared/legacy-messages.js";
import {
  createValidatedBadge,
  getLevelName,
  getWrittenAbc,
  openGridOf,
} from "../../../shared/legacy-musicians.js";
import { getRhythmColor, hasGrid, togglePlayback } from "../../../shared/legacy-tune.js";
import { getKeyLabel } from "../../../shared/music/tune-keys.js";
import { importTunes } from "../importing/import-tunes.js";
import { visit } from "../state.js";
import { render } from "../templates.js";
import { createOpenTune } from "./open-tune.js";
import { findOwnTune } from "./own-tunes.js";
import { registerPreview } from "./previews.js";
import { isSelecting, makeSelectable } from "./selection.js";

export function createTuneCard(tune, context) {
  const { card, ...refs } = render("musician-tune").refs;
  const ownTune = findOwnTune(context.ownTunes, tune);
  const isOpen = visit.openTuneId === tune.id;
  setCssVariables(card, { "--rc": getRhythmColor(tune.rhythm) });
  fillTitle(refs.title, tune);
  setTextOrRemove(refs.composerName, tune.comp && `(${tune.comp})`);
  if (!tune.comp) refs.composer.remove();
  fillDetails(refs, tune, ownTune);
  if (isSelecting()) showCheckBox(card, refs, tune);
  else fillButtons(refs, { tune, ownTune, isOpen }, context);

  if (tune.abc && !isOpen) {
    registerPreview(refs.preview, tune);
    if (!isSelecting()) refs.preview.addEventListener("click", toggleFromPreview);
  } else {
    refs.preview.remove();
  }
  if (isOpen) card.append(createOpenTune(tune, ownTune, context));
  return card;

  /** Les boutons qu'abcjs ajoute à la partition gardent leur propre rôle. */
  function toggleFromPreview({ target }) {
    if (!target.closest(".abcsw")) toggleOpen(tune, context);
  }
}

function toggleOpen({ id }, { drawList }) {
  stopPlayback();
  visit.openTuneId = visit.openTuneId === id ? null : id;
  drawList();
}

function fillTitle(title, tune) {
  title.append(`${displayTitle(tune.title)} `);
  if (tune.fin) title.append(createValidatedBadge(), " ");
  if (!(tune.lvl > 0)) return;
  const { level } = render("musician-level").refs;
  level.textContent = levelSymbol(tune.lvl);
  level.title = getLevelName(tune.lvl) || "";
  title.append(level);
}

/** « reel · D maj · 32 mes. · ✓ chez toi ♪♪ » */
function fillDetails(refs, tune, ownTune) {
  const details = [tune.rhythm || "?", getKeyLabel(tune), tune.bars && `${tune.bars} mes.`];
  const text = details.filter(Boolean).join(" · ");
  refs.details.prepend(ownTune ? `${text} · ` : text);
  setTextOrRemove(refs.owned, ownTune && describeOwned(ownTune));
}

function describeOwned({ learn, lvl: level }) {
  if (learn) return "📚 à apprendre chez toi";
  return `✓ chez toi${level > 0 ? ` ${levelSymbol(level)}` : ""}`;
}

function showCheckBox(card, refs, tune) {
  for (const button of [refs.play, refs.grid, refs.open, refs.add]) button.remove();
  card.classList.add("is-selectable");
  makeSelectable(card, tune, (isChecked) => {
    card.classList.toggle("is-checked", isChecked);
    refs.check.textContent = isChecked ? "☑" : "☐";
  });
}

function fillButtons(refs, { tune, ownTune, isOpen }, context) {
  refs.check.remove();
  refs.play.disabled = !tune.abc;
  refs.play.addEventListener("click", () => {
    togglePlayback(refs.play, "■", () => playTunes([getWrittenAbc(tune)]));
  });
  if (!hasGrid(tune)) refs.grid.remove();
  refs.grid.addEventListener("click", () => openGridOf(tune));
  refs.open.textContent = isOpen ? "▴" : "👁";
  refs.open.classList.toggle("p", isOpen);
  for (const element of [refs.open, refs.face]) {
    element.addEventListener("click", () => toggleOpen(tune, context));
  }
  if (ownTune) refs.add.remove();
  refs.add.disabled = !tune.abc;
  refs.add.addEventListener("click", () => {
    const { user_id: userId, pseudo } = context.musician;
    importTunes([tune], [], describeMusician(userId, pseudo));
  });
}
