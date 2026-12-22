/**
 * Installation proposée par le navigateur (Chrome, Edge). Il prévient quand elle est possible,
 * et la fenêtre ne peut s'ouvrir que si l'on touche un bouton. Safari n'a pas cette fonction.
 */
let installPrompt = null;
let onAcceptedListener = () => {};

export function watchInstallPrompt({ onAvailable, onAccepted, onInstalled }) {
  onAcceptedListener = onAccepted;
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPrompt = event;
    onAvailable();
  });
  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    onInstalled();
  });
}

export const canPromptInstall = () => Boolean(installPrompt);

export async function promptInstall() {
  if (!installPrompt) return;
  try {
    installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice?.outcome !== "accepted") return;
    installPrompt = null;
    onAcceptedListener();
  } catch (error) {
    console.warn("Installation refusée par le navigateur", error);
  }
}
