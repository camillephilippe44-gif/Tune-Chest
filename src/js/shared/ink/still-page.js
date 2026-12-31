/** Un nouveau dessin ne déplace pas ce qu'on regarde. */
/**
 * Première case dont le milieu est visible, ou `null`.
 */
export function findFirstVisible(scroller, cells) {
  const { top, bottom } = scroller.getBoundingClientRect();
  return (
    [...cells].find((cell) => {
      const box = cell.getBoundingClientRect();
      return (box.top + box.bottom) / 2 > top && box.top < bottom;
    }) || null
  );
}

/** `find` cherche la case, avant et après un nouveau dessin ; la fonction rendue la remet en place. */
export function rememberPlace(scroller, find) {
  const before = find()?.getBoundingClientRect().top;
  return () => {
    const after = find()?.getBoundingClientRect().top;
    if (before !== undefined && after !== undefined) scroller.scrollTop += after - before;
  };
}
