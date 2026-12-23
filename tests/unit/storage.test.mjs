/** Registre des clés de stockage (src/js/core/storage.js) : il cite toutes les clés, et elles seules. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { KEY, STORAGE, TC_KEYS } from "../../src/js/core/storage.js";

const JS = fileURLToPath(new URL("../../src/js", import.meta.url));
const REGISTRY = path.join(JS, "core", "storage.js");
const readCode = () =>
  fs
    .readdirSync(JS, { recursive: true })
    .filter((name) => name.endsWith(".js") && path.join(JS, name) !== REGISTRY)
    .map((name) => fs.readFileSync(path.join(JS, name), "utf8"))
    .join("\n");

/** Clés écrites dans le code, `*` à la place de l'identifiant d'un profil. */
function findUsedKeys() {
  const code = readCode();
  const find = (pattern) => [...code.matchAll(pattern)].map((match) => match[1]);
  // Tables et fonctions du serveur : elles commencent aussi par « tc_ ».
  const serverNames = new Set(find(/\/rest\/v1\/(?:rpc\/)?(tc_\w+)/g));
  return new Set([
    ...find(/"(tc_\w+)"/g).filter((name) => !serverNames.has(name)),
    ...find(/KEY = "(sessioncat_\w+)"/g),
    ...find(/STORAGE_NAME = "(_\w+)"/g).map((name) => KEY + name),
    ...Object.values(STORAGE).map((key) => (typeof key === "function" ? key("*") : key)),
  ]);
}

const usedKeys = [...findUsedKeys()];
const declaredKeys = Object.keys(TC_KEYS);

test("chaque clé utilisée est déclarée", () => {
  assert.deepEqual(
    usedKeys.filter((key) => !declaredKeys.includes(key)),
    [],
  );
});

test("chaque clé déclarée est utilisée", () => {
  assert.deepEqual(
    declaredKeys.filter((key) => key !== KEY && !usedKeys.includes(key)),
    [],
  );
});

test("chaque clé a une description", () => {
  for (const [key, description] of Object.entries(TC_KEYS)) assert.ok(description.length > 5, key);
});
