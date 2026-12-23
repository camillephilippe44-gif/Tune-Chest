/** Rôles des musiciens, lus sur le serveur au démarrage et après la connexion. */
import { exposeStateToLegacy, exposeToLegacy } from "../../shared/legacy.js";
import { createBadge } from "./badge.js";
import {
  getMyId,
  getRole,
  hasColumn,
  isAdministrator,
  isTester,
  loadRoles,
  state,
} from "./roles.js";

exposeToLegacy({
  // Pour les autres écrans, par les ponts js/shared/legacy-*.js.
  Roles: {
    createBadge,
    getError: () => state.error,
    getRole,
    hasColumn,
    isLoaded: () => state.isLoaded,
    isTester,
    setRole(userId, role) {
      state.roles[userId] = role;
    },
  },

  // Compte et communauté (js/legacy/12-comptes-communaute.js)
  meUid: getMyId,
  isAdmin: isAdministrator,
  rolesLoad: loadRoles,
});

exposeStateToLegacy({
  ROLES: {
    get: () => state.roles,
    set(roles) {
      state.roles = roles;
    },
  },
});

if (getMyId()) loadRoles();
