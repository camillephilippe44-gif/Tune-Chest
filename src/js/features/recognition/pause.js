/** Laisse l'écran se redessiner pendant un long calcul. */
export const pause = () => new Promise((resolve) => setTimeout(resolve, 0));
