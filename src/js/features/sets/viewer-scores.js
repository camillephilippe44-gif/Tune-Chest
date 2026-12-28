/** Débuts des morceaux d'une suite sur un seul écran. Toucher une partition la montre en entier. */
import { setCssVariables } from "../../shared/dom.js";
import { displayTitle, notify } from "../../bridges/common.js";
import { drawClickableScore, drawScore, followPlayback } from "../../bridges/sets.js";
import { togglePlayback } from "../../bridges/tune.js";
import { playTunes } from "../../bridges/common.js";
import { getKeyLabel } from "../../shared/music/tune-keys.js";
import { toggle } from "./card-state.js";
import { getPreview, isLastBarKept } from "./ending.js";
import { findLargestScale } from "./layout.js";
import { muteChords, OPENING_PAUSE } from "./playback.js";
import { createMessage, render } from "./templates.js";
import { highlightEnding } from "./ending-highlight.js";

const PADDING = 2;
const MAX_COLUMNS = 3;
const MIN_SCALE = 0.2;
/** À l'horizontale, au-delà, les titres passent à gauche des partitions. */
const MAX_STACKED_TUNES = 3;
const MIN_SIDE_SCALE = 0.12;
const SCROLL_DELAY = 30;
const TITLES = /^(T|R|C|Z|S|N|H|O|B):.*\n/gm;
const getWrap = (barsPerLine) => ({
  minSpacing: 1.8,
  maxSpacing: 2.7,
  preferredMeasuresPerLine: barsPerLine,
});

/** Rend la fonction qui redessine les partitions quand l'écran change de taille. */
export function showScores({ set, tunes, body, refs }) {
  const viewer = { set, tunes, body, fullScores: new Set() };
  const draw = () => {
    drawBlocks(viewer);
    for (const index of viewer.fullScores) showFullScore(viewer, index);
  };
  draw();
  body.addEventListener("click", (event) => handleClick(viewer, event));
  const all = tunes.map((_, index) => index);
  refs.playOpenings.addEventListener("click", () => playScores(viewer, all, refs.playOpenings));
  return draw;
}

function drawBlocks(viewer) {
  if (!viewer.tunes.length) {
    viewer.body.replaceChildren(createMessage("Aucun morceau."));
    return;
  }
  const isSideways = innerWidth > innerHeight && viewer.tunes.length > MAX_STACKED_TUNES;
  if (isSideways) drawSideBySide(viewer);
  else drawStacked(viewer);
}

/** Essaie chaque nombre de colonnes et de mesures par ligne, et garde les notes les plus grandes. */
function drawStacked(viewer) {
  const { body, tunes } = viewer;
  let best = null;
  for (let columns = 1; columns <= Math.min(MAX_COLUMNS, tunes.length); columns++) {
    for (const barsPerLine of [4, 3, 2, 1]) {
      drawColumns(viewer, { columns, barsPerLine, scale: 1 });
      const scale = measureScale(body, columns);
      const noteSize = scale / (barsPerLine * columns);
      if (!best || noteSize > best.noteSize + 1e-6)
        best = { columns, barsPerLine, scale, noteSize };
    }
  }
  drawColumns(viewer, { ...best, scale: Math.max(MIN_SCALE, best.scale) });
}

/** Échelle à laquelle les partitions tiendraient dans la hauteur de l'écran. */
function measureScale(body, columns) {
  const rows = [];
  body.querySelectorAll(".score").forEach((score, index) => {
    const row = Math.floor(index / columns);
    rows[row] = Math.max(rows[row] || 0, score.offsetHeight);
  });
  const scoreHeight = rows.reduce((sum, height) => sum + height, 0);
  if (!scoreHeight) return 1;
  const available = (body.clientHeight || innerHeight * 0.8) - (body.scrollHeight - scoreHeight);
  return Math.min(1, Math.max(0.01, (available - 4) / scoreHeight));
}

function drawColumns(viewer, { columns, barsPerLine, scale }) {
  const { body, tunes } = viewer;
  const grid = document.createElement("div");
  grid.className = "viewer-columns";
  setCssVariables(grid, { "--columns": columns, "--scale": `${Math.round(scale * 100)}%` });
  const blocks = tunes.map((tune, index) => createBlock(viewer, tune, index));
  grid.append(...blocks.map(({ block }) => block));
  body.replaceChildren(grid);
  blocks.forEach(({ score }, index) => {
    if (!score) return;
    drawOpening(viewer, tunes[index], score, { padding: PADDING, wrap: getWrap(barsPerLine) });
  });
}

