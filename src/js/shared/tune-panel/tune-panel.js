/** Toucher un morceau déplie sa partition entière sur place, dans un set ou une setlist. */
import { findTune, playTunes, stopPlayback } from "../../bridges/common.js";
import {
  copyToOwnTunes,
  findBandOfTune,
  findBandTune,
  findOwnTune,
  isOwnTune,
  openTuneCard,
} from "../../bridges/band-tunes.js";
import { openFullScore, renderPlayableScore, togglePlayback } from "../../bridges/tune.js";
import { loadTemplates } from "../dom.js";
import { removeWrittenChords } from "../music/written-chords.js";
import { isSameVersion } from "./band-version.js";
import { chooseBandVersion, openBandVersionMenu } from "./version-menu.js";
import html from "./tune-panel.html";

const render = loadTemplates(html);
const CLOSED = { key: null, close: () => {} };
/** Morceau déplié, un seul à la fois ; il le reste quand on revient de Mes morceaux. */
let opened = CLOSED;

/**
 * `triggers` : éléments à toucher. `anchor` : le panneau vient juste après lui. `key` retrouve le
 * morceau quand l'écran est redessiné. `tuneId` : le morceau, s'il est dans un répertoire ; `title` :
 * son titre. `onSearch` cherche un morceau écrit à la main. `onToggle(estOuvert)` : facultatif.
 */
export function mountTunePanel(options) {
  const { triggers, anchor, key, onToggle = () => {} } = options;
  let panel = null;
  for (const trigger of triggers) {
    trigger.ariaExpanded = "false";
    trigger.addEventListener("click", toggle);
    trigger.addEventListener("keydown", ({ key: pressed, target }) => {
      if (pressed === "Enter" && !target.closest("button")) toggle();
    });
  }
  if (opened.key === key) open();

  function toggle() {
    if (panel) {
      close();
      opened = CLOSED;
      return;
    }
    opened.close();
    open();
  }
  function open() {
    opened = { key, close };
    panel = createPanel(options);
    anchor.after(panel);
    showState(true);
  }
  function close() {
    if (!panel) return;
    if (panel.querySelector("[data-pl]")) stopPlayback();
    panel.remove();
    panel = null;
    showState(false);
  }
  function showState(isOpen) {
    for (const trigger of triggers) trigger.ariaExpanded = String(isOpen);
    onToggle(isOpen);
  }
}

function createPanel({ tuneId, title, onChange, onSearch }) {
  const { panel, ...refs } = render("tune-panel").refs;
  const band = tuneId && findBandOfTune(tuneId);
  const tune = band ? findBandTune(tuneId) : tuneId && findTune(tuneId);
  const own = !band && isOwnTune(tuneId) ? tune : findOwnTune(tune || { title });
  const onClick = (button, isUseful, action) => {
    if (isUseful) button.addEventListener("click", action);
    else button.remove();
  };
  fillScore(refs, tune);
  onClick(refs.chooseVersion, band, () => chooseBandVersion({ tuneId, onChange }));
  onClick(refs.change, band && (tune.abc || own?.abc), () =>
    openBandVersionMenu({ tuneId, own, onChange }),
  );
  onClick(refs.own, own, () => openTuneCard(own));
  onClick(refs.copy, tune && !own, () => copyToOwnTunes(tune, band?.name));
  onClick(refs.search, !tune && onSearch, onSearch);
  if (!band || !own?.abc || !tune.abc || isSameVersion(tune, own)) refs.difference.remove();
  return panel;
}

function fillScore({ score, noScore, play, fullScreen }, tune) {
  if (!tune?.abc) {
    for (const element of [score, play, fullScreen]) element.remove();
    return;
  }
  noScore.remove();
  play.addEventListener("click", () =>
    togglePlayback(play, "■ Stop", () => playTunes([removeWrittenChords(tune.abc)])),
  );
  fullScreen.addEventListener("click", () => openFullScore(tune.id));
  // Une partition se dessine à la largeur de sa place : il faut qu'elle soit à l'écran.
  requestAnimationFrame(() => {
    if (!score.isConnected) return;
    try {
      renderPlayableScore(score, tune.abc);
    } catch (error) {
      console.warn("Partition illisible", error);
      score.textContent = "Impossible d’afficher la partition.";
    }
  });
}
