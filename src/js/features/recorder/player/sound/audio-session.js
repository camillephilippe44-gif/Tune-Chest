/** Session audio de l'iPhone : après le micro, le son sort trop bas si on ne la change pas. */
import {
  forgetMicrophoneSource,
  hasMicrophoneStream,
  isMicrophoneUsed,
  releaseMicrophone,
} from "../../../../shared/legacy-audio.js";

/** À appeler dans le geste de la personne. Ne coupe jamais un enregistrement en cours. */
export function preparePlaybackSession() {
  if (isMicrophoneUsed()) return;
  if (hasMicrophoneStream()) {
    releaseMicrophone();
    forgetMicrophoneSource();
  }
  if (navigator.audioSession) navigator.audioSession.type = "playback";
}
