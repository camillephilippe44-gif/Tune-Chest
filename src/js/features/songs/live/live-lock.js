/** Verrou du Live : la barre et les boutons ne répondent plus ; rester appuyé sur 🔒 le lève. */
const HOLD_MS = 700;
const HINT_MS = 2500;

/** `showHint(isShown)` : dit comment déverrouiller ; `onChange(isLocked)`. */
export function createLock(button, { showHint, onChange }) {
  let isLocked = false;
  let hasJustUnlocked = false;
  let holding = 0;
  let hinting = 0;

  function set(value) {
    isLocked = value;
    button.classList.toggle("on", isLocked);
    button.ariaPressed = String(isLocked);
    clearTimeout(hinting);
    showHint(false);
    onChange(isLocked);
    if (isLocked) hint();
  }
  function hint() {
    clearTimeout(hinting);
    showHint(true);
    hinting = setTimeout(() => showHint(false), HINT_MS);
  }
  const release = () => clearTimeout(holding);

  button.addEventListener("pointerdown", () => {
    hasJustUnlocked = false;
    release();
    if (!isLocked) return;
    holding = setTimeout(() => {
      hasJustUnlocked = true;
      set(false);
    }, HOLD_MS);
  });
  for (const name of ["pointerup", "pointerleave", "pointercancel"]) {
    button.addEventListener(name, release);
  }
  button.addEventListener("contextmenu", (event) => event.preventDefault());
  button.addEventListener("click", ({ detail }) => {
    const isFromKeyboard = detail === 0;
    if (hasJustUnlocked) hasJustUnlocked = false;
    else if (!isLocked) set(true);
    else if (isFromKeyboard) set(false);
    else hint();
  });
  return {
    isLocked: () => isLocked,
    stop() {
      release();
      clearTimeout(hinting);
    },
  };
}
