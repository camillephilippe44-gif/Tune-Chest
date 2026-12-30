/**
 * Page d'un titre dans le Live : tout tient sur l'écran, le plus grand possible. On essaie plusieurs
 * tailles, en une ou plusieurs colonnes, et on garde celle qui se lit le mieux. Sinon, à la taille
 * réglée, la page défile.
 */
import { updateCssVariables } from "../../../shared/dom.js";
import { drawLiveScores, reserveLiveScores } from "../../../bridges/live-view.js";
import { fitGrids } from "../../../bridges/songs.js";
import { fitLines, listFittedLines, measureLines } from "../fit-lines.js";
import { chooseLayout, listColumnCounts } from "./fit-plan.js";
import { liveSettings } from "./live-settings.js";

const SMALLEST_LYRICS = 11;
/** Les lettres de même largeur paraissent plus grandes. */
const FIXED_WIDTH_RATIO = 0.82;
const FITTED = "is-fitted";
const WRAPPED = "has-long-lines";
const SHRINKING = 0.96;
const MAX_CORRECTIONS = 6;

/** Taille d'écran pour laquelle chaque page est déjà prête. */
const readyFor = new WeakMap();

const setLyricsSize = (holder) => (size) =>
  updateCssVariables(holder, { "--lyrics-size": `${size}px` });

export function fitPage(page) {
  const { clientWidth, clientHeight } = page;
  const screen = `${clientWidth}x${clientHeight}`;
  if (!clientWidth || readyFor.get(page) === screen) return;
  readyFor.set(page, screen);
  if (!liveSettings.fitsScreen || !fitToScreen(page)) fitAtSize(page, liveSettings.textSize);
}

/** Taille choisie ; des paroles plus petites si une ligne ne tient pas. */
function fitAtSize(page, textSize) {
  page.classList.remove(FITTED);
  updateCssVariables(page, {
    "--live-text-size": "",
    "--live-columns": "",
    "--live-body-height": "",
  });
  const size = textSize * (liveSettings.isFixedWidth ? FIXED_WIDTH_RATIO : 1);
  for (const holder of page.querySelectorAll(".live-lyrics")) {
    fitLines(holder, listFittedLines(holder), {
      smallest: Math.min(SMALLEST_LYRICS, size),
      largest: size,
      setSize: setLyricsSize(holder),
    });
  }
  drawLiveScores(page, textSize);
  fitGrids(page);
}

const LARGE_SAMPLE = 20;
const SMALL_SAMPLE = 9;
/** Largeur de la plus longue ligne, pour un pixel de taille, en grand et en petit. */
function measureWidths(holder) {
  const measure = (size) =>
    measureLines(holder, listFittedLines(holder), { size, setSize: setLyricsSize(holder) });
  return { widest: measure(LARGE_SAMPLE), widestSmall: measure(SMALL_SAMPLE) };
}

/** Ce qui ne se coupe pas d'une colonne à l'autre. */
const WHOLE = ".live-block, .live-score, .live-verse.is-whole, .live-verse-line, .free-item";

/** Rien ne dépasse, ni en bas, ni dans une colonne de trop, et rien n'est coupé en deux. */
function isOnScreen(page) {
  const body = page.querySelector(".live-body");
  if (page.scrollHeight > page.clientHeight + 1) return false;
  // Safari ne compte pas les colonnes de trop dans `scrollWidth` : on regarde chaque élément.
  const { right, bottom } = body.getBoundingClientRect();
  const isInside = (element) => {
    const place = element.getBoundingClientRect();
    return place.right <= right + 1 && place.bottom <= bottom + 1;
  };
  const isWhole = (block) => block.getClientRects().length < 2;
  const blocks = [...body.querySelectorAll(WHOLE)];
  return [...body.children, ...blocks].every(isInside) && blocks.every(isWhole);
}

/** Place laissée par le nom du titre et le titre suivant. */
function measureFreeHeight(page, body) {
  const { paddingTop, paddingBottom } = getComputedStyle(page);
  // Un pixel de haut plutôt que caché : les marges autour restent les mêmes.
  updateCssVariables(page, { "--live-body-height": "1px" });
  const used = parseFloat(paddingTop) + parseFloat(paddingBottom) + body.parentElement.offsetHeight;
  return Math.floor(page.clientHeight - used);
}

/** Rend `false` si même la plus petite taille ne suffit pas. */
function fitToScreen(page) {
  page.classList.add(FITTED);
  const body = page.querySelector(".live-body");
  const lyrics = [...page.querySelectorAll(".live-lyrics")].map((holder) => ({
    holder,
    ...measureWidths(holder),
  }));
  const content = {
    width: body.clientWidth,
    widest: Math.max(0, ...lyrics.map(({ widest }) => widest)),
    widestSmall: Math.max(0, ...lyrics.map(({ widestSmall }) => widestSmall)),
    hasGrids: Boolean(page.querySelector(".live-grid")),
    hasScores: Boolean(page.querySelector(".live-score")),
  };

  const height = measureFreeHeight(page, body);
  const apply = (layout) => {
    updateCssVariables(page, {
      "--live-text-size": `${layout.size}px`,
      "--live-columns": layout.columns > 1 ? String(layout.columns) : "",
      // Des colonnes se remplissent l'une après l'autre, sur toute la hauteur.
      "--live-body-height": layout.columns > 1 ? `${height}px` : "",
    });
    for (const { holder } of lyrics) {
      holder.classList.toggle(WRAPPED, layout.isWrapped);
      setLyricsSize(holder)(layout.lyricsSize);
    }
  };
  const fits = (layout) => {
    apply(layout);
    reserveLiveScores(page, layout.size);
    return isOnScreen(page);
  };

  const layout = chooseLayout(content, listColumnCounts(content), fits);
  return Boolean(layout) && draw(page, layout, apply);
}

/** Les vraies partitions, puis une taille un peu plus petite s'il manque quelques pixels. */
function draw(page, layout, apply) {
  let ratio = 1;
  for (let tries = 0; tries < MAX_CORRECTIONS; tries++) {
    const size = layout.size * ratio;
    apply({ ...layout, size, lyricsSize: layout.lyricsSize * ratio });
    drawLiveScores(page, size);
    if (isOnScreen(page)) {
      fitGrids(page);
      return true;
    }
    ratio *= SHRINKING;
  }
  return false;
}
