/** Lecteur qui a le son : un seul à la fois, dans l'onglet Dictaphone ou en bas de l'écran. */
let current = null;

export function setCurrentPlayer(player) {
  current = player;
}
/** Rien si le lecteur n'est plus dans la page. */
export const getCurrentPlayer = () => (current?.panel.isConnected ? current : null);
export const pauseCurrentPlayer = () => current?.sound?.pause();
/** Lecture ou pause ; rend `false` sans lecteur ouvert. */
export function toggleCurrentPlayer() {
  const player = getCurrentPlayer();
  player?.toggle();
  return Boolean(player);
}
