/** Carte d'un morceau trouvé dans une base. */
import { setTextOrRemove } from "../../../shared/dom.js";
import {
  getOpeningBars,
  playWithCursor,
  renderPlayableScore,
  renderPreview,
  togglePlayback,
} from "../../../shared/legacy-tune.js";
import { openTuneInCatalog } from "../../../shared/legacy-catalog.js";
import {
  displayTitle,
  getTempo,
  playTunes,
  setTempo,
  stopPlayback,
} from "../../../shared/legacy.js";
import { getPopularityIcon } from "../popularity.js";
import { THE_SESSION } from "../tunes.js";
import { render } from "../templates.js";
import { addRecord } from "./add-record.js";

/**
 * `row` : `{ record, number, isGroup, isLast }`, voir list.js. `tune` : le même morceau dans le
 * catalogue, s'il y est. Rend `{ card, drawScore }`.
 */
export function createResultCard(row, { tune, isOpen, toggleScore, toggleVersions, redraw }) {
  const { record } = row;
  const { card, ...refs } = render("result").refs;
  card.classList.toggle("is-group", Boolean(row.isGroup));
  card.classList.toggle("is-version", Boolean(row.number));
  card.classList.toggle("is-last", Boolean(row.isLast));
  fillTexts(refs, record);
  fillTags(refs, row, tune);
  fillVersions(refs.versions, row, toggleVersions);
  fillAddButtons(refs, record, tune, redraw);

  refs.play.addEventListener("click", () =>
    togglePlayback(refs.play, "■", () => playTunes([record.abc])),
  );
  const toggle = (event) => {
    // Les autres versions et le bouton « ABC » de la partition gardent leur propre rôle.
    if (event.target.closest("button") && event.currentTarget !== refs.preview) return;
    stopPlayback();
    toggleScore();
  };
  for (const element of [refs.preview, refs.face]) element.addEventListener("click", toggle);
  refs.preview.textContent = isOpen ? "▴" : "👁";
  if (isOpen) return { card, drawScore: openScore(card, refs.score, record) };
  refs.score.addEventListener("click", toggle);
  return { card, drawScore: () => drawOpening(refs.score, record) };
}

function fillTexts(refs, { title, likeness, remark, alias }) {
  refs.title.textContent = displayTitle(title);
  setTextOrRemove(refs.likeness, likeness == null ? "" : `${likeness.toFixed(0)} %`);
  setTextOrRemove(refs.remark, remark);
  setTextOrRemove(refs.alias, alias && `aussi appelé « ${alias} »`);
}

function fillTags(refs, { record, number }, tune) {
  const { rhythm, key, prof, cw, versionSource, src, tb: tunebooks } = record;
  const isShared = prof || cw || (versionSource && versionSource !== THE_SESSION);
  refs.rhythm.textContent = rhythm;
  refs.key.textContent = key;
  setTextOrRemove(refs.source, isShared ? src : "");
  setTextOrRemove(refs.number, number ? `version ${number}` : "");
  if (!tune) refs.owned.remove();
  setTextOrRemove(refs.tunebooks, tunebooks && `${getPopularityIcon(tunebooks)} ${tunebooks}`);
  refs.tunebooks.title = `Dans ${tunebooks} carnets de membres de The Session`;
}

function fillVersions(button, { record, number, isGroup }, onClick) {
  const count = record.alts?.length || 0;
  if (!count || number) {
    button.remove();
    return;
  }
  const label = count > 1 ? "autres versions" : "autre version";
  button.textContent = `${count} ${label} ${isGroup ? "▴" : "▾"}`;
  button.addEventListener("click", () => {
    stopPlayback();
    onClick();
  });
}

function fillAddButtons(refs, record, tune, redraw) {
  if (tune) {
    refs.add.remove();
    refs.learn.remove();
    refs.open.addEventListener("click", () => openTuneInCatalog(tune));
    return;
  }
  refs.open.remove();
  const add = (isToLearn) => {
    addRecord(record, isToLearn);
    redraw();
  };
  refs.add.addEventListener("click", () => add(false));
  refs.learn.addEventListener("click", () => add(true));
}

function drawOpening(score, { abc }) {
  try {
    renderPreview(score, getOpeningBars(abc));
  } catch (error) {
    console.warn("Partition illisible", error);
  }
}

/** Partition entière, avec le tempo. Rend la fonction qui la dessine. */
function openScore(card, preview, { abc }) {
  const { content, refs } = render("open-result");
  preview.replaceWith(content);
  let visual = null;
  refs.tempo.textContent = getTempo();
  refs.tempoSlider.value = getTempo();
  refs.tempoSlider.addEventListener("input", () => setTempo(refs.tempoSlider.value));
  refs.play.addEventListener("click", () =>
    togglePlayback(refs.play, "■ Stop", () => playWithCursor(abc, visual)),
  );
  return () => {
    try {
      visual = renderPlayableScore(refs.score, abc);
    } catch (error) {
      console.warn("Partition illisible", error);
    }
  };
}
