/** « S'abonner à ses suites », dans le catalogue d'un musicien. */
import { toast } from "../../../bridges/common.js";
import { render } from "../templates.js";
import { showSetsOf } from "./list-dialog.js";
import { isSubscribed, subscribe } from "./store.js";

export function createSubscribeButton(musician) {
  const { row, button } = render("subscribe").refs;
  const draw = () => {
    const isFollowed = isSubscribed(musician.user_id);
    button.textContent = isFollowed ? "✓ Abonné : voir dans Suites" : "＋ S’abonner à ses suites";
  };
  button.addEventListener("click", () => {
    if (isSubscribed(musician.user_id)) {
      showSetsOf(musician.user_id);
      return;
    }
    subscribe(musician);
    toast("✓ Abonné", "Ses suites sont en haut de l’onglet Suites");
    draw();
  });
  draw();
  return row;
}
