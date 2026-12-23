/** Remonte en haut de la page. */

export function scrollToTop() {
  const wasScrolled = window.scrollY > 0;
  window.scrollTo(0, 0);
  if (!wasScrolled) return;
  // Safari garde parfois la barre d'adresse au mauvais endroit : un petit mouvement la replace.
  requestAnimationFrame(() => {
    window.scrollBy(0, 1);
    requestAnimationFrame(() => window.scrollBy(0, -1));
  });
}
