/**
 * Données publiques de The Session, publiées sur GitHub. Si GitHub ne répond pas, on passe par un
 * miroir. Les gros fichiers y sont remplacés par une étiquette, et rangés à une troisième adresse.
 */
const REPOSITORY = "adactio/TheSession-data";
const GITHUB = `https://raw.githubusercontent.com/${REPOSITORY}/main/json/`;
const MIRROR = `https://cdn.jsdelivr.net/gh/${REPOSITORY}@main/json/`;
const LARGE_FILES = `https://media.githubusercontent.com/media/${REPOSITORY}/main/json/`;
const LABEL = /^version https:\/\/git-lfs/;
const LABEL_MAX_LENGTH = 2000;
const OPTIONS = { cache: "no-cache" };
const MEGABYTE = 1024 * 1024;

/** Rend le contenu d'un fichier JSON. `onProgress(mégaoctets)` pendant le téléchargement. */
export async function downloadJson(name, onProgress) {
  const response = await fetchLargeFile(name, await fetchFile(name));
  if (!onProgress || !response.body?.getReader) return response.json();
  return JSON.parse(await readWithProgress(response.body.getReader(), onProgress));
}

async function fetchFile(name) {
  let problem;
  try {
    const response = await fetch(GITHUB + name, OPTIONS);
    if (response.ok) return response;
    problem = `GitHub : erreur ${response.status}`;
  } catch {
    problem = "GitHub injoignable";
  }
  let response;
  try {
    response = await fetch(MIRROR + name, OPTIONS);
  } catch {
    throw new Error(`${problem} · miroir injoignable`);
  }
  if (!response.ok) throw new Error(`${problem} · miroir : erreur ${response.status}`);
  return response;
}

async function fetchLargeFile(name, response) {
  const length = Number(response.headers.get("content-length"));
  if (!length || length >= LABEL_MAX_LENGTH) return response;
  if (!LABEL.test(await response.clone().text())) return response;
  const file = await fetch(LARGE_FILES + name, OPTIONS);
  if (!file.ok) throw new Error(`fichier LFS : erreur ${file.status}`);
  return file;
}

async function readWithProgress(reader, onProgress) {
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done: isFinished, value } = await reader.read();
    if (isFinished) return new Blob(chunks).text();
    chunks.push(value);
    size += value.length;
    onProgress((size / MEGABYTE).toFixed(1));
  }
}

/** Raison d'un échec, à écrire après « Mise à jour impossible : ». */
export function describeDownloadError(error) {
  const text = String(error?.message || error || "");
  if (!navigator.onLine) return "pas de connexion internet";
  if (/quota/i.test(text)) return "plus assez de place sur l’appareil";
  if (/memory|mémoire/i.test(text)) return "mémoire insuffisante";
  return text.slice(0, 120);
}
