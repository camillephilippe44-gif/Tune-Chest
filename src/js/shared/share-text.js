/** Envoie un texte par le menu de partage du téléphone ; sans lui, le copie. */
import { notify } from "../bridges/common.js";

export async function shareText(text, copiedMessage = "Lien copié.") {
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return;
    } catch (error) {
      // La personne a fermé le menu de partage.
      if (error.name === "AbortError") return;
      console.warn("Partage refusé", error);
    }
  }
  await copyText(text, copiedMessage);
}

export async function copyText(text, copiedMessage) {
  try {
    await navigator.clipboard.writeText(text);
    notify(copiedMessage);
  } catch (error) {
    console.warn("Copie refusée", error);
    notify("Copie impossible.");
  }
}