function drawSideBySide(viewer) {
  const { body } = viewer;
  let best = null;
  for (const barsPerLine of [8, 4]) {
    const scale = findLargestScale(MIN_SIDE_SCALE, (candidate) => {
      drawRows(viewer, { barsPerLine, scale: candidate });
      return body.scrollHeight <= body.clientHeight + 1;
    });
    if (!best || scale > best.scale) best = { barsPerLine, scale };
    if (scale === 1) break;
  }
  drawRows(viewer, best);
}

function drawRows(viewer, { barsPerLine, scale }) {
  const { body, tunes } = viewer;
  const rows = document.createElement("div");
  rows.className = "viewer-rows";
  setCssVariables(rows, { "--scale": `${(scale * 100).toFixed(1)}%` });
  const blocks = tunes.map((tune, index) => createBlock(viewer, tune, index));
  rows.append(...blocks.map(({ block }) => block));
  body.replaceChildren(rows);
  blocks.forEach(({ score }, index) => {
    if (!score) return;
    const { content, refs } = render("viewer-side-score");
    score.append(content);
    const options = { padding: 0, sidePadding: PADDING, wrap: getWrap(barsPerLine) };
    drawOpening(viewer, tunes[index], refs.paper, options);
  });
}

function createBlock(viewer, tune, index) {
  const { block, ...refs } = render("viewer-tune").refs;
  block.dataset.k = index;
  refs.title.textContent = `${index + 1}. ${displayTitle(tune.title)}`;
  refs.key.textContent = getKeyLabel(tune);
  for (const element of [refs.capo, refs.edit, refs.grid]) element.remove();
  if (!isEndingKept(viewer, tune)) refs.kept.remove();
  if (!tune.abc) {
    refs.missing.textContent = "Pas de partition.";
    refs.listen.remove();
    refs.score.remove();
    return { block, score: null };
  }
  refs.missing.remove();
  refs.listen.addEventListener("click", () => playScores(viewer, [index], refs.listen));
  return { block, score: refs.score };
}

/** Après le dernier morceau, rien à enchaîner. */
const isEndingKept = ({ set, tunes }, tune) =>
  tune !== tunes[tunes.length - 1] && isLastBarKept(set, tune.id);

function drawOpening(viewer, tune, element, options) {
  const { abc, endingBarCount } = getPreview(viewer.set, tune);
  drawScore(element, abc, { ...options, add_classes: true });
  highlightEnding(element, endingBarCount, isEndingKept(viewer, tune));
}

function handleClick(viewer, event) {
  if (event.target.closest("button")) return;
  const block = event.target.closest(".score, .svfull")?.closest(".viewer-tune");
  if (!block) return;
  const index = Number(block.dataset.k);
  toggle(viewer.fullScores, index);
  if (!viewer.fullScores.has(index)) {
    hideFullScore(block);
    return;
  }
  showFullScore(viewer, index);
  setTimeout(() => block.scrollIntoView({ block: "nearest", behavior: "smooth" }), SCROLL_DELAY);
}

function showFullScore({ tunes, body, fullScores }, index) {
  const tune = tunes[index];
  const block = body.querySelector(`.viewer-tune[data-k="${index}"]`);
  if (!tune?.abc || !block) return;
  const { holder, paper, reduce } = render("viewer-full-score").refs;
  block.classList.add("is-full");
  block.append(holder);
  drawClickableScore(paper, tune.abc.replace(TITLES, ""), {
    playedAbc: muteChords(tune, tune.abc),
    padding: PADDING,
    wrap: getWrap(4),
  });
  reduce.addEventListener("click", () => {
    fullScores.delete(index);
    hideFullScore(block);
  });
}

function hideFullScore(block) {
  block.classList.remove("is-full");
  block.querySelector(".svfull")?.remove();
}

/** Ce qu'on entend est ce qui est écrit : l'aperçu avec la fin, ou la partition entière dépliée. */
function playScores({ set, tunes, body, fullScores }, indexes, button) {
  const playable = indexes.filter((index) => tunes[index].abc);
  if (!playable.length) {
    notify("Aucune partition à écouter.");
    return;
  }
  const isLabelled = button.dataset.l.length > 2;
  togglePlayback(button, isLabelled ? "■ Stop" : "■", () => {
    followPlayback((played) => showPlayed(body, played && playable[played.index]));
    playTunes(
      playable.map((index) => {
        const tune = tunes[index];
        return muteChords(tune, fullScores.has(index) ? tune.abc : getPreview(set, tune).abc);
      }),
      { pause: OPENING_PAUSE },
    );
  });
}

function showPlayed(body, index) {
  body.querySelector(".svpl")?.classList.remove("svpl");
  if (index === null || index === undefined) return;
  const block = body.querySelector(`.viewer-tune[data-k="${index}"]`);
  block?.classList.add("svpl");
  block?.scrollIntoView({ block: "nearest" });
}
