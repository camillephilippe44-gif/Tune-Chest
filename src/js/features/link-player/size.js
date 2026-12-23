/** Le lecteur de Google Drive est dessiné à cette taille, puis réduit à la largeur du panneau. */
import { updateCssVariables } from "../../shared/dom.js";

const DRIVE_WIDTH = 480;

/** Sinon, sur iPhone, les boutons de Google Drive se chevauchent et le volume est coupé. */
export function fitDriveFrame(player) {
  const box = player.querySelector(".link-player-drive");
  if (!box) return;
  const scale = Math.min(1, box.clientWidth / DRIVE_WIDTH) || 1;
  updateCssVariables(box, { "--scale": String(scale) });
}
