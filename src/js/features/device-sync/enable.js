/** Active la synchro sur cet appareil. */
import { describeError, notify, toast } from "../../shared/legacy.js";
import { getAccount, updateAccount } from "../../shared/legacy-account.js";
import { writeBase } from "./base.js";
import { readContent } from "./content.js";
import { askToMerge } from "./questions.js";
import { countTunes } from "./safety.js";
import { fetchVersion } from "./server.js";
import { syncNow } from "./sync.js";

/** Rend `true` si la synchro est en marche et a réussi son premier échange. */
export async function enableSync() {
  if (!getAccount()) return false;
  let remote;
  try {
    remote = await fetchVersion();
  } catch (error) {
    notify(describeError(error));
    return false;
  }
  const deviceCount = countTunes(readContent());
  const mustChoose = remote && deviceCount > 0;
  const replacesDevice = mustChoose && !(await askToMerge(deviceCount, countTunes(remote.data)));
  updateAccount({ sync: true });
  writeBase(null);
  const isDone = await syncNow({ isFirst: true, replacesDevice });
  if (isDone) {
    toast("🔄 Synchronisation activée", "Tes appareils connectés à ce compte restent à jour");
  }
  return isDone;
}
