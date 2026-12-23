/** Musiciens bloqués, dans le panneau Compte des réglages. */
import { describeError, notify } from "../../bridges/common.js";
import { fetchBlockedIds, fetchPseudos, unblockMusician } from "./store.js";
import { render } from "./templates.js";

export async function drawBlockedMusicians(panel) {
  const container = panel.querySelector("#cblk");
  if (!container) return;
  let musicians = [];
  try {
    const blockedIds = await fetchBlockedIds();
    if (blockedIds.length) musicians = await fetchPseudos(blockedIds);
  } catch (error) {
    console.warn("Musiciens bloqués non chargés", error);
  }
  container.replaceChildren();
  if (!musicians.length) return;
  const { content, refs } = render("blocked");
  refs.list.append(...musicians.map((musician) => createRow(musician, panel)));
  container.append(content);
}

function createRow({ user_id: userId, pseudo }, panel) {
  const { content, refs } = render("blocked-musician");
  refs.pseudo.textContent = pseudo;
  refs.unblock.addEventListener("click", async () => {
    try {
      await unblockMusician(userId);
      drawBlockedMusicians(panel);
    } catch (error) {
      notify(describeError(error));
    }
  });
  return content;
}
