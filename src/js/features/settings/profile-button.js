/** Bouton du profil, en haut à droite, et petite photo ronde des profils. */
import { setCssVariables, setTextOrRemove } from "../../shared/dom.js";
import { getCurrentProfile } from "../../shared/legacy-profiles.js";
import { render } from "./templates.js";

const BUTTON_PHOTO_SIZE = 22;

export function showProfileButton() {
  const { content, refs } = render("profile-button");
  const profile = getCurrentProfile();
  if (profile?.photo) refs.icon.replaceWith(createProfilePhoto(profile, BUTTON_PHOTO_SIZE));
  refs.name.textContent = profile ? profile.name : "Moi";
  setTextOrRemove(refs.ownAccount, profile?.acct && "🔑");
  document.getElementById("prof").replaceChildren(content);
}

export function createProfilePhoto({ photo }, size) {
  const { content, refs } = render(photo ? "profile-photo" : "no-profile-photo");
  if (photo) refs.photo.src = photo;
  setCssVariables(refs.photo, { "--size": `${size}px` });
  return content;
}
