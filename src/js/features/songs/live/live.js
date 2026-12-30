/** Mode Live : une page pour le préparer, puis la scène, sans aucun bouton. */
import { openSetup } from "./setup.js";
import { openStage } from "./stage.js";
import { listTitles } from "./titles.js";

/** Où l'on s'est arrêté : `{ key, title, isOnSummary }`, jusqu'à la fermeture de l'appli. */
let lastPlace = null;
let closeCurrent = () => {};

const getKey = ({ id, name }) => id ?? name;

export function openLive(setlist) {
  closeCurrent();
  const key = getKey(setlist);
  const titles = listTitles(setlist);
  showSetup();

  function showSetup() {
    const place = lastPlace?.key === key && titles[lastPlace.title] ? lastPlace : null;
    closeCurrent = openSetup({ setlist, titles, place, onStart: showStage });
  }
  function showStage(place) {
    closeCurrent = openStage({
      setlist,
      titles,
      place,
      onMove: (reached) => (lastPlace = { key, ...reached }),
      onLeave: showSetup,
    });
  }
}
