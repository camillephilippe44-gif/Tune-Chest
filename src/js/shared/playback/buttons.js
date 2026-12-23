/** Boutons 🥁 (décompte avant la lecture) et 🎻 (mélodie), présents sur plusieurs écrans. */
import { loadTemplates } from "../dom.js";
import { showNotice, showSuccess } from "../toast/toast.js";
import template from "./buttons.html";
import { getCountIn, isMelodyMuted, muteMelody, setCountIn } from "./settings.js";

const DEFAULT_COUNT_IN = 4;
const NEXT_COUNT_IN = { 0: 4, 4: 8, 8: 0 };

const render = loadTemplates(template);

export function createCountInButton() {
  const button = render("countIn").content.firstElementChild;
  showCountIn(button);
  return button;
}

function showCountIn(button) {
  button.classList.toggle("p", getCountIn() > 0);
  button.textContent = `🥁 ${getCountIn() || DEFAULT_COUNT_IN}`;
}

/** Aucun décompte → 4 temps → 8 temps. */
export function changeCountIn() {
  const beats = NEXT_COUNT_IN[getCountIn()];
  setCountIn(beats);
  document.querySelectorAll("[data-ci]").forEach(showCountIn);
  if (beats) showSuccess(`🥁 Décompte de ${beats} temps`, "avant chaque lecture");
  else showSuccess("🥁 Décompte désactivé");
}

export function createMelodyButton() {
  const button = render("melody").content.firstElementChild;
  showMelodyState(button);
  return button;
}

function showMelodyState(button) {
  button.setAttribute("aria-pressed", String(!isMelodyMuted()));
  button.title = isMelodyMuted()
    ? "Mélodie coupée : touche pour l’entendre"
    : "Mélodie jouée : touche pour n’entendre que les accords";
}

export function toggleMelody() {
  muteMelody(!isMelodyMuted());
  document.querySelectorAll(".melb").forEach(showMelodyState);
  showNotice(
    isMelodyMuted() ? "🎻 Mélodie coupée : seulement les accords" : "🎻 Mélodie réactivée",
  );
}
