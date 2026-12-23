/** Rôles donnés par l'administrateur : testeur, espaces ouverts, honneur, blocage. */
import { getAccount, refreshAdminMenu, requestAnonymously } from "../../shared/legacy-account.js";
import { getActiveTab, openTab, refreshNavigation, requestServer } from "../../shared/legacy.js";

const ADMIN_EMAIL = "camille.philippe44@gmail.com";
const BASE_COLUMNS = ["user_id", "beta", "honor", "blocked"];
/** Colonnes ajoutées après coup : une base plus ancienne peut ne pas les avoir. */
const ADDED_COLUMNS = ["superbeta", "plus", "teach"];

/** `{ identifiant: { beta, honor, blocked, superbeta, plus, teach } }` */
export const state = { roles: {}, isLoaded: false, error: "", columnCount: 0 };

export const getRole = (userId) => state.roles[userId] || {};
export const hasColumn = (name) => ADDED_COLUMNS.indexOf(name) < state.columnCount;

function getSignedInAccount() {
  const account = getAccount();
  return account && !account.dead ? account : null;
}
export const getMyId = () => getSignedInAccount()?.uid ?? null;
export const isAdministrator = () =>
  String(getSignedInAccount()?.email || "").toLowerCase() === ADMIN_EMAIL;

/** Testeur : accès à tous les espaces et aux nouveautés. */
export function isTester() {
  const { beta, superbeta } = getRole(getMyId());
  return isAdministrator() || Boolean(beta || superbeta);
}

export async function loadRoles() {
  try {
    const roles = await fetchRoles();
    state.roles = Object.fromEntries(roles.map((role) => [role.user_id, role]));
    Object.assign(state, { isLoaded: true, error: "" });
  } catch (error) {
    Object.assign(state, { isLoaded: false, error: String(error?.message || error || "") });
  }
  const mustLeaveLive = getActiveTab() === "live" && !isTester();
  if (mustLeaveLive) openTab("setlist");
  else refreshNavigation();
  refreshAdminMenu();
}

/** Demande toutes les colonnes, puis de moins en moins si la base ne les connaît pas. */
async function fetchRoles() {
  const request = getMyId() ? requestServer : requestAnonymously;
  for (let count = ADDED_COLUMNS.length; ; count -= 1) {
    const columns = [...BASE_COLUMNS, ...ADDED_COLUMNS.slice(0, count)].join(",");
    try {
      const roles = await request(`/rest/v1/tc_roles?select=${columns}`);
      state.columnCount = count;
      return roles || [];
    } catch (error) {
      if (count === 0) throw error;
    }
  }
}
