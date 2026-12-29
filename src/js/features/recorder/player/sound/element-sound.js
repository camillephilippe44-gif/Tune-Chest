/**
 * Lecture par l'élément `<audio>` du navigateur : prête tout de suite, même pour un long fichier.
 * Un seul élément sert à toute l'appli : l'iPhone n'autorise que celui que la personne a lancé.
 *
 * Même usage que BufferSound : `play`, `pause`, `currentTime`, `duration`, `setSpeed`, `setLoop`…
 */
import { notify } from "../../../../bridges/common.js";
import { onSoundCopied } from "../../storage/stored-sounds.js";
import { createContext, createOutput, rampGain, wakeUp } from "../../../../shared/audio/output.js";
import workletSource from "./pitch-shift.worklet.js";

const FADE_OUT_MS = 20;
const FADE_IN_MS = 40;
const SEEK_TIMEOUT_MS = 900;
const SETTLE_MS = 60;
/** On revient au début de la boucle juste avant sa fin. */
const LOOP_MARGIN_SECONDS = 0.03;

/** `{ element, key, url, graph }` : l'élément audio, son fichier et sa sortie. */
let shared = null;

function getShared() {
  if (!shared) {
    const element = new Audio();
    element.preload = "auto";
    element.setAttribute("playsinline", "");
    element.hidden = true;
    document.body.append(element);
    shared = { element, key: "", url: "", graph: createGraph(element) };
  }
  return shared;
}

function createGraph(element) {
  try {
    const context = createContext();
    const source = context.createMediaElementSource(element);
    const output = createOutput(context);
    source.connect(output.input);
    const graph = { ...output, source, pitchShift: null, pitch: 1 };
    addPitchShift(graph);
    return graph;
  } catch (error) {
    console.warn("Lecture sans réglage de volume ni de hauteur", error);
    return null;
  }
}

async function addPitchShift(graph) {
  const { context, source, input } = graph;
  if (!context.audioWorklet) return;
  const script = new Blob([workletSource], { type: "text/javascript" });
  try {
    await context.audioWorklet.addModule(URL.createObjectURL(script));
  } catch (error) {
    console.warn("Transposition indisponible", error);
    return;
  }
  const node = new AudioWorkletNode(context, "pitch-shift", { outputChannelCount: [1] });
  node.parameters.get("ratio").value = graph.pitch;
  source.disconnect();
  source.connect(node);
  node.connect(input);
  graph.pitchShift = node;
}

/** Le fichier en cours de lecture vient d'être remplacé par une copie : on continue sur elle. */
onSoundCopied(({ id, blob }) => {
  if (!shared?.key.startsWith(`${id}|${blob.size}|`)) return;
  const { element, url } = shared;
  const { currentTime, paused, playbackRate } = element;
  shared.url = URL.createObjectURL(blob);
  element.src = shared.url;
  element.playbackRate = playbackRate;
  element.addEventListener("loadedmetadata", () => (element.currentTime = currentTime), {
    once: true,
  });
  if (!paused) element.play().catch((error) => console.warn("Reprise refusée", error));
  URL.revokeObjectURL(url);
});

/** Oublie l'élément audio quand l'iPhone le garde bloqué : le prochain sera neuf. */
export function resetElementSound() {
  if (!shared) return;
  shared.element.pause();
  shared.element.remove();
  shared.graph?.context.close().catch(() => {});
  shared = null;
}

/** Lâche le fichier lu, sans perdre l'élément audio que l'iPhone a autorisé. */
export function forgetElementFile() {
  if (!shared) return;
  shared.element.pause();
  shared.element.removeAttribute("src");
  shared.element.load();
  URL.revokeObjectURL(shared.url);
  Object.assign(shared, { key: "", url: "" });
}

export class ElementSound {
  constructor(recording) {
    const { id, blob, u: changedAt = 0, dur } = recording;
    this.shared = getShared();
    this.element = this.shared.element;
    this.knownDuration = dur || 1;
    this.loop = null;
    this.isSeeking = false;
    this.onStateChange = () => {};
    this.load(`${id}|${blob.size}|${changedAt}`, blob);
    this.element.onplay = () => this.onStateChange();
    this.element.onpause = () => this.onStateChange();
    this.element.onended = () => this.repeat();
  }

  load(key, blob) {
    if (this.shared.key === key) return;
    URL.revokeObjectURL(this.shared.url);
    this.shared.key = key;
    this.shared.url = URL.createObjectURL(blob);
    this.element.src = this.shared.url;
  }

  get duration() {
    const { duration } = this.element;
    return Number.isFinite(duration) && duration > 0 ? duration : this.knownDuration;
  }
  get isPaused() {
    return this.element.paused;
  }
  get currentTime() {
    return this.element.currentTime;
  }
  /** Avant la lecture des premiers octets, Safari oublie la place demandée : on la redonne. */
  set currentTime(time) {
    this.element.currentTime = time;
    if (this.element.readyState) return;
    const seek = () => (this.element.currentTime = time);
    this.element.addEventListener("loadedmetadata", seek, { once: true });
  }

  async wakeUp() {
    return !this.shared.graph || wakeUp(this.shared.graph.context);
  }
  play() {
    this.element.play().catch((error) => console.warn("Lecture refusée", error));
  }
  pause() {
    this.element.pause();
  }

  setVolume(volume) {
    const { graph } = this.shared;
    if (graph) graph.input.gain.value = volume;
    else this.element.volume = Math.min(1, volume);
  }

  /** `pitch` : rapport de fréquence, 2 pour une octave plus haut. */
  setSpeed(speed, pitch) {
    this.element.playbackRate = speed;
    this.element.preservesPitch = speed !== 1;
    this.element.webkitPreservesPitch = speed !== 1;
    const { graph } = this.shared;
    if (graph) graph.pitch = pitch;
    if (graph?.pitchShift) graph.pitchShift.parameters.get("ratio").value = pitch;
    else if (pitch !== 1 && !graph?.context.audioWorklet) {
      notify("La transposition n’est pas disponible sur ce navigateur.");
    }
  }

  /** Le navigateur fait lui-même le ralenti : une seule qualité. */
  setFine() {}

  /** `loop` : `{ start, end }`, ou `null`. */
  setLoop(loop) {
    this.loop = loop;
  }
  /** À appeler à chaque image : revient au début de la boucle quand elle est finie. */
  update() {
    if (!this.loop || this.isPaused || this.isSeeking || this.element.seeking) return;
    if (this.currentTime >= this.loop.end - LOOP_MARGIN_SECONDS) this.seekSmoothly(this.loop.start);
  }

  seekSmoothly(time) {
    this.isSeeking = true;
    this.fadeTo(0, FADE_OUT_MS);
    setTimeout(() => {
      const finish = () => {
        clearTimeout(timer);
        this.fadeTo(1, FADE_IN_MS);
        setTimeout(() => (this.isSeeking = false), SETTLE_MS);
      };
      const timer = setTimeout(finish, SEEK_TIMEOUT_MS);
      this.element.addEventListener("seeked", finish, { once: true });
      this.element.currentTime = time;
    }, FADE_OUT_MS);
  }
  fadeTo(value, milliseconds) {
    const { graph } = this.shared;
    if (graph) rampGain(graph.fade, value, milliseconds, graph.context);
  }

  repeat() {
    if (!this.loop) return;
    this.isSeeking = false;
    this.currentTime = this.loop.start;
    this.play();
  }
}
