/** Reconnaissance d'un morceau joué ou enregistré, et recherche par la mélodie. */
import { exposeToLegacy, goToTab } from "../../shared/legacy.js";
import { readMelody } from "../../shared/music/abc-melody.js";
import { findTunesInPool, transcribePassage } from "./analysis.js";
import { findMelody } from "./melody/search.js";
import { cancelRecording, isRecording } from "./recording/recorder.js";
import { recognizePassage, showRecognitionScreen, takeOwnPreview } from "./screen.js";
import { describeShift } from "./shift.js";
import { startTranscription, stopTranscription } from "./state.js";
import { loadTunePool } from "./tune-pool.js";

const TAB = "rec";

exposeToLegacy({
  // Pour les autres écrans, par les ponts js/shared/legacy-search.js et legacy-recorder.js.
  Recognition: {
    describeShift,
    findMelody,
    findTunesInPool,
    isRecording,
    loadTunePool,
    readMelody,
    stopTranscription,
    takeOwnPreview,
    transcribePassage,
    startTranscription() {
      startTranscription();
      goToTab(TAB);
    },
    recognizeFrom(bytes, time, message) {
      goToTab(TAB);
      recognizePassage(bytes, time, message);
    },
  },
  // Appelé par js/shared/legacy-screens.js : onglet « rec ».
  vRec: showRecognitionScreen,
});

/** L'iPhone coupe le micro d'une appli qui n'est plus à l'écran. */
document.addEventListener("visibilitychange", () => {
  if (document.hidden) cancelRecording();
});
