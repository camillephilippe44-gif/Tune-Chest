/** Modération : rôles, accès aux espaces et blocage des musiciens, pour l'administrateur. */
import {
  confirmAction,
  describeError,
  getActiveTab,
  getMyId,
  isAdministrator,
  normalizeTitle,
  notify,
  openTab,
  requestServer,
  toast,
} from "../../shared/legacy.js";
import {
  createRoleBadge,
  getRole,
  getRoleSupport,
  loadRoles,
  rememberRole,
} from "../../shared/legacy-account.js";
import { BLOCKED, buildRole, listRoles } from "./roles.js";
import { createMessage, openPanel, render } from "./templates.js";

const MEMBERS_PATH = "/rest/v1/members?select=user_id,pseudo,prenom,nom&order=pseudo";
const ROLES_PATH = "/rest/v1/tc_roles?on_conflict=user_id";
const MUSICIANS_TAB = "mus";

export async function openModeration() {
  if (!isAdministrator()) return;
  const refs = openPanel("moderation");
  refs.close.addEventListener("click", () => {
    if (getActiveTab() === MUSICIANS_TAB) openTab(MUSICIANS_TAB);
  });
  const explain = (text) => refs.members.replaceChildren(createMessage(text));
  explain("Chargement…");
  let members;
  try {
    members = (await requestServer(MEMBERS_PATH)) || [];
  } catch (error) {
    explain(`Impossible de charger les comptes : ${describeError(error)}`);
    return;
  }
  const { error } = await loadRoles();
  if (error) {
    explain(`Le serveur ne donne pas accès à la table des rôles : ${error}`);
    return;
  }

  const draw = () => {
    const search = normalizeTitle(refs.search.value);
    const found = members.filter((member) => normalizeTitle(getAllNames(member)).includes(search));
    if (found.length) refs.members.replaceChildren(...found.map(createCard));
    else explain("Aucun compte.");
  };
  refs.search.addEventListener("input", draw);
  draw();
}

const getAllNames = ({ pseudo, prenom, nom }) => [pseudo, prenom, nom].join(" ");

function createCard(member) {
  const { refs } = render("member");
  const fullName = [member.prenom, member.nom].filter(Boolean).join(" ");
  const isMe = member.user_id === getMyId();
  refs.pseudo.textContent = member.pseudo || "(sans pseudo)";
  refs.badge.append(createRoleBadge(member.user_id));
  if (fullName) refs.fullName.textContent = `· ${fullName}`;
  else refs.fullName.remove();
  if (!isMe) refs.me.remove();

  const redraw = () => refs.card.replaceWith(createCard(member));
  for (const role of listRoles(getRoleSupport())) {
    if (isMe && role.name === BLOCKED) continue;
    refs.roles.append(createRoleButton(member, role, redraw));
  }
  return refs.card;
}

function createRoleButton(member, role, redraw) {
  const { refs } = render("role");
  const isOn = Boolean(getRole(member.user_id)[role.name]);
  refs.role.textContent = role.label;
  refs.role.classList.toggle("p", isOn);
  refs.role.classList.toggle("admin-blocked", isOn && role.name === BLOCKED);
  refs.role.addEventListener("click", async () => {
    if (role.name === BLOCKED && !isOn && !(await confirmBlocking(member))) return;
    refs.role.disabled = true;
    try {
      await changeRole(member.user_id, role.name, !isOn);
      toast(role.title, `${member.pseudo || ""}${isOn ? " : retiré" : " : activé"}`);
      redraw();
    } catch (error) {
      refs.role.disabled = false;
      notify(`Modification refusée : ${describeError(error)}`);
    }
  });
  return refs.role;
}

const confirmBlocking = ({ pseudo }) =>
  confirmAction(
    `Bloquer ${pseudo || "ce compte"} ?\n\n` +
      "Son catalogue, ses messages et ses posts seront masqués pour tout le monde, " +
      "et il ne pourra plus rien publier. Tu pourras le débloquer à tout moment.",
  );

async function changeRole(userId, name, isOn) {
  const role = buildRole(getRole(userId), { [name]: isOn }, getRoleSupport());
  const row = { ...role, user_id: userId, updated_at: new Date().toISOString() };
  await requestServer(ROLES_PATH, {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify(row),
  });
  rememberRole(userId, row);
}
