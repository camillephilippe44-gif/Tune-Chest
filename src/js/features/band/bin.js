/**
 * Corbeille du groupe : ce qu'un membre retire y attend 90 jours, et chaque membre peut le
 * restaurer. Un élément : `{ id, k: nature, it: contenu, by, at }`.
 */
import { saveData, toast, translate } from "../../bridges/common.js";
import { createId, getMyPseudo } from "../../bridges/sharing.js";
import { copyData } from "../../shared/lists.js";
import { logActivity, REMOVED, RESTORED } from "./activity.js";
import { getSetName } from "./repertoire/sets.js";

const KEPT_DURATION_MS = 90 * 24 * 3600 * 1000;

export const SONG = "c";
export const SET = "s";
export const TUNE = "m";
export const SETLIST = "l";

const KINDS = {
  [SONG]: { list: "songs", icon: "🎵" },
  [SET]: { list: "zs", icon: "🎤" },
  [TUNE]: { list: "rt", icon: "🎶" },
  [SETLIST]: { list: "sls", icon: "📋" },
};

export const getKindIcon = (kind) => KINDS[kind].icon;
export const getItemName = (band, { k: kind, it: item }) =>
  kind === SET ? getSetName(band, item) : item.title || item.name || "?";

export function moveToBin(band, kind, item) {
  const { list } = KINDS[kind];
  band[list] = (band[list] || []).filter((other) => other !== item);
  const entry = {
    id: createId(),
    k: kind,
    it: copyData(item),
    by: getMyPseudo() || "",
    at: new Date().toISOString(),
  };
  band.bin = [...(band.bin || []), entry];
  const name = getItemName(band, entry);
  logActivity(band, { action: REMOVED, kind, name, binId: entry.id });
  saveData();
  toast(
    `🗑 « ${name} » ${translate("dans la corbeille du groupe")}`,
    translate("Chaque membre peut la restaurer."),
  );
}

export function restoreFromBin(band, id) {
  const entry = band.bin?.find((other) => other.id === id);
  if (!entry) return;
  const { list } = KINDS[entry.k];
  band[list] ??= [];
  if (!band[list].some((item) => item.id === entry.it.id)) band[list].push(entry.it);
  band.bin = band.bin.filter((other) => other !== entry);
  const name = getItemName(band, entry);
  logActivity(band, { action: RESTORED, kind: entry.k, name });
  saveData();
  toast(`↩ « ${name} » ${translate("restauré")}`, "");
}

export function deleteFromBin(band, entry) {
  band.bin = band.bin.filter((other) => other !== entry);
  saveData();
}

/** Retire ce qui est dans la corbeille depuis plus de 90 jours. */
export function emptyOldBin(band) {
  const isRecent = ({ at }) => Date.now() - new Date(at) <= KEPT_DURATION_MS;
  if (!band.bin || band.bin.every(isRecent)) return;
  band.bin = band.bin.filter(isRecent);
  saveData();
}
