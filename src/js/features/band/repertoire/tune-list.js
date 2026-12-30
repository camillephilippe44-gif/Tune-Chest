/** Morceaux du groupe dans son répertoire (title-list.js). */
import { getFirstName } from "../first-names.js";
import { setCssVariables, setTextOrRemove } from "../../../shared/dom.js";
import { playTunes } from "../../../bridges/common.js";
import { copyToOwnTunes, editTuneGrid, viewTuneGrid } from "../../../bridges/band.js";
import { createTuneDiscsButton } from "../../../bridges/discography.js";
import { mountTunePanel } from "../../../shared/tune-panel/tune-panel.js";
import { isGridFilled } from "../../../bridges/songs.js";
import { getRhythmColor, togglePlayback } from "../../../bridges/tune.js";
import { getKeyLabel } from "../../../shared/music/tune-keys.js";
import { removeWrittenChords } from "../../../shared/music/written-chords.js";
import { moveToBin, TUNE } from "../bin.js";
import { render } from "../templates.js";
import { openPicker, TUNES } from "./picker.js";
import { isTuneInReserve } from "./reserve.js";
import { detachTune, UNKNOWN } from "./sets.js";
import { listKeyLabels, NO_GRID } from "./title-filters.js";
import { TUNES as TUNE_KIND } from "./title-order.js";

const NO_TUNE =
  "Aucun morceau. Ajoute ceux que joue le groupe, " +
  "depuis ta collection ou celle des autres membres.";

export const TUNE_PART = {
  emptyMessage: NO_TUNE,
  listActions: (band, { refresh }) => [
    {
      label: "🎵 Ajouter des morceaux",
      action: () => openPicker(band, { kind: TUNES, onClose: refresh }),
    },
  ],
  listTitles: (band, { refresh }) =>
    band.rt.map((tune) => ({
      kind: TUNE_KIND,
      isInReserve: isTuneInReserve(band, tune),
      title: tune.title,
      text: `${tune.title} ${tune.comp || ""}`,
      rhythm: tune.rhythm || UNKNOWN,
      rhythms: tune.rhythm && tune.rhythm !== UNKNOWN ? [tune.rhythm] : [],
      keys: listKeyLabels(getKeyLabel(tune)),
      singers: [],
      missing: isGridFilled(tune.grid) ? [] : [NO_GRID],
      createCard: () => createCard(band, tune, refresh),
    })),
};

function createCard(band, tune, refresh) {
  const { refs: parts } = render("band-tune");
  setCssVariables(parts.card, { "--rc": getRhythmColor(tune.rhythm) });
  parts.title.textContent = tune.title;
  if (tune.comp) parts.composer.textContent = `(${tune.comp})`;
  else parts.composer.parentElement.remove();
  setTextOrRemove(parts.details, describeTune(tune) || "\u00a0");
  if (tune.abc) parts.noScore.remove();
  else for (const button of [parts.play, parts.score]) button.remove();

  parts.play.addEventListener("click", () => {
    togglePlayback(parts.play, "■", () => playTunes([removeWrittenChords(tune.abc)]));
  });
  parts.grid.classList.toggle("sgok", isGridFilled(tune.grid));
  parts.grid.addEventListener("click", () => {
    if (isGridFilled(tune.grid)) viewTuneGrid(tune.id);
    else editTuneGrid(tune.id);
  });
  parts.copy.addEventListener("click", () => copyToOwnTunes(tune, band.name));
  parts.remove.addEventListener("click", () => {
    detachTune(band, tune);
    moveToBin(band, TUNE, tune);
    refresh();
  });
  parts.card.append(createTuneDiscsButton(tune));
  mountTunePanel({
    triggers: tune.abc ? [parts.text, parts.score] : [parts.text],
    anchor: parts.line,
    key: tune.id,
    tuneId: tune.id,
    onChange: refresh,
  });
  return parts.card;
}

const describeTune = (tune) =>
  [
    tune.rhythm !== UNKNOWN && tune.rhythm,
    getKeyLabel(tune),
    tune.by && `ajouté par ${getFirstName(tune.by)}`,
  ]
    .filter(Boolean)
    .join(" · ");
