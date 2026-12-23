/** À l'ouverture : garde les enregistrements que la fermeture de l'appli avait interrompus. */
import { toast } from "../../../bridges/common.js";
import { formatDuration } from "../format.js";
import { saveRecording } from "../storage/recordings.js";
import { findInterruptedRecordings, forgetInterruptedRecording } from "./rescue.js";
import { ABANDONED_AFTER_MS } from "./rescue-pieces.js";

const MIME = "audio/mpeg";
const SHORTEST_SECONDS = 1;

/** `onRecovered` : redessine la liste si elle est affichée. */
export function recoverInterruptedRecordings(onRecovered) {
  const recover = async () => {
    try {
      const interrupted = await findInterruptedRecordings();
      for (const one of interrupted) await keep(one);
      if (interrupted.length) onRecovered();
    } catch (error) {
      console.warn("Enregistrements interrompus", error);
    }
  };
  recover();
  // Appli rouverte tout de suite : la copie était encore trop récente pour être sûre.
  setTimeout(recover, ABANDONED_AFTER_MS + 5000);
}

async function keep(interrupted) {
  const { id, name, seconds, parts } = interrupted;
  if (seconds >= SHORTEST_SECONDS) {
    const blob = new Blob(parts, { type: MIME });
    const sound = { blob, mime: MIME, norm: 1 };
    await saveRecording({ id, t: Number(id), dur: seconds, name: `${name} (récupéré)`, ...sound });
    toast("⏺ Enregistrement récupéré", `${name} · ${formatDuration(seconds)}`);
  }
  await forgetInterruptedRecording(interrupted);
}
