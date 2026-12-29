/** Outils : métronome, accordeur, et micro partagé par toute l'appli. */
import { provide } from "../../bridges/registry.js";
import { createResampler, createWavBlob } from "./audio-samples.js";
import { stopMetronome } from "./metronome.js";
import { mountMetronomeKeys } from "./metronome-keys.js";
import { showMetronomeScreen } from "./metronome-screen.js";
import {
  addMicrophoneListener,
  getMicrophoneContext,
  getMicrophoneLevel,
  idleMicrophone,
  isMicrophoneUsed,
  keepMicrophoneOpen,
  openMicrophone,
  releaseMicrophone,
  removeMicrophoneListener,
  restartMicrophone,
} from "./microphone.js";
import { describeMicrophoneError } from "./microphone-stream.js";
import { stopTuner } from "./tuner.js";
import { showTunerScreen } from "./tuner-screen.js";
import { openTunerWindow } from "./tuner-window.js";

provide({
  // Appelés par js/bridges/screens.js : onglets « met » et « tun ».
  showMetronomeScreen,
  showTunerScreen,
  stopOtherTools,
  // « Réviser » (js/bridges/practice.js)
  openTunerWindow,
  // Pour la reconnaissance et le dictaphone (js/bridges/audio.js).
  microphone: {
    open: openMicrophone,
    idle: idleMicrophone,
    keepOpen: keepMicrophoneOpen,
    release: releaseMicrophone,
    restart: restartMicrophone,
    getContext: getMicrophoneContext,
    getLevel: getMicrophoneLevel,
    addListener: addMicrophoneListener,
    removeListener: removeMicrophoneListener,
    isUsed: isMicrophoneUsed,
    describeError: describeMicrophoneError,
    createResampler,
    createWavBlob,
  },
});

mountMetronomeKeys();

/** Arrête les outils en marche quand on change d'onglet. */
function stopOtherTools(newTab) {
  if (newTab !== "met") stopMetronome();
  if (newTab !== "tun") stopTuner();
}
