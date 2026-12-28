/** Session audio de l'iPhone : après le micro, le son sort trop bas si on ne la change pas. */
import { idleMicrophone, isMicrophoneUsed, releaseMicrophone } from "../../../../bridges/audio.js";

/**
 * À appeler dans le geste de la personne. Ne coupe jamais un enregistrement en cours. Le micro est
 * mis en veille, pas fermé : l'iPhone redemanderait l'autorisation à la prochaine prise de son.
 */
export function preparePlaybackSession() {
  if (isMicrophoneUsed()) return;
  if (navigator.audioSession) {
    idleMicrophone();
    navigator.audioSession.type = "playback";
    return;
  }
  // Avant iOS 16.4, seul un micro fermé rend au son son volume.
  releaseMicrophone();
}
