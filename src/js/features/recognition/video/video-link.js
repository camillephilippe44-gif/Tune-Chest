/** Lien YouTube collé : la vidéo joue dans la page et le micro l'écoute par le haut-parleur. */
import { openMicrophone } from "../../../bridges/audio.js";
import { completeLink, describeLink, YOUTUBE } from "../../../shared/links.js";
import { followPlayer } from "../../../shared/youtube/player.js";
import { isRecording, stopRecording } from "../recording/recorder.js";
import { recognition } from "../state.js";
import { render } from "../templates.js";

const LISTEN = "🎙 Écouter la vidéo";
const CANCEL = "✕ Annuler";
const STOP = "⏹ Arrêter";
const NOT_YOUTUBE =
  "Seuls les liens YouTube se lisent ici. Pour les autres, enregistre l’écran (voir ci-dessus).";
const REFUSED = "Cette vidéo ne peut pas être lue ici. Enregistre l’écran (voir ci-dessus).";
const TOUCH_PLAY = "Micro prêt. Si la vidéo ne démarre pas, touche ▶ sur l’image.";

/**
 * `startRecording({ prepare, shouldStop })` enregistre, puis reconnaît (../screen.js).
 */
export function mountVideoLink({ link, message, player }, startRecording) {
  let followed = null;
  let shown = "";
  link.addEventListener("input", () => {
    const text = link.value.trim();
    const { site, source } = (text && describeLink(completeLink(text))) || {};
    const isReadable = site === YOUTUBE && Boolean(source);
    message.textContent = text && !isReadable ? NOT_YOUTUBE : "";
    if (isReadable && source === shown) return;
    shown = isReadable ? source : "";
    followed?.stop();
    player.replaceChildren();
    if (isReadable) followed = showVideo(source);
  });

  function showVideo(source) {
    const { content, refs } = render("video");
    const video = followPlayer(refs.frame, () => (message.textContent = REFUSED));
    refs.frame.src = `${source}&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
    refs.listen.addEventListener("click", createListener(refs.listen, video));
    player.append(content);
    return video;
  }

  /** Un seul bouton : écouter, puis annuler tant que la vidéo ne joue pas, puis arrêter. */
  function createListener(button, video) {
    let isWaiting = false;
    const prepare = async () => {
      // D'abord le micro : sur iPhone, l'ouvrir pendant la lecture couperait la vidéo.
      await openMicrophone();
      message.textContent = TOUCH_PLAY;
      video.play();
      const isPlaying = await video.waitForPlaying(() => !isWaiting);
      isWaiting = false;
      message.textContent = "";
      if (isPlaying) button.textContent = STOP;
      return isPlaying;
    };
    return async () => {
      if (isWaiting) {
        isWaiting = false;
        return;
      }
      if (isRecording()) {
        stopRecording();
        return;
      }
      if (recognition.isBusy) return;
      isWaiting = true;
      button.textContent = CANCEL;
      await startRecording({ prepare, shouldStop: video.isStopped });
      isWaiting = false;
      video.pause();
      button.textContent = LISTEN;
    };
  }
}
