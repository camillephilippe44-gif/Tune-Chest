/**
 * Autorise le son sur iPhone, même si le bouton « silencieux » est mis : un son muet joué en boucle,
 * lancé dans le geste de la personne, fait passer l'appli en mode lecture.
 */
const SAMPLE_RATE = 8000;
const HEADER_SIZE = 44;
const SILENCE = 128;

let silentAudio = null;

export function unlockSound() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = "playback";
    silentAudio ??= createSilentAudio();
    silentAudio.play()?.catch(() => {});
  } catch (error) {
    console.warn("Son non autorisé", error);
  }
}

export function pauseSilentAudio() {
  silentAudio?.pause();
}

/** Au retour dans l'appli, l'ancien lecteur ne marche plus : un nouveau sera créé. */
export function forgetSilentAudio() {
  if (!silentAudio) return;
  silentAudio.pause();
  silentAudio.removeAttribute("src");
  silentAudio.load();
  silentAudio = null;
}

function createSilentAudio() {
  const audio = document.createElement("audio");
  audio.setAttribute("playsinline", "");
  audio.loop = true;
  audio.src = URL.createObjectURL(createSilentWav());
  return audio;
}

/** Une seconde de silence, en WAV 8 bits. */
function createSilentWav() {
  const bytes = new Uint8Array(HEADER_SIZE + SAMPLE_RATE).fill(SILENCE);
  const view = new DataView(bytes.buffer);
  const writeText = (offset, text) =>
    bytes.set(
      [...text].map((letter) => letter.charCodeAt(0)),
      offset,
    );
  writeText(0, "RIFF");
  view.setUint32(4, 36 + SAMPLE_RATE, true);
  writeText(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true); // bits
  writeText(36, "data");
  view.setUint32(40, SAMPLE_RATE, true);
  return new Blob([bytes], { type: "audio/wav" });
}
