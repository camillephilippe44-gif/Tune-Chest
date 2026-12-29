/**
 * Lecteur d'un lien. Les vidéos YouTube et les services de musique s'ouvrent dans leur appli ;
 * un enregistrement audio se lit ici. Si le fichier a déjà été importé dans le dictaphone, c'est
 * le lecteur du dictaphone qui s'ouvre (vitesse, boucle A-B).
 */
import { followPanelSize, releasePanelSpace } from "../../shared/bottom-panel.js";
import { loadTemplates, setCssVariables } from "../../shared/dom.js";
import { stopPlayback, translate } from "../../bridges/common.js";
import {
  listAudioFileTypes,
  findKnownAttachment,
  importRecording,
  openRecording,
  pauseRecording,
} from "../../bridges/recorder.js";
import { isDriveVideo } from "../../shared/google-drive.js";
import { AUDIO, describeLink, EXTERNAL, GOOGLE_DRIVE, YOUTUBE } from "../../shared/links.js";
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

/** Réponse immédiate si possible : Safari ne lance le son que pendant le toucher. */
export function openLink(url, name) {
  const link = describeLink(url);
  if (!link || link.kind === EXTERNAL || link.site === YOUTUBE) {
    window.open(url, "_blank", "noopener");
    return;
  }
  const open = (recording) => {
    if (recording) openRecording(recording, true);
    else openPlayer(url, name, link);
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
  else refs.player.replaceWith(createMedia(link, () => (refs.error.hidden = false)));
  refs.error.textContent = CANNOT_READ;
  mountImport(refs, url, isDrive);
  document.body.append(refs.panel);
  followPanelSize(refs.panel, () => fitDriveFrame(refs.panel));
}

/** Le fichier lui-même, sans deuxième toucher ; sinon (vidéo, clé refusée) le lecteur du site. */
function mountDirectAudio({ panel, player, driveHelp }, link) {
  const showDrivePlayer = () => {
    if (!audio.isConnected) return;
    audio.pause();
    audio.replaceWith(createMedia(link));
    driveHelp.hidden = false;
    fitDriveFrame(panel);
  };
  const audio = createAudio(link.direct, showDrivePlayer);
  player.replaceWith(audio);
  isDriveVideo(link.direct).then((isVideo) => isVideo && showDrivePlayer());
}

function createAudio(source, onError) {
  const { audio } = render("audio").refs;
  audio.src = source;
  audio.addEventListener("error", () => audio.isConnected && onError());
  // À la fin, « ■ » redevient « ▶ » ; le lecteur reste ouvert pour réécouter.
  audio.addEventListener("ended", () => refreshListenButtons());
  audio.addEventListener("play", () => refreshListenButtons(getPlayer()?.dataset.url));
  return audio;
}

function createMedia(link, onError) {
  if (link.kind === AUDIO) return createAudio(link.source, onError);
  const { content, refs } = render(link.site === GOOGLE_DRIVE ? "drive-frame" : "site-frame");
  refs.frame.src = link.source;
  if (link.site !== GOOGLE_DRIVE) setCssVariables(refs.frame, { "--height": `${link.height}px` });
  return content;
}

/** Importer le même fichier dans le dictaphone donne la vitesse et la boucle A-B. */
function mountImport({ importing, importLabel, file }, url, isDrive) {
  const label = importLabel.textContent;
  importing.title = isDrive
    ? "Choisis le même fichier dans l’appli Google Drive"
    : "Choisis le fichier sur ton appareil";
  file.accept = listAudioFileTypes();
  file.addEventListener("change", async () => {
    const [chosen] = file.files;
    file.value = "";
    if (!chosen) return;
    importLabel.textContent = translate("Lecture du fichier…");
    const recording = await importRecording(chosen, toAttachmentKey(url));
    if (recording) openRecording(recording);
    else importLabel.textContent = translate(label);
  });
}
