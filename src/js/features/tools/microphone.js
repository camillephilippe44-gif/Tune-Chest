/**
 * Micro : un seul flux et un seul contexte audio pour toute l'appli (accordeur, dictaphone,
 * reconnaissance). Les échantillons sont lus directement : MediaRecorder se bloque sur iPhone.
 */
import { createReader } from "./microphone-reader.js";
import { acquireStream } from "./microphone-stream.js";

const ANALYSED_SAMPLES = 4096;
const LEVEL_SAMPLES = 1024;
const UNMUTE_DELAY_MS = 1200;
/** Un micro qui se réveille donne du son en moins d'une demi-seconde. */
const WAKE_DELAY_MS = 700;
const WAKE_CHECK_MS = 50;

/** Fonctions qui reçoivent chaque bloc : `(échantillons, débit)`. */
const listeners = new Set();
let stream = null;
let context = null;
let source = null;
/** Flux auquel les branchements sont faits. */
let connectedId = null;
let analyser = null;
let processor = null;

export const addMicrophoneListener = (listener) => listeners.add(listener);
export const removeMicrophoneListener = (listener) => listeners.delete(listener);
export const hasMicrophoneListeners = () => listeners.size > 0;

/** L'accordeur lit le micro sans écouter les blocs : il se déclare ici quand il tourne. */
let isTunerRunning = false;
export function setTunerRunning(isRunning) {
  isTunerRunning = isRunning;
}
export const isMicrophoneUsed = () => isTunerRunning || hasMicrophoneListeners();

/** Un enregistrement est en cours : le micro ne doit être rendu ni en veille ni derrière une autre appli. */
let isKeptOpen = false;
export function keepMicrophoneOpen(isKept) {
  isKeptOpen = isKept;
}

const getTracks = () => stream?.getAudioTracks() ?? [];
const isLive = (track) => track.readyState === "live";
const isReady = () => getTracks().some((track) => isLive(track) && !track.muted);

/** Ouvre le micro, ou le réveille s'il est déjà ouvert. Échoue si la personne le refuse. */
export async function openMicrophone() {
  allowRecording();
  if (!context || context.state === "closed") {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    // De plus grandes réserves de son : un téléphone lent ne fait plus de trous.
    context = new AudioContext({ latencyHint: "playback" });
  }
  // Sans attendre : l'iPhone n'accepte cet appel que dans le geste de la personne.
  const resumed = context.resume().catch(() => {});
  if (!isReady() && getTracks().some(isLive)) await waitForUnmute();
  if (!isReady()) {
    releaseMicrophone();
    stream = await acquireStream();
  }
  await resumed;
  if (context.state !== "running") await context.resume().catch(() => {});

  const isWakingUp = connectedId === stream.id && getTracks().some((track) => !track.enabled);
  setTracksEnabled(true);
  if (connectedId !== stream.id || !processor) await connect();
  else if (isWakingUp && !(await hasSound())) await replaceStream();
  return stream;
}

/** Le micro gardé en veille ne se réveille pas : on en redemande un, une seule fois. */
async function replaceStream() {
  releaseMicrophone();
  stream = await acquireStream();
  await connect();
}

/** Un vrai micro donne toujours un peu de bruit : des zéros partout, c'est un micro endormi. */
async function hasSound() {
  const samples = new Float32Array(ANALYSED_SAMPLES);
  for (let waited = 0; waited < WAKE_DELAY_MS; waited += WAKE_CHECK_MS) {
    await new Promise((resolve) => setTimeout(resolve, WAKE_CHECK_MS));
    if (!stream) return true;
    readMicrophone(samples);
    if (samples.some((sample) => sample !== 0)) return true;
  }
  return false;
}

function allowRecording() {
  try {
    const session = navigator.audioSession;
    if (session && session.type !== "play-and-record") session.type = "play-and-record";
  } catch (error) {
    console.warn("Session audio", error);
  }
}

