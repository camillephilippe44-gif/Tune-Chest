/**
 * Mode audio de l'iPhone. En mode lecture, il coupe le micro (les films seraient muets) ; en mode
 * enregistrement, le son sort moins fort. Chaque écran demande donc le mode dont il a besoin.
 */
const PLAYBACK = "playback";
const RECORDING = "play-and-record";

function setMode(mode) {
  try {
    const session = navigator.audioSession;
    if (session && session.type !== mode) session.type = mode;
  } catch (error) {
    console.warn("Session audio", error);
  }
}

/** Avant de demander le micro. */
export const allowRecording = () => setMode(RECORDING);
/** Jamais pendant une prise de son : le micro s'arrêterait. */
export const allowPlayback = () => setMode(PLAYBACK);
