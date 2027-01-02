/** Reconnaissance d'un morceau joué ou enregistré, et recherche par la mélodie. */
import { provide } from "../../bridges/registry.js";
import { goToTab } from "../../bridges/common.js";
import { readMelody } from "../../shared/music/abc-melody.js";
import { findPlayedShift, findTunesInPool, transcribePassage } from "./analysis.js";
import { chooseByEar } from "./choose.js";
import { findMelody } from "./melody/search.js";
import { cancelRecording, isRecording } from "./recording/recorder.js";
import { recognizePassage, showRecognitionScreen, showTranscriptionScreen } from "./screen.js";
import { loadTunePool } from "./tune-pool.js";

const TAB = "rec";

provide({
  // Pour les autres écrans, par les ponts js/bridges/search.js et legacy-recorder.js.
  recognition: {
    chooseByEar,
    findMelody,
    findPlayedShift,
    findTunesInPool,
    isRecording,
    loadTunePool,
    readMelody,
    transcribePassage,
    recognizeFrom(bytes, time, message) {
      goToTab(TAB);
      recognizePassage(bytes, time, message);
    },
  },
  // Appelés par js/bridges/screens.js : onglets « rec » et « wri ».
  showRecognitionScreen,
  showTranscriptionScreen,
});

/** L'iPhone coupe le micro d'une appli qui n'est plus à l'écran. */
document.addEventListener("visibilitychange", () => {
  if (document.hidden) cancelRecording();
});
