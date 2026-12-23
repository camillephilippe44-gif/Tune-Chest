/** Garde l'écran allumé pendant qu'on joue. Rend la fonction qui le laisse de nouveau s'éteindre. */
export function keepScreenOn() {
  // Refusé en mode économie d'énergie, et absent des vieux iPhone : l'écran s'éteint alors tout seul.
  const request = navigator.wakeLock?.request("screen").catch(() => null);
  return () => request?.then((lock) => lock?.release());
}
