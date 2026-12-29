/**
 * Lecteur d'un lien. Les vidéos YouTube et les services de musique s'ouvrent dans leur appli ;
 * un enregistrement audio se lit ici, dans un lecteur condensé. Si le fichier a déjà été importé dans
 * le dictaphone, c'est le lecteur du dictaphone qui s'ouvre (vitesse, boucle A-B).
 */
import { followPanelSize, releasePanelSpace } from "../../shared/bottom-panel.js";
import { loadTemplates, setCssVariables } from "../../shared/dom.js";
import { stopPlayback } from "../../bridges/common.js";
import {
  findKnownAttachment,
  openRecording,
  openTemporaryRecording,
  pauseBottomRecording,
  pauseRecording,
} from "../../bridges/recorder.js";
import { isDriveVideo } from "../../shared/google-drive.js";
import { AUDIO, describeLink, EXTERNAL, GOOGLE_DRIVE, YOUTUBE } from "../../shared/links.js";
import { mountMiniAudio } from "./direct-audio.js";
import { mountImportButton } from "./import-button.js";
import html from "./link-player.html";
import {
  isListening,
  prepareListenButton,
  refreshListenButtons,
  showListening,
} from "./listen-button.js";
import { fitDriveFrame } from "./size.js";

const render = loadTemplates(html);
const PLAYER_ID = "zply";
const CANNOT_READ =
  "Lecture impossible ici : vérifie que le lien est public et qu’il mène bien à un fichier " +
  "audio, ou touche « Ouvrir le lien ».";

const getPlayer = () => document.getElementById(PLAYER_ID);

/**
 * Réponse immédiate si possible : Safari ne lance le son que pendant le toucher. `isPaused` : le
 * lecteur s'ouvre tout prêt, sans jouer.
 */
export function openLink(url, name, { isPaused = false } = {}) {
  const link = describeLink(url);
  if (!link || link.kind === EXTERNAL || link.site === YOUTUBE) {
    window.open(url, "_blank", "noopener");
    return;
  }
  const open = (recording) => {
    if (recording) openRecording(recording, !isPaused);
    else openPlayer(url, name, link);
    if (isPaused) keepQuiet();
    rememberLink(url);
  };
  const known = findKnownAttachment(toAttachmentKey(url));
  if (known instanceof Promise) known.then(open);
  else open(known);
}

/** Le lecteur ouvert, celui-ci ou celui du dictaphone, retient son lien pour les boutons « ■ ». */
function rememberLink(url) {
  const player = getPlayer();
  if (player) player.dataset.url = url;
  refreshListenButtons(player?.dataset.url);
}

/** Un bouton qui ouvre le lecteur sur ce lien, puis le ferme : `{ url, name, hasLabel }`. */
export function bindListenButton(button, { url, name, hasLabel }) {
  prepareListenButton(button, { url, hasLabel });
  showListening(button, getPlayer()?.dataset.url);
  button.addEventListener("click", () => {
    if (isListening(button)) closePlayer();
    else openLink(url, name);
  });
}

/** Avant tout son : l'élément audio vient d'être créé. */
function keepQuiet() {
  const audio = getPlayer()?.querySelector("audio");
  if (!audio) return;
  audio.autoplay = false;
  audio.preload = "metadata";
}

/** Le lecteur reste ouvert, à sa place dans l'enregistrement. */
export function pausePlayer() {
  getPlayer()?.querySelector("audio")?.pause();
  pauseBottomRecording();
}

/** Lecture ou pause du lien ouvert ; rend `false` s'il n'y a pas de son à soi (Drive, SoundCloud…). */
export function togglePlayer() {
  const audio = getPlayer()?.querySelector("audio");
  if (!audio) return false;
  if (audio.paused) audio.play().catch((error) => console.warn("Lecture refusée", error));
  else audio.pause();
  return true;
}

const toAttachmentKey = (url) => `u:${url}`;

export function closePlayer() {
  const player = getPlayer();
  if (!player) return;
  if (player.dataset.rec) pauseRecording();
  releasePanelSpace();
  player.querySelector("audio")?.pause();
  player.remove();
  refreshListenButtons();
}

function openPlayer(url, name, link) {
  closePlayer();
  stopPlayback();
  const { refs } = render("link-player");
  refs.name.textContent = name || link.site;
  refs.link.href = url;
  refs.close.addEventListener("click", closePlayer);
  const isDrive = link.site === GOOGLE_DRIVE;
  refs.driveHelp.hidden = !isDrive || Boolean(link.direct);
  if (link.direct) mountDirectAudio(refs, link);
  else showMedia(refs, link, () => (refs.error.hidden = false));
  refs.error.textContent = CANNOT_READ;
  const source = {
    key: toAttachmentKey(url),
    name: name || link.site,
    direct: link.direct,
    isDrive,
  };
  mountImportButton(refs, source, (recording) => {
    if (recording.isTemporary) openTemporaryRecording(recording, getListening(refs.panel));
    else openRecording(recording);
    rememberLink(url);
  });
  document.body.append(refs.panel);
  followPanelSize(refs.panel, () => fitDriveFrame(refs.panel));
}

/** Le fichier lui-même, sans deuxième toucher ; sinon (vidéo, clé refusée) le lecteur du site. */
function mountDirectAudio(refs, link) {
  let audio = null;
  const showDrivePlayer = () => {
    if (!audio.isConnected) return;
    audio.pause();
    showMedia(refs, link);
    refs.driveHelp.hidden = false;
    refs.settings.hidden = true;
    refs.importing.hidden = false;
    fitDriveFrame(refs.panel);
  };
  const start = (onError, options) => {
    audio = createAudio(link.direct, onError, options);
    showAudio(refs, audio);
  };
  // Si Google ne permet pas de traiter le son, on le lit tel quel, comme n'importe quel lien.
  start(() => start(showDrivePlayer), { isShared: true });
  isDriveVideo(link.direct).then((isVideo) => isVideo && showDrivePlayer());
}

/** Moment écouté, pour continuer dans l'autre lecteur : `{ time, isPlaying }`. */
function getListening(panel) {
  const audio = panel.querySelector("audio");
  return { time: audio?.currentTime || 0, isPlaying: Boolean(audio) && !audio.paused };
}

function showAudio({ panel, media }, audio) {
  panel.classList.add("mini");
  media.replaceChildren(mountMiniAudio(audio));
}

function showMedia(refs, link, onError) {
  if (link.kind === AUDIO) {
    showAudio(refs, createAudio(link.source, onError));
    return;
  }
  refs.panel.classList.remove("mini");
  refs.media.replaceChildren(createFrame(link));
}

/** `isShared` : le site laisse ReelMate traiter le son, pour régler son volume (Google Drive). */
function createAudio(source, onError, { isShared = false } = {}) {
  const { audio } = render("audio").refs;
  if (isShared) audio.crossOrigin = "anonymous";
  audio.src = source;
  audio.addEventListener("error", () => audio.isConnected && onError());
  // À la fin, « ■ » redevient « ▶ » ; le lecteur reste ouvert pour réécouter.
  audio.addEventListener("ended", () => refreshListenButtons());
  audio.addEventListener("play", stopPlayback);
  audio.addEventListener("play", () => refreshListenButtons(getPlayer()?.dataset.url));
  return audio;
}

function createFrame(link) {
  const { content, refs } = render(link.site === GOOGLE_DRIVE ? "drive-frame" : "site-frame");
  refs.frame.src = link.source;
  if (link.site !== GOOGLE_DRIVE) setCssVariables(refs.frame, { "--height": `${link.height}px` });
  return content;
}
