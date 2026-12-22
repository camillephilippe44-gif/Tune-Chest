/** Profil qui a son propre compte, à part de celui de l'appareil. */
import { hasOwnAccount } from "../../shared/legacy-account.js";
import { getCurrentProfile } from "../../shared/legacy-profiles.js";

/** Précise le profil dans le titre, quand il a son propre compte. */
export function showOwnProfile(element) {
  if (hasOwnAccount()) element.textContent = ` — profil ${getCurrentProfile()?.name || ""}`;
  else element.remove();
}
