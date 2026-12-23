/** Outils : métronome, accordeur, et micro partagé par toute l'appli. */
import { exposeToLegacy } from "../../shared/legacy.js";
import { createResampler, createWavBlob } from "./audio-samples.js";
import { stopMetronome } from "./metronome.js";
import { showMetronomeScreen } from "./metronome-screen.js";
import {
  addMicrophoneListener,
  forgetMicrophoneSource,
  getMicrophoneContext,
  getMicrophoneLevel,
  hasMicrophoneStream,
  idleMicrophone,
  isMicrophoneUsed,
  openMicrophone,
  releaseMicrophone,
  removeMicrophoneListener,
} from "./microphone.js";
import { describeMicrophoneError } from "./microphone-stream.js";
import { stopTuner } from "./tuner.js";
import { showTunerScreen } from "./tuner-screen.js";

exposeToLegacy({
  // Appelés par js/shared/legacy-screens.js : onglets « met » et « tun ».
  vMet: showMetronomeScreen,
  vTun: showTunerScreen,
  toolLeave: stopOtherTools,
  // Pour la reconnaissance et le dictaphone, par le pont js/shared/legacy-audio.js.
  Microphone: {
    open: openMicrophone,
    idle: idleMicrophone,
    release: releaseMicrophone,
    getContext: getMicrophoneContext,
    getLevel: getMicrophoneLevel,
    addListener: addMicrophoneListener,
    removeListener: removeMicrophoneListener,
    isUsed: isMicrophoneUsed,
    hasStream: hasMicrophoneStream,
    forgetSource: forgetMicrophoneSource,
    describeError: describeMicrophoneError,
    createResampler,
    createWavBlob,
  },
});

/** Arrête les outils en marche quand on change d'onglet. */
function stopOtherTools(newTab) {
  if (newTab !== "met") stopMetronome();
  if (newTab !== "tun") stopTuner();
}
