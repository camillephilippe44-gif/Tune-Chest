/** Mises à niveau d'un catalogue enregistré par une ancienne version de l'appli. Calcul pur. */
import { countPartsAndBars } from "../core/tunes/measure-tune.js";
import { readComposer } from "../core/tunes/read-tunes.js";
import { cleanTitle } from "../core/tunes/titles.js";

const DEFAULT_CONTEXTS = ["Session", "Ceilidh"];
const LISTS = ["sty", "kelly", "setlists", "songs"];
const SINGLE_REEL_BARS = 16;
/** Ancien nom d'un style, devenu « Céilí », puis une case à part (`kl`). */
const OLD_CEILIDH_STYLE = "Kelly";
const CEILIDH_STYLE = "Céilí";

/** Change le catalogue sur place. Rend `{ mustSave, renamedReels, publishedTunes }`. */
export function upgradeCatalogue(catalogue) {
  catalogue.ctx = Array.isArray(catalogue.ctx) ? catalogue.ctx : DEFAULT_CONTEXTS;
  for (const name of LISTS) if (!Array.isArray(catalogue[name])) catalogue[name] = [];
  const steps = [
    cleanTitles(catalogue, "migArt"),
    cleanTitles(catalogue, "migRyT"),
    readComposers(catalogue),
    recountParts(catalogue),
  ];
  const renamedReels = renameSingleReels(catalogue);
  const publishedTunes = publishTunesOfSets(catalogue);
  moveCeilidhStyle(catalogue);
  const mustSave = steps.some(Boolean) || renamedReels > 0 || publishedTunes > 0;
  return { mustSave, renamedReels, publishedTunes };
}

/** Chaque étape n'est faite qu'une fois : `flag` en garde la trace dans le catalogue. */
function runOnce(catalogue, flag, change) {
  if (catalogue[flag]) return 0;
  const count = catalogue.tunes.filter(change).length;
  catalogue[flag] = 1;
  return count;
}

/** Retire « The », « A » et le rythme entre parenthèses. */
function cleanTitles(catalogue, flag) {
  if (catalogue[flag]) return false;
  runOnce(catalogue, flag, (tune) => {
    tune.title = cleanTitle(tune.title) || tune.title;
    return true;
  });
  return true;
}

function readComposers(catalogue) {
  return runOnce(catalogue, "migCo", (tune) => {
    const composer = tune.comp ? "" : readComposer(tune.abc);
    if (composer) tune.comp = composer;
    const isAir = tune.rhythm === "air";
    if (isAir) tune.rhythm = "slow air";
    return composer || isAir;
  });
}

/** Morceaux comptés comme une seule partie, souvent à tort. */
function recountParts(catalogue) {
  return runOnce(catalogue, "migPt", (tune) => {
    if (!tune.abc || Number(tune.parts) !== 1) return false;
    const { parts, bars } = countPartsAndBars(tune.abc);
    if (parts < 2) return false;
    Object.assign(tune, { parts, bars });
    return true;
  });
}

function renameSingleReels(catalogue) {
  return runOnce(catalogue, "migSR", (tune) => {
    const isSingleReel = tune.rhythm === "reel" && Number(tune.bars) === SINGLE_REEL_BARS;
    if (isSingleReel) tune.rhythm = "single reel";
    return isSingleReel;
  });
}

/** Anciennes suites visibles : leurs morceaux privés deviennent visibles, une seule fois. */
function publishTunesOfSets(catalogue) {
  const { sets = [] } = catalogue;
  const shownSets = sets.filter(({ priv, draft }) => !priv && !draft);
  const ids = new Set(shownSets.flatMap(({ ids: tuneIds }) => tuneIds.map(String)));
  return runOnce(catalogue, "migPS", (tune) => {
    const mustShow = Boolean(tune.priv) && ids.has(String(tune.id));
    if (mustShow) delete tune.priv;
    return mustShow;
  });
}

function moveCeilidhStyle(catalogue) {
  const isCeilidh = (style) => style === OLD_CEILIDH_STYLE || style === CEILIDH_STYLE;
  for (const tune of catalogue.tunes) {
    const styles = String(tune.sty || "").split(/\s*,\s*/);
    if (!styles.some(isCeilidh)) continue;
    tune.kl = true;
    tune.sty = styles.filter((style) => style && !isCeilidh(style)).join(", ");
  }
  catalogue.sty = catalogue.sty.filter((style) => !isCeilidh(style));
}
