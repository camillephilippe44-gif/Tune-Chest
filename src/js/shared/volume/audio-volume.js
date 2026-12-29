/**
 * Barre de volume d'un élément `<audio>`. Sur iPhone, une page ne change pas son volume, même si
 * Safari dit le contraire : le son passe alors par une sortie à soi, seulement si le volume n'est
 * pas celui d'origine. Un site qui ne partage pas son fichier donnerait un silence : pas de barre.
 */
import { createContext, createOutput } from "../audio/output.js";
import { isAppleMobile } from "../device.js";
import { createVolumeBar } from "./volume-bar.js";
import { getVolume, LOUDEST } from "./volume-setting.js";

let output = null;

function getOutput() {
  if (!output || output.context.state === "closed") output = createOutput(createContext());
  return output;
}

/** `isShared` : fichier de l'appareil, ou site qui le partage (`crossorigin` est déjà mis). */
export function createAudioVolume(audio, { isShared }) {
  const isSettable = !isAppleMobile();
  if (!isShared && !isSettable) return null;
  let source = null;

  /** Une sortie encore bloquée couperait le son : l'iPhone ne l'ouvre qu'à la fin d'un toucher. */
  const connect = () => {
    const { context, input } = getOutput();
    if (source || context.state !== "running") return;
    source = context.createMediaElementSource(audio);
    source.connect(input);
    audio.volume = 1;
  };
  const apply = () => {
    const volume = getVolume();
    const isDirect = !source && ((isSettable && volume <= 1) || volume === 1);
    if (!isShared || isDirect) {
      audio.volume = Math.min(1, volume);
      return;
    }
    const { context, input } = getOutput();
    input.gain.value = volume;
    context
      .resume()
      .then(connect)
      .catch((error) => console.warn(error));
  };
  audio.addEventListener("play", apply);
  apply();
  return createVolumeBar(apply, { max: isShared ? LOUDEST : 1 });
}
