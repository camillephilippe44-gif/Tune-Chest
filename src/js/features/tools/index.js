/** Outils : métronome, accordeur, et micro partagé par toute l'appli. */
import { exposeToLegacy } from "../../shared/legacy.js";
import { createResampler, createWavBlob } from "./audio-samples.js";
import { stopMetronome } from "./metronome.js";
import { showMetronomeScreen } from "./metronome-screen.js";
import {
  addMicrophoneListener,
  forgetMicrophoneSource,
  getMicrophoneLevel,
  idleMicrophone,
  isMicrophoneUsed,
  openMicrophone,
  removeMicrophoneListener,
} from "./microphone.js";
import { stopTuner } from "./tuner.js";
import { showTunerScreen } from "./tuner-screen.js";

exposeToLegacy({
  // Appelés par show() (js/legacy/07-catalogue.js) : onglets « met » et « tun ».
  vMet: showMetronomeScreen,
  vTun: showTunerScreen,
  toolLeave: stopOtherTools,
  // Utilisés par la reconnaissance (js/legacy/02-reconnaissance.js) et le dictaphone.
  micGet: openMicrophone,
  micIdle: idleMicrophone,
  micLevel: getMicrophoneLevel,
  micListen: addMicrophoneListener,
  micUnlisten: removeMicrophoneListener,
  micUsed: isMicrophoneUsed,
  micForget: forgetMicrophoneSource,
  mkRes: createResampler,
  wavBlob: createWavBlob,
});

/** Arrête les outils en marche quand on change d'onglet. */
function stopOtherTools(newTab) {
  if (newTab !== "met") stopMetronome();
  if (newTab !== "tun") stopTuner();
}
