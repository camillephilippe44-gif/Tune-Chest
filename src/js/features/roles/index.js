/** Rôles des musiciens, lus sur le serveur au démarrage et après la connexion. */
import { provide } from "../../bridges/registry.js";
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

provide({
  // Pour les autres écrans, par les ponts js/bridges/.
  roles: {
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

  // Compte et communauté (js/features/settings/)
  getMyId,
  isAdministrator,
  loadRoles,
});

if (getMyId()) loadRoles();
