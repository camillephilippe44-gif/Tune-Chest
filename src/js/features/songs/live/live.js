/** Mode Live : une page pour le préparer, puis la scène, sans aucun bouton. */
import { CAPOS, IN_SETLIST, KEYS, ON_PAGE, showInHead } from "../../../services/my-heads.js";
import { changeLiveSettings, takeOldHeadChoice } from "./live-settings.js";
import { openSetup } from "./setup.js";
import { createSummaryLines, createTitlePage } from "./live-pages.js";
import { createProgramPages } from "./program-pages.js";
import { openStage } from "./stage.js";
import { listChosen, listTitles } from "./titles.js";

/** Où l'on s'est arrêté : `{ key, title, isOnSummary }`, jusqu'à la fermeture de l'appli. */
let lastPlace = null;
let closeCurrent = () => {};

const getKey = ({ id, name }) => id ?? name;

/** Tonalités et capos cochés avant la 6.44 β15, sur cet appareil : ils le restent. */
function keepOldHeadChoice() {
  const { showsKeys, showsCapos } = takeOldHeadChoice();
  if (!showsKeys && !showsCapos) return;
  for (const place of [IN_SETLIST, ON_PAGE]) {
    if (showsKeys) showInHead(place, KEYS, true);
    if (showsCapos) showInHead(place, CAPOS, true);
  }
  changeLiveSettings({});
}

/** `isReady` : droit à la scène, depuis le début ; on la quitte vers les réglages. */
export function openLive(setlist, { isReady = false } = {}) {
  closeCurrent();
  keepOldHeadChoice();
  const key = getKey(setlist);
  const titles = listTitles(setlist);
  if (isReady) showStage(null);
  else showSetup();

  function showSetup() {
    const place = lastPlace?.key === key && titles[lastPlace.title] ? lastPlace : null;
    closeCurrent = openSetup({ setlist, titles, place, onStart: showStage });
  }
  function showStage(place) {
    closeCurrent = openStage({
      titles,
      chosen: listChosen(titles),
      pages: {
        createTitle: (index) => createTitlePage(titles[index], titles[index + 1]),
        createLines: () => createSummaryLines(setlist),
      },
      place,
      onMove: (reached) => (lastPlace = { key, ...reached }),
      onLeave: showSetup,
    });
  }
}

/**
 * La même scène pour un programme de céilí (js/features/ceilidh/live/) ; `lines` : program-pages.js,
 * `options` : `{ isDark, place, onMove, onLeave }`. Tous les titres s'ouvrent.
 */
export function openLiveProgram(lines, options) {
  closeCurrent();
  const pages = createProgramPages(lines);
  const titles = pages.titles.map((line) => ({ line }));
  closeCurrent = openStage({ titles, chosen: [...titles.keys()], pages, ...options });
}
