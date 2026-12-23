/** Pont vers le dictaphone (js/features/recorder/) : fichiers audio joints et leur lecteur. */
/* global DIC, ATTM, ACC, attFind, xpOpen, dicImport */

/** Types de fichiers audio acceptés par un champ « fichier ». */
export const listAudioFileTypes = () => ACC;

/** Premier enregistrement joint à cette clé : tout de suite si la liste est lue, sinon plus tard. */
export function findKnownAttachment(key) {
  if (ATTM) return ATTM.get(key)?.[0];
  return attFind(key).then(([recording]) => recording);
}
/** Ouvre le lecteur du dictaphone ; `startsNow` lance le son. */
export const openRecording = (recording, startsNow) => xpOpen(recording, startsNow);
/** Garde un fichier audio sur l'appareil, joint à cette clé. Rend l'enregistrement, ou rien. */
export const importRecording = (file, key) => dicImport(file, { att: key });
export const pauseRecording = () => DIC.au?.pause();
