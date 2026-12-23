/** Fenêtre « Importer depuis The Session » : choix du membre, puis de ce qu'on importe. */
import { openDialog } from "../../shared/dom.js";
import { toast } from "../../bridges/common.js";
import { createMessage, render } from "./templates.js";
import { fetchMemberName, searchMembers } from "./thesession-api.js";
import { importMember } from "./thesession-import.js";

export function openTheSessionDialog() {
  const { refs } = render("the-session");
  const close = openDialog(refs.dialog);
  const search = () => findMember(refs.member.value.trim(), refs.content);
  refs.close.addEventListener("click", close);
  refs.search.addEventListener("click", search);
  refs.member.addEventListener("keydown", (event) => {
    if (event.key === "Enter") search();
  });
  refs.member.focus();
}

/** Cherche par numéro de membre ou par pseudo. */
async function findMember(typed, container) {
  if (!typed) return;
  if (/^\d+$/.test(typed)) {
    const name = await fetchMemberName(typed).catch(() => "");
    showMember({ id: typed, name }, container);
    return;
  }
  container.replaceChildren(createMessage("Recherche…"));
  try {
    const members = await searchMembers(typed);
    container.replaceChildren(
      ...(members.length
        ? members.map((member) => createMemberButton(member, container))
        : [createMessage("Aucun membre trouvé.")]),
    );
  } catch {
    container.replaceChildren(createMessage("Recherche impossible (connexion ?)."));
  }
}

function createMemberButton(member, container) {
  const { content, refs } = render("the-session-member");
  refs.name.textContent = member.name || "?";
  refs.member.addEventListener("click", () => {
    if (member.id) showMember(member, container);
  });
  return content;
}

function showMember({ id, name }, container) {
  const { content, refs } = render("the-session-choice");
  refs.name.textContent = name || `n° ${id}`;
  refs.import.addEventListener("click", () => runImport(id, refs));
  container.replaceChildren(content);
}

async function runImport(memberId, refs) {
  const say = (text) => {
    refs.status.textContent = text;
  };
  const options = {
    withTunebook: refs.withTunebook.checked,
    withSets: refs.withSets.checked,
    isToLearn: refs.destination.value === "learn",
  };
  refs.import.disabled = true;
  try {
    const counts = await importMember(memberId, options, say);
    say(describeImport(counts));
    toast("🌐 Import The Session", `${counts.added} morceaux · ${counts.sets} suites`);
  } catch (error) {
    console.warn("Import The Session", error);
    say("Import impossible. Vérifie ta connexion.");
    refs.import.disabled = false;
  }
}

function describeImport({ added, known, sets, missing }) {
  const parts = [
    `✔ ${added} morceau${added > 1 ? "x" : ""} ajouté${added > 1 ? "s" : ""}`,
    `${known} déjà là`,
    `${sets} suite${sets > 1 ? "s" : ""}`,
  ];
  if (missing) parts.push(`${missing} introuvable${missing > 1 ? "s" : ""}`);
  return parts.join(" · ");
}
