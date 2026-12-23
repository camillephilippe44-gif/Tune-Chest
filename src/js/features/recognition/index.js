/** Reconnaissance d'un morceau joué ou enregistré, et recherche par la mélodie. */
import { provide } from "../../bridges/registry.js";
import { goToTab } from "../../bridges/common.js";
import { readMelody } from "../../shared/music/abc-melody.js";
import { findTunesInPool, transcribePassage } from "./analysis.js";
import { findMelody } from "./melody/search.js";
import { cancelRecording, isRecording } from "./recording/recorder.js";
import { recognizePassage, showRecognitionScreen } from "./screen.js";
import { startTranscription, stopTranscription } from "./state.js";
import { loadTunePool } from "./tune-pool.js";

const TAB = "rec";

provide({
  // Pour les autres écrans, par les ponts js/bridges/search.js et legacy-recorder.js.
  recognition: {
    findMelody,
    findTunesInPool,
    isRecording,
    loadTunePool,
    readMelody,
    stopTranscription,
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
  // Appelé par js/bridges/screens.js : onglet « rec ».
  showRecognitionScreen,
});

/** L'iPhone coupe le micro d'une appli qui n'est plus à l'écran. */
document.addEventListener("visibilitychange", () => {
  if (document.hidden) cancelRecording();
});
