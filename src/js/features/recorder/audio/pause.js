/** Rend la main à l'écran pendant un long calcul, ou attend `milliseconds`. */
export const pause = (milliseconds = 0) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));
