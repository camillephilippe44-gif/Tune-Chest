/** En-tête d'une carte de morceau : lecture, titre, compositeur et détails. */
import { displayTitle } from "../../bridges/common.js";
import { countFullGrids } from "../../bridges/tune.js";
import { describeProgress, getProgress } from "../../shared/learning-progress.js";
import { getKeyLabel } from "../../shared/music/tune-keys.js";
import { LEVEL_SYMBOLS } from "./labels.js";
import { render } from "./templates.js";

/**
 * `before` : élément devant le titre. `after` : élément à droite.
 * Rend `{ content, play }` ; `play` est le bouton ▶, absent si le morceau n'a pas de partition.
 */
export function createTuneHead(tune, { before, after, showsLearning = true } = {}) {
  const { content, refs } = render("tune-head");
  (tune.abc ? refs.noScore : refs.play).remove();
  if (before) refs.title.append(before, " ");
  refs.title.append(displayTitle(tune.title), ...createBadges(tune, showsLearning));
  if (tune.comp) refs.composerName.textContent = `(${tune.comp})`;
  else refs.composer.remove();
  fillDetails(refs.details, tune);
  if (after) refs.body.after(after);
  return { content, play: tune.abc ? refs.play : null };
}

function createBadges(tune, showsLearning) {
  const names = [
    tune.fin && "validated",
    tune.priv && "private",
    countFullGrids(tune) && "has-grid",
    tune.learn && showsLearning && "to-learn",
  ];
  return names.filter(Boolean).map((name) => render(name).content);
}

/** « reel · D maj · 32 mes. · ♪♪ · ★★★ » */
function fillDetails(container, tune) {
  const { rhythm, bars, alts, lvl, stars } = tune;
  const details = [
    rhythm && rhythm !== "?" ? rhythm : "rythme ?",
    getKeyLabel(tune),
    bars && `${bars} mes.`,
    alts?.length && `${alts.length + 1} versions`,
    tune.learn && getProgress(tune) > 0 && describeProgress(tune),
    lvl > 0 && createSymbols(LEVEL_SYMBOLS[lvl]),
    stars && createSymbols("★".repeat(stars)),
  ].filter(Boolean);
  details.forEach((detail, index) => container.append(...(index ? [" · "] : []), detail));
  container.normalize();
}

function createSymbols(text) {
  const symbols = document.createElement("span");
  symbols.className = "st";
  symbols.textContent = text;
  return symbols;
}
