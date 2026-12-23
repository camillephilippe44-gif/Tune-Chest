/** Enregistre un fichier de texte : par le menu de partage du téléphone, sinon par téléchargement. */
const ADDRESS_LIFE_MS = 20000;

/** Rend `false` si c'est impossible. */
export async function saveTextFile(name, text) {
  const file = new File([text], name, { type: "text/plain" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      // Sans titre : l'iPhone l'enregistrerait comme un deuxième fichier.
      await navigator.share({ files: [file] });
      return true;
    } catch (error) {
      if (error.name === "AbortError") return true;
      console.warn("Partage refusé", error);
    }
  }
  return download(file);
}

/** Fait télécharger un fichier, ou l'ouvre dans un nouvel onglet sur certains téléphones. */
export function download(file) {
  try {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), ADDRESS_LIFE_MS);
    return true;
  } catch (error) {
    console.warn("Téléchargement impossible", error);
    return false;
  }
}