/** Après une interruption (appel…), l'iPhone rend parfois le micro tout seul. */
function waitForUnmute() {
  const [track] = getTracks();
  if (!track?.muted) return Promise.resolve();
  return new Promise((resolve) => {
    setTimeout(resolve, UNMUTE_DELAY_MS);
    track.addEventListener("unmute", resolve, { once: true });
  });
}

async function connect() {
  disconnect();
  forgetMicrophoneSource();
  const { id } = stream;
  const reader = await createReader(context, receiveBlock);
  // Fermé, rouvert, ou déjà branché par une autre demande pendant la préparation.
  if (stream?.id !== id || connectedId === id) return;
  processor = reader;
  source = context.createMediaStreamSource(stream);
  analyser = context.createAnalyser();
  analyser.fftSize = ANALYSED_SAMPLES;
  // Le traitement ne tourne que s'il est relié à la sortie : on l'y relie, volume à zéro.
  const silence = context.createGain();
  silence.gain.value = 0;
  source.connect(analyser);
  source.connect(processor);
  processor.connect(silence);
  silence.connect(context.destination);

  connectedId = id;
  for (const track of getTracks()) track.addEventListener("ended", forgetMicrophoneSource);
}

function receiveBlock(samples, sampleRate) {
  if (isCutOff(samples)) return;
  for (const listener of listeners) notifyListener(listener, samples, sampleRate);
}

/** Coupé par l'iPhone, le micro peut continuer à envoyer des blocs vides : ce n'est pas du son. */
const isCutOff = (samples) => !isReady() && samples.every((sample) => sample === 0);

function notifyListener(listener, samples, sampleRate) {
  try {
    listener(samples, sampleRate);
  } catch (error) {
    console.error(error);
  }
}

function disconnect() {
  source?.disconnect();
  processor?.disconnect();
}

/** Le prochain usage refera les branchements. */
function forgetMicrophoneSource() {
  connectedId = null;
}

/**
 * Éteint le micro sans le fermer, si plus personne ne s'en sert : le rallumer ne redemande pas
 * l'autorisation, alors que l'iPhone la redemande pour un micro rouvert.
 */
export function idleMicrophone() {
  if (!isMicrophoneUsed()) setTracksEnabled(false);
}
function setTracksEnabled(isEnabled) {
  for (const track of getTracks()) track.enabled = isEnabled;
}

/** Rend le micro à l'iPhone. */
export function releaseMicrophone() {
  source?.disconnect();
  source = null;
  for (const track of stream?.getTracks() ?? []) track.stop();
  stream = null;
}
function closeContext() {
  if (context && context.state !== "closed") context.close().catch(() => {});
  context = null;
}

/** Ferme tout : flux, branchements et contexte audio. */
export function resetMicrophone() {
  releaseMicrophone();
  processor?.disconnect();
  processor = null;
  forgetMicrophoneSource();
  closeContext();
}

/** Repart de zéro : l'iPhone ne ranime pas toujours un micro ou un contexte interrompu. */
export function restartMicrophone() {
  resetMicrophone();
  return openMicrophone();
}

export const getMicrophoneContext = () => context;
export const getMicrophoneState = () => context?.state;
export const getSampleRate = () => context.sampleRate;
export const getMicrophoneName = () => getTracks()[0]?.label || "";
/** Remplit `samples` avec les derniers sons captés. */
export const readMicrophone = (samples) => analyser.getFloatTimeDomainData(samples);

const levelSamples = new Float32Array(LEVEL_SAMPLES);
/** Volume capté en ce moment, de 0 à 1. */
export function getMicrophoneLevel() {
  if (!analyser) return 0;
  readMicrophone(levelSamples);
  const energy = levelSamples.reduce((sum, sample) => sum + sample * sample, 0);
  return Math.sqrt(energy / levelSamples.length);
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    // L'iPhone garderait le micro ouvert, voyant orange allumé, derrière une autre appli.
    if (isKeptOpen) return;
    releaseMicrophone();
    closeContext();
  } else if (context && context.state !== "running") {
    context.resume().catch(() => {});
  }
});
