/** Morceaux du répertoire du groupe. */
import { setCssVariables, setTextOrRemove } from "../../../shared/dom.js";
import { normalizeTitle, playTunes } from "../../../bridges/common.js";
import { copyToOwnTunes, editTuneGrid, viewTuneGrid } from "../../../bridges/band.js";
import { createTuneDiscsButton } from "../../../bridges/discography.js";
import { openFullScore } from "../../../bridges/sharing.js";
import { isGridFilled } from "../../../bridges/songs.js";
import { getRhythmColor, togglePlayback } from "../../../bridges/tune.js";
import { getKeyLabel } from "../../../shared/music/tune-keys.js";
import { removeWrittenChords } from "../../../shared/music/written-chords.js";
import { moveToBin, TUNE } from "../bin.js";
import { createMessage, render } from "../templates.js";
import { openPicker, TUNES } from "./picker.js";
import { detachTune, UNKNOWN } from "./sets.js";

const MIN_TUNES_TO_SEARCH = 8;
const NO_TUNE =
  "Aucun morceau. Ajoute ceux que joue le groupe, " +
  "depuis ta collection ou celle des autres membres.";

export function createTuneList(band, refresh) {
  const { content, refs } = render("tune-list");
  refs.add.addEventListener("click", () => openPicker(band, { kind: TUNES, onClose: refresh }));
  const tunes = [...band.rt].sort((a, b) => a.title.localeCompare(b.title));
  const cards = tunes.map((tune) => ({ tune, ...createCard(tune) }));
  if (tunes.length < MIN_TUNES_TO_SEARCH) refs.search.remove();
  refs.search.addEventListener("input", () => {
    const text = normalizeTitle(refs.search.value);
    for (const { tune, card } of cards) {
      card.hidden = Boolean(text) && !normalizeTitle(tune.title).includes(text);
    }
  });
  const shown = cards.length ? cards.map(({ card }) => card) : [createMessage(NO_TUNE)];
  refs.tunes.replaceWith(...shown);
  return content;

  function createCard(tune) {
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
    parts.score.addEventListener("click", () => openFullScore(tune.id));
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
    return parts;
  }
}

const describeTune = (tune) =>
  [tune.rhythm !== UNKNOWN && tune.rhythm, getKeyLabel(tune), tune.by && `ajouté par ${tune.by}`]
    .filter(Boolean)
    .join(" · ");
