/**
 * Lecture directe d'un fichier Google Drive partagé par lien, par la voie officielle de Google.
 * La clé est publique, comme dans tout site : Google ne l'accepte que depuis l'adresse de ReelMate,
 * et seulement pour lire Google Drive. Ailleurs (essai sur un ordinateur), elle est refusée.
 */
const PUBLIC_KEY = "AIzaSyCJ1MQQY10-DMNtmNm0xvQACuD3fp7llig";
const FILES = "https://www.googleapis.com/drive/v3/files";

export const getDriveFileUrl = (id) => `${FILES}/${id}?alt=media&key=${PUBLIC_KEY}`;

/** Vrai si ce fichier est une vidéo ; faux si ce n'en est pas une, ou si Google ne répond pas. */
export async function isDriveVideo(fileUrl) {
  try {
    const response = await fetch(fileUrl.replace("alt=media", "fields=mimeType"));
    const { mimeType = "" } = await response.json();
    return mimeType.startsWith("video/");
  } catch {
    return false;
  }
}

/** Le fichier audio entier, en mémoire, ou `null` si Google le refuse ou si c'est une vidéo. */
export async function downloadDriveAudio(fileUrl, name) {
  const stop = new AbortController();
  try {
    const response = await fetch(fileUrl, { signal: stop.signal, cache: "no-store" });
    const type = response.headers.get("content-type") || "";
    if (response.ok && !type.startsWith("video/")) {
      return new File([await response.blob()], name, { type });
    }
    stop.abort();
  } catch (error) {
    console.warn("Lecture impossible", error);
  }
  return null;
}
