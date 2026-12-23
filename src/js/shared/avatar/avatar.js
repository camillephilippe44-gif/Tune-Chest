/** Photo ronde d'un musicien ; à défaut, son initiale sur une couleur tirée de son pseudo. */
import { loadTemplates, setCssVariables } from "../dom.js";
import { getPhoto } from "../../bridges/account.js";
import { getRole } from "../../bridges/roles.js";
import html from "./avatar.html";

/** Taille de l'initiale par rapport à la photo. */
const LETTER_SHARE = 0.45;

const render = loadTemplates(html);

/** `size` : diamètre en pixels. */
export function createAvatar(userId, pseudo, size) {
  const photo = getPhoto(userId);
  const { refs } = render(photo ? "photo" : "initial");
  if (photo) refs.photo.src = photo;
  else refs.initial.textContent = (String(pseudo || "?").trim()[0] || "?").toUpperCase();
  setCssVariables(refs.avatar, {
    "--size": `${size}px`,
    "--letter-size": `${Math.round(size * LETTER_SHARE)}px`,
    "--hue": getHue(pseudo),
  });
  const { superbeta: isCreator, honor: isHonored } = getRole(userId);
  if (isCreator || isHonored) refs.avatar.append(createSigns(isCreator, isHonored));
  return refs.avatar;
}

function createSigns(isCreator, isHonored) {
  const { content, refs } = render("signs");
  if (!isCreator) refs.creator.remove();
  if (!isHonored) refs.honor.remove();
  return content;
}

const getHue = (pseudo) =>
  [...String(pseudo || "")].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 360;
