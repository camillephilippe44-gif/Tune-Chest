/** « En commun » : morceaux que les musiciens du groupe connaissent déjà. */
import { getFirstName } from "../first-names.js";
import { getKeyLabel } from "../../../shared/music/tune-keys.js";
import { setCssVariables } from "../../../shared/dom.js";
import { describeError, normalizeTitle, saveData, translate } from "../../../bridges/common.js";
import { getTuneKey } from "../../../bridges/band.js";
import { getRhythmColor } from "../../../bridges/tune.js";
import { updateView, view } from "../store.js";
import { createMessage, render } from "../templates.js";
import { getOwnCatalog, loadCatalogs } from "./catalogs.js";
import { findCommonTunes } from "./common.js";
import { addBandTune, UNKNOWN } from "./sets.js";

const ME = "me";
const AT_LEAST_TWO = 2;
const MAX_SHOWN = 300;
const INVITE_FIRST =
  "Invite d’abord les musiciens du groupe : on comparera ensuite vos collections.";

export function createCommonTunes(band) {
  const { content, refs } = render("common-tunes");
  const { screen } = refs;
  if (band.sh) load();
  else screen.append(createMessage(INVITE_FIRST));
  return content;

  async function load() {
    screen.append(createMessage("Chargement…"));
    try {
      const others = (await loadCatalogs(band)).map((other) => ({
        ...other,
        pseudo: getFirstName(other.pseudo),
      }));
      const me = { userId: ME, pseudo: translate("Moi"), catalog: getOwnCatalog() };
      draw([me, ...others]);
    } catch (error) {
      screen.replaceChildren(createMessage(describeError(error)));
    }
  }

  function draw(musicians) {
    const excluded = view.off || {};
    const isChosen = ({ userId, catalog }) => Boolean(catalog) && !excluded[userId];
    const chosen = musicians.filter(isChosen);
    const minimum =
      view.min === AT_LEAST_TWO ? Math.min(AT_LEAST_TWO, chosen.length) : chosen.length;
    const compared = chosen.map(({ pseudo, catalog }) => ({ pseudo, tunes: catalog.tunes || [] }));
    const common = chosen.length > 1 ? findCommonTunes(compared, minimum, getTuneKey) : [];

    const { content: result, refs: parts } = render("common-result");
    parts.musicians.append(
      ...musicians.map((musician) =>
        createMusicianButton(musician, isChosen(musician), () => {
          updateView({
            off: { ...excluded, [musician.userId]: excluded[musician.userId] ? 0 : 1 },
          });
          draw(musicians);
        }),
      ),
    );
    parts.minimum.value = view.min === AT_LEAST_TWO ? AT_LEAST_TWO : 0;
    parts.minimum.addEventListener("change", () => {
      updateView({ min: Number(parts.minimum.value) });
      draw(musicians);
    });
    const hidden = musicians.filter(({ catalog }) => !catalog).map(({ pseudo }) => pseudo);
    if (hidden.length) parts.hiddenNames.textContent = hidden.join(", ");
    else parts.hidden.remove();
    parts.count.textContent = describeCount(chosen.length, common.length);
    parts.tunes.append(
      ...common
        .slice(0, MAX_SHOWN)
        .map((entry) =>
          createTune(band, entry, entry.pseudos.length < chosen.length, () => draw(musicians)),
        ),
    );
    screen.replaceChildren(result);
  }
}

function describeCount(musicianCount, tuneCount) {
  if (musicianCount < 2) return "Choisis au moins deux musiciens.";
  return tuneCount ? `${tuneCount} morceaux en commun` : "Aucun morceau en commun.";
}

function createMusicianButton({ pseudo, catalog }, isChosen, onClick) {
  const { content, refs } = render("musician");
  refs.button.textContent = (isChosen ? "✓ " : "") + pseudo;
  refs.button.classList.toggle("sf", isChosen);
  refs.button.setAttribute("aria-pressed", isChosen);
  refs.button.disabled = !catalog;
  refs.button.addEventListener("click", onClick);
  return content;
}

function createTune(band, { tune, pseudos }, showsPseudos, onAdd) {
  const { content, refs } = render("found-tune");
  setCssVariables(refs.card, { "--rc": getRhythmColor(tune.rhythm) });
  refs.title.textContent = tune.title;
  const details = [tune.rhythm !== UNKNOWN && tune.rhythm, getKeyLabel(tune)]
    .filter(Boolean)
    .join(" · ");
  refs.details.textContent = details + (showsPseudos ? " · " : "");
  if (showsPseudos) refs.pseudos.textContent = pseudos.join(", ");
  const title = normalizeTitle(tune.title);
  if (band.rt.some((other) => normalizeTitle(other.title) === title)) {
    refs.present.textContent = "✓ au répertoire";
    refs.add.remove();
  } else refs.present.remove();
  refs.add.addEventListener("click", () => {
    addBandTune(band, tune);
    saveData();
    onAdd();
  });
  return content;
}
