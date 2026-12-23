/** Taille du texte d'une feuille en lecture, gardée avec les réglages de l'espace Groupe. */
import { getBandView, updateBandView } from "../../shared/legacy-band.js";

const USUAL_SIZE = 20;
const [SMALLEST_SIZE, LARGEST_SIZE] = [12, 48];

export const getTextSize = () => getBandView().fs || USUAL_SIZE;

export function zoomText(change) {
  const size = Math.max(SMALLEST_SIZE, Math.min(LARGEST_SIZE, getTextSize() + change));
  updateBandView({ fs: size });
}
