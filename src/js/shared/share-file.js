/** Envoie un son ou une vidéo : feuille de partage du téléphone, ou téléchargement. */
const KEEP_URL_MS = 4000;

export async function shareFile(blob, fileName, mime) {
  const files = [new File([blob], fileName, { type: mime })];
  if (navigator.canShare?.({ files })) {
    try {
      await navigator.share({ files });
      return;
    } catch (error) {
      if (error.name === "AbortError") return;
      console.warn("Partage impossible : téléchargement", error);
    }
  }
  download(blob, fileName);
}

function download(blob, fileName) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), KEEP_URL_MS);
}
