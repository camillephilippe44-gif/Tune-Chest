/** Fichier de sauvegarde complète : écriture, lecture, date de la dernière sauvegarde. */
import {
  buildFullBackup,
  isBandFile,
  readStored,
  restoreFullBackup,
  writeStored,
} from "../../bridges/common.js";
import { saveTextFile } from "../../shared/save-file.js";

const FORMAT = "tune-chest-full";
const STORAGE_NAME = "_bk";

/** Propose d'enregistrer le fichier. Rend `false` si l'appareil ne sait pas le faire. */
export async function saveBackupFile() {
  const day = new Date().toISOString().slice(0, 10);
  const name = `tune-chest-sauvegarde-${day}.json`;
  const isSaved = await saveTextFile(name, JSON.stringify(buildFullBackup()));
  if (isSaved) writeStored(STORAGE_NAME, Date.now());
  return isSaved;
}

/** Date de la dernière sauvegarde faite depuis cet appareil ; 0 s'il n'y en a pas. */
export const getLastBackupDate = () => Number(readStored(STORAGE_NAME)) || 0;

/**
 * Lit un fichier. Rend `{ backup }`, `{ bandFile }` pour un groupe seul, ou `{ error }` avec un
 * message à afficher.
 */
export function parseBackup(text) {
  let backup;
  try {
    backup = JSON.parse(text);
  } catch {
    return { error: "Fichier illisible." };
  }
  if (isBandFile(backup)) return { bandFile: backup };
  if (backup?.app !== FORMAT || !Array.isArray(backup.S?.tunes)) {
    return { error: "Ce n’est pas une sauvegarde complète de ReelMate." };
  }
  return { backup };
}

/** Remplace le catalogue, puis recharge l'appli. */
export function restoreBackup(backup) {
  if (restoreFullBackup(backup)) location.reload();
}
