/** Bouton « Compresser les WAV » : dans le dictaphone, et dans l'écran Stockage. */
import { notify, toast } from "../../../bridges/common.js";
import { compressRecording } from "../audio/compress.js";
import { isWav } from "../format.js";
import { isScanning } from "../recognition/scan.js";
import { render } from "./templates.js";

const MEGABYTE = 1048576;

/** Vide s'il n'y a rien à compresser. `redraw` : appelée à la fin. */
export function createCompression(recordings, redraw) {
  const wavFiles = recordings.filter((one) => isWav(one) && !isScanning(one.id));
  if (!wavFiles.length) return "";
  const { content, refs } = render("compress-all");
  mountCompression(refs.compressAll, wavFiles, redraw);
  return content;
}

function mountCompression(button, recordings, redraw) {
  const count = recordings.length;
  button.textContent = `🗜 Compresser les WAV (${count})`;
  button.addEventListener("click", async () => {
    button.disabled = true;
    let done = 0;
    let freedBytes = 0;
    for (const [index, { id, blob }] of recordings.entries()) {
      button.textContent = `🗜 ${index + 1} / ${count}…`;
      const compressed = await compressRecording(id);
      if (!compressed) continue;
      done++;
      freedBytes += blob.size - compressed.blob.size;
    }
    const freed = Math.round(freedBytes / MEGABYTE);
    toast("🗜 Compression terminée", `${done} / ${count} · ${freed} Mo libérés`);
    if (!done) notify("Compression impossible sur cet appareil.");
    redraw();
  });
}
