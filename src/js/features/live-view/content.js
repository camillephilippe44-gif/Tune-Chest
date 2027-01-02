/** Contenu d'un titre dans le Live : seulement les parties que j'ai choisi d'y voir. */
import {
  createSheetPreview,
  displayTitle,
  getSetCapoShift,
  getSongParts,
  listCapos,
} from "../../bridges/live-view.js";
import { getPieces } from "../../services/my-live.js";
import {
  CAPO,
  FREE_GRID,
  FREE_SCORE,
  GRID,
  LYRICS,
  NOTES,
  SCORES,
} from "../../services/my-practice.js";
import { findMySheet } from "../../services/my-scores.js";
import { describeCapos } from "../../shared/capo/capos.js";
import { setTextOrRemove, updateCssVariables } from "../../shared/dom.js";
import { listPartKeys } from "../../shared/music/tune-keys.js";
import { transposeKeyName } from "../../shared/music/transpose-abc.js";
import { listNotes, readTitle } from "./parts.js";
import { createScore } from "./scores.js";
import { groupVerses } from "./verses.js";
import { applyPieces, listGridSources, listScoreSources } from "./sources.js";
import { render } from "./templates.js";

const NO_LYRICS =
  "Pas encore de paroles pour cette chanson. Ajoute-les dans l’onglet Live → Paroles et textes.";
const NOTHING_CHOSEN = "Rien n’est choisi pour ce titre : touche 👁 dans les réglages du Live.";
const NOTHING = "Rien à afficher.";

const CREATORS = {
  [CAPO]: createCapo,
  [NOTES]: ({ material, key }) => listNotes(material, key).map(createOwnText),
  [LYRICS]: createLyrics,
  [FREE_SCORE]: createOwnSheet,
  [FREE_GRID]: createOwnSheet,
  [GRID]: createGrids,
  [SCORES]: createScores,
};

/** `options` : `{ isFixedWidth, redraw }`. */
export function createContent(title, options) {
  const { available, shown, ...described } = readTitle(title);
  const context = { ...described, ...options, shown };
  if (shown.length) {
    const names = hasTuneNames(context) ? createTuneNames(context) : [];
    return [...names, ...shown.flatMap((part) => CREATORS[part](context, part))];
  }
  const { song, tunes } = described.material;
  if (tunes.length) return createTuneNames(context);
  if (available.length) return [createMessage(NOTHING_CHOSEN)];
  return [createMessage(song ? NO_LYRICS : NOTHING)];
}

function createCapo({ material, redraw }) {
  const { song, set } = material;
  if (song) return [getSongParts().createControls(song, redraw) || ""];
  return listCapos(material).length ? [createOwnText(describeCapos(set.parts))] : [];
}

function createLyrics({ material, isFixedWidth }) {
  const holder = document.createElement("div");
  holder.className = "live-lyrics";
  holder.classList.toggle("live-fixed-width", isFixedWidth);
  const lyrics = getSongParts().createLyrics(material.song);
  groupVerses(lyrics);
  holder.append(lyrics);
  return [holder];
}

function createGrids({ key, material }) {
  const sources = applyPieces(listGridSources(material), getPieces(key, GRID));
  return sources.flatMap((source) => {
    const { tune, chosen, draw } = source;
    if (!tune) return [createSheet(draw(chosen))];
    const grid = draw ? createSheet(draw(chosen)) : createNoGrid();
    return [createBlock(createTuneTitle(tune), grid)];
  });
}

/** Un morceau et son nom restent dans la même colonne. */
function createBlock(...content) {
  const block = document.createElement("div");
  block.className = "live-block";
  block.append(...content);
  return block;
}

function createSheet(drawing, ...names) {
  const holder = document.createElement("div");
  holder.classList.add("live-grid", "zgv", ...names);
  holder.append(drawing);
  // Tout suit la taille de la page (features/songs/live/fit-page.js).
  for (const element of holder.querySelectorAll("[style]")) {
    updateCssVariables(element, { "font-size": "", "--text-size": "" });
  }
  return holder;
}

function createOwnSheet({ key, material }, part) {
  const sheet = findMySheet({ key, sheetsKey: material.sheetsKey }, part);
  return [createSheet(createSheetPreview(sheet), "live-own-sheet")];
}

function createScores({ key, material }) {
  const sources = applyPieces(listScoreSources(material), getPieces(key, SCORES));
  return sources.flatMap(({ tune, chosen, draw }) => {
    // Un extrait : ses mesures ne sont pas celles du morceau.
    const score = createScore(draw(chosen), { isExcerpt: chosen.length > 0 });
    return material.song ? [score] : [createBlock(createTuneTitle(tune), score)];
  });
}

/** Une suite dont ni la grille ni les partitions ne donnent les morceaux : leurs titres d'abord. */
const hasTuneNames = ({ material, shown }) =>
  !material.song && !shown.includes(GRID) && !shown.includes(SCORES);
const createTuneNames = ({ material }) => material.tunes.map(createTuneTitle);

function createTuneTitle(tune) {
  const { content, refs } = render("live-tune");
  refs.title.textContent = displayTitle(tune.title);
  setTextOrRemove(refs.details, describeKeys(tune));
  return content;
}

/** « F#m / Emix », ou les tonalités jouées avec mon capo. */
function describeKeys(tune) {
  const { semitones } = tune.capo ? getSetCapoShift(tune.capo, tune.key) : { semitones: 0 };
  const capo = !tune.sheet && !semitones && tune.grid?.capo;
  const keys = [...new Set(listPartKeys(tune).filter(Boolean))]
    .map((key) => transposeKeyName(key, -semitones))
    .join(" / ");
  return [keys, capo && `capo ${capo}`].filter(Boolean).join(" · ");
}

function createNoGrid() {
  const { content, refs } = render("live-message");
  refs.message.classList.add("live-no-grid");
  refs.message.textContent = "Pas de grille pour ce morceau.";
  return content;
}

function createMessage(text) {
  const { content, refs } = render("live-message");
  refs.message.textContent = text;
  return content;
}

/** Texte écrit par une personne : il n'est pas traduit. */
function createOwnText(text) {
  const { content, refs } = render("live-message");
  refs.message.classList.add("notr");
  refs.message.textContent = text;
  return content;
}
