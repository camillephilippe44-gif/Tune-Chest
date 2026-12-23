/** Bouton 👥 du haut : visible seulement s'il y a des demandes d'amis en attente. */
import { isSignedIn } from "../../bridges/common.js";
import { getReceivedRequests } from "./store.js";
import { render } from "./templates.js";

export function updateBadge() {
  const button = document.getElementById("frq");
  const count = isSignedIn() ? getReceivedRequests().length : 0;
  const { content, refs } = render("badge");
  if (count) refs.count.textContent = count;
  else refs.count.remove();
  button.hidden = !count;
  button.replaceChildren(content);
}
