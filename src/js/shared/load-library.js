/** Charge une bibliothèque de vendor/, seulement quand on en a besoin. */

/** `isLoaded` dit si elle est déjà là. Échoue sans connexion, si elle n'a jamais été chargée. */
export async function loadLibrary(path, isLoaded) {
  if (isLoaded()) return;
  await new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = path;
    script.addEventListener("load", resolve);
    script.addEventListener("error", () => reject(new Error("pas de connexion internet")));
    document.head.append(script);
  });
  if (!isLoaded()) throw new Error("bibliothèque invalide");
}
