/** Profils de l'appareil (plusieurs répertoires) et leur stockage. */
export { STORAGE } from "../core/storage.js";
export {
  getCatalogueKey,
  getProfileCatalogue,
  replaceCatalogue,
  storeCatalogue,
} from "../services/catalogue.js";
export {
  findProfile,
  getCurrentProfile,
  getCurrentProfileId,
  getProfiles,
  saveProfiles,
  selectProfile,
  setProfiles,
} from "../services/profiles.js";
