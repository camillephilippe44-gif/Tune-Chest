/** « S'abonner à ses suites » : dans le catalogue d'un musicien, et dans la liste des musiciens. */
import { toast } from "../../../bridges/common.js";
import { render } from "../templates.js";
import { showSetsOf } from "./list-dialog.js";
import { isSubscribed, subscribe } from "./store.js";

const LONG_LABELS = ["＋ S’abonner à ses suites", "✓ Abonné : voir dans Suites"];
const SHORT_LABELS = ["＋ S’abonner", "✓ Abonné"];

/** Une ligne à part, avec le texte complet. */
export function createSubscribeButton(musician) {
  const { row, button } = render("subscribe").refs;
  mountButton(button, musician, LONG_LABELS);
  return row;
}

/** Petit bouton, à côté de « ✓ Ami ». */
export function createShortSubscribeButton(musician) {
  const { button } = render("subscribe-short").refs;
  mountButton(button, musician, SHORT_LABELS);
  return button;
}

function mountButton(button, musician, [invitation, done]) {
  const draw = () => {
    const isFollowed = isSubscribed(musician.user_id);
    button.textContent = isFollowed ? done : invitation;
    button.title = isFollowed ? "Voir ses suites" : "Suivre ses suites, sans les importer";
  };
  button.addEventListener("click", (event) => {
    // La ligne entière ouvre le catalogue.
    event.stopPropagation();
    if (isSubscribed(musician.user_id)) {
      showSetsOf(musician.user_id);
      return;
    }
    subscribe(musician);
    toast("✓ Abonné", "Ses suites sont en haut de l’onglet Suites");
    draw();
  });
  draw();
}
