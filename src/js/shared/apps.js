/**
 * Les trois applis, faites du même code et avec le même compte, chacune à son adresse : ReelMate
 * (sessions), ReelMate Band (groupes) et ReelMate Teach (cours). Voir l'ADR 0008.
 */
export const SESSION = "s";
export const BAND = "b";
export const TEACHING = "e";

/** Dossier de chaque appli, sous celui de ReelMate (tools/build.mjs). */
const FOLDERS = { [SESSION]: "", [BAND]: "band/", [TEACHING]: "teach/" };
const NAMES = { [SESSION]: "ReelMate", [BAND]: "ReelMate Band", [TEACHING]: "ReelMate Teach" };
const TEST_FOLDER = "beta/";
const ADDRESS = /^(.*?\/)(beta\/)?(band\/|teach\/)?(?:index\.html)?$/;

/** `{ root, isTest, app }` d'après le chemin d'une page ou d'un service worker. */
export function readAppPath(path) {
  const [, root = "/", test, folder = ""] = ADDRESS.exec(path) || [];
  const app = Object.keys(FOLDERS).find((id) => FOLDERS[id] === folder);
  return { root, isTest: Boolean(test), app };
}

const readCurrentPath = () => readAppPath(globalThis.location?.pathname || "/");

/** L'appli ouverte : `s`, `b` ou `e`. */
export const getCurrentApp = () => readCurrentPath().app;
export const getAppName = (app = getCurrentApp()) => NAMES[app];

/** Chemin d'une appli, dans la même version (test ou publique) si l'on ne précise pas. */
export function getAppPath(app, { root, isTest } = readCurrentPath()) {
  return root + (isTest ? TEST_FOLDER : "") + FOLDERS[app];
}
/** L'autre version (test ou publique) de l'appli ouverte. */
export function getOtherVersionPath() {
  const current = readCurrentPath();
  return getAppPath(current.app, { ...current, isTest: !current.isTest });
}
export const getAppUrl = (app) => location.origin + getAppPath(app);

/** Début du nom des fichiers gardés par une appli ; les trois et leurs versions de test diffèrent. */
export const getCachePrefix = ({ isTest, app }) =>
  (isTest ? "b-" : "") + FOLDERS[app].replace("/", "-");
/** Ce cache appartient à cette appli, dans n'importe laquelle de ses versions. */
export const isOwnCache = (name, path) => {
  const prefix = getCachePrefix(path);
  return name.startsWith(prefix) && /^tc-v\d+$/.test(name.slice(prefix.length));
};
