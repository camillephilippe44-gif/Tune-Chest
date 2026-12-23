/**
 * Place du lecteur : la page et les fenêtres laissent libre la hauteur du lecteur (`--zplh`), posé
 * au-dessus de la barre d'onglets (`--tbh`).
 */
import { updateCssVariables } from "../../shared/dom.js";

const root = document.documentElement;
const observers = new WeakMap();

/** Le lecteur de Google Drive est dessiné à cette taille, puis réduit à la largeur du panneau. */
const DRIVE_WIDTH = 480;

export function followSize(player) {
  const tabBar = document.getElementById("tbar");
  const update = () => {
    fitDriveFrame(player);
    updateCssVariables(root, {
      "--zplh": `${player.offsetHeight}px`,
      "--tbh": `${tabBar?.offsetHeight || 0}px`,
    });
  };
  update();
  const observer = new ResizeObserver(update);
  observer.observe(player);
  if (tabBar) observer.observe(tabBar);
  observers.set(player, observer);
}

export function stopFollowingSize(player) {
  // `_ro` : posé par le lecteur du dictaphone (js/features/recorder/screen.js).
  (observers.get(player) || player._ro)?.disconnect();
  updateCssVariables(root, { "--zplh": "" });
}

/** Sinon, sur iPhone, les boutons de Google Drive se chevauchent et le volume est coupé. */
function fitDriveFrame(player) {
  const box = player.querySelector(".link-player-drive");
  if (!box) return;
  const scale = Math.min(1, box.clientWidth / DRIVE_WIDTH) || 1;
  updateCssVariables(box, { "--scale": String(scale) });
}
