/** Commence à partager une setlist, un programme, un groupe ou un cours. */
import { isSignedIn, notify, openAccount, saveData } from "../../shared/legacy.js";
import { loadPseudo } from "../../shared/legacy-account.js";
import { copyData } from "../../shared/lists.js";
import { readContent } from "./content.js";
import { BAND, CEILIDH, COURSE, getKind, getServerTitle } from "./kinds.js";
import { createDocument } from "./server.js";

/** Rend `false` si la personne n'a pas encore de compte ou de pseudo ; échoue sans connexion. */
export async function startSharing(shared) {
  const pseudo = isSignedIn() && (await loadPseudo());
  if (!pseudo) {
    notify(
      isSignedIn()
        ? "Choisis d’abord ton pseudo."
        : "Connecte-toi d’abord pour travailler à plusieurs.",
    );
    openAccount();
    return false;
  }
  const content = readContent(shared);
  const id = await create(getKind(shared), getServerTitle(shared), content);
  shared.sh = { id, own: true, by: pseudo, at: new Date().toISOString() };
  shared.shb = { rev: 1, data: copyData(content) };
  saveData();
  return true;
}

/** Un serveur ancien ne connaît ni les groupes ni les cours : il les range avec les céilí. */
async function create(kind, title, content) {
  if (kind !== BAND && kind !== COURSE) return createDocument(kind, title, content);
  const id = await createDocument(kind, title, content).catch(() => null);
  return id || createDocument(CEILIDH, title, content);
}
