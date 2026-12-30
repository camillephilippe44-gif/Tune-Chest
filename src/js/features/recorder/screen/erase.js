/** Efface un enregistrement et tout ce qui en dépend : reconnaissance, passages, carte dépliée. */
import { saveData } from "../../../bridges/common.js";
import { forgetState } from "../player/state.js";
import { forgetScan } from "../recognition/scan-store.js";
import { stopScan } from "../recognition/scan.js";
import { removeRecordingFromTunes } from "../recognition/tune-links.js";
import { deleteRecording } from "../storage/recordings.js";
import { closeCard } from "./open-cards.js";

export async function eraseRecording(id) {
  await deleteRecording(id);
  stopScan(id);
  forgetScan(id);
  if (removeRecordingFromTunes(id)) saveData();
  closeCard(id);
  forgetState(id);
}
