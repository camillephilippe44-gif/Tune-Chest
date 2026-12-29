/** Onglet demandé par une autre des trois applis : « #tab=bda » (features/navigation/other-app.js). */
const ASKED_TAB = /^#tab=(\w+)$/;
/** Les messages, ouverts par une notification, ont leur propre lecture (features/messages/inbox.js). */
const MESSAGES = "inb";

export function takeAskedTab() {
  const tab = ASKED_TAB.exec(location.hash)?.[1];
  if (!tab || tab === MESSAGES) return "";
  history.replaceState(null, "", location.pathname + location.search);
  return tab;
}
