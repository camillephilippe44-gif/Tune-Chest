/** Administrateurs d'une session : liste, ajout, retrait ; modification de la session. */
import { confirmAction, describeError, getMyId, notify, toast } from "../../../bridges/common.js";
import { pickMusician } from "../musician-picker.js";
import { addAdmin, isDuplicate, removeAdmin } from "../store.js";
import { render } from "../templates.js";
import { openSessionEditor } from "./editor.js";

export function createAdminsPart({ session, admins, members, refresh }) {
  const creatorId = session.created_by;
  const creator = { user_id: creatorId, pseudo: session.created_pseudo, isCreator: true };
  const everyone = [creator, ...admins.filter(({ user_id: userId }) => userId !== creatorId)];
  if (!session.isAdmin) return createCredits(everyone);
  const { card, ...refs } = render("session-admins").refs;
  refs.list.append(...everyone.map((admin) => createAdmin(admin, session, refresh)));
  refs.add.addEventListener("click", () => {
    const known = new Set([getMyId(), ...everyone.map(({ user_id: userId }) => userId)]);
    const candidates = members.filter(({ user_id: userId }) => !known.has(userId));
    pickMusician(
      "👑 Ajouter un administrateur",
      (musician) => add(session, musician, refresh),
      candidates,
    );
  });
  refs.edit.addEventListener("click", () => openSessionEditor({ session }));
  if (session.freq !== "once") refs.newDate.remove();
  refs.newDate.addEventListener("click", () => {
    openSessionEditor({ session, needsNewDate: true });
  });
  return card;
}

function createCredits(admins) {
  const { content, refs } = render("session-credits");
  refs.names.textContent = admins.map(({ pseudo }) => pseudo || "?").join(", ");
  return content;
}

function createAdmin({ user_id: userId, pseudo, isCreator }, session, refresh) {
  const { row, ...refs } = render("session-admin").refs;
  refs.pseudo.textContent = pseudo || "?";
  if (!isCreator) refs.creator.remove();
  // On ne se retire pas soi-même, et le créateur ne peut pas être retiré.
  if (isCreator || userId === getMyId()) refs.remove.remove();
  refs.remove.addEventListener("click", async () => {
    if (!(await confirmAction("Retirer cet administrateur ?"))) return;
    try {
      await removeAdmin(session.id, userId);
      refresh();
    } catch (error) {
      notify(describeError(error));
    }
  });
  return row;
}

async function add(session, { user_id: userId, pseudo }, refresh) {
  try {
    await addAdmin(session.id, userId);
    toast("👑 Administrateur ajouté", pseudo);
    refresh();
  } catch (error) {
    notify(isDuplicate(error) ? "Déjà administrateur." : describeError(error));
  }
}
