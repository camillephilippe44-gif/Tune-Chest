/** « ⛶ » : la grille seule à l'écran, sans boutons, aussi grande que possible. */
const BARE = "is-bare";

/** `redraw` ajuste la grille à la place libérée. Rend `{ enter, leave }`. */
export function createBareScreen(dialog, redraw) {
  return { enter, leave };

  function enter() {
    dialog.classList.add(BARE);
    enterFullscreen(dialog);
    redraw();
  }

  /** Rend `false` si la grille n'était pas seule à l'écran. */
  function leave() {
    if (!dialog.classList.contains(BARE)) return false;
    dialog.classList.remove(BARE);
    leaveFullscreen(dialog);
    redraw();
    return true;
  }
}

/** L'iPhone ne permet pas le plein écran du navigateur ; l'appli y occupe déjà tout l'écran. */
function enterFullscreen(dialog) {
  if (/iPhone|iPod/.test(navigator.userAgent)) return;
  // Échap et le geste de l'iPad quittent le plein écran sans passer par ✕.
  dialog.requestFullscreen?.().catch(() => {});
}

function leaveFullscreen(dialog) {
  if (document.fullscreenElement === dialog) document.exitFullscreen().catch(() => {});
}
