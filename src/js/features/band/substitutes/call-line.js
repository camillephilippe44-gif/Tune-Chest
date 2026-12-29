/** Sur la carte d'une date : les remplaçants appelés, et le bouton pour en appeler un. */
import { getFirstName } from "../first-names.js";
import { getCalls } from "./known-calls.js";
import { openCallDialog } from "./call-dialog.js";
import { AVAILABLE, describeCalls, listCalls } from "./substitutes.js";

/** Le bouton apparaît quand un titulaire est absent, ou quand un remplaçant a déjà été appelé. */
export function showCalls({ calls, callLine, callButton }, band, getTarget, refresh) {
  const target = getTarget();
  const called = listCalls(target, getCalls(band));
  const isFound = called.some(({ status }) => status === AVAILABLE);
  if (called.length)
    calls.textContent = describeCalls(
      called.map((call) => ({ ...call, name: getFirstName(call.name) })),
    );
  else callLine.remove();
  if (!called.length && !target.absent.length) callButton.remove();
  if (called.length) callButton.textContent = "🔄 Remplaçants";
  callButton.classList.toggle("sf", !isFound && target.absent.length > 0);
  callButton.addEventListener("click", () => openCallDialog(band, getTarget, refresh));
}
