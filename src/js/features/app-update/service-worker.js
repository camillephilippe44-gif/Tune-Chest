/** Ouverture sans connexion : le navigateur garde une copie de l'appli (src/sw.js). */
export function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("sw.js", { updateViaCache: "none" })
      .catch((error) => console.warn("Ouverture hors ligne indisponible", error));
  });
}
