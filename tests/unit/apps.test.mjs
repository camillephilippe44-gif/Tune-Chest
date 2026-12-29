/** Les trois applis et leurs adresses (src/js/shared/apps.js). */
import assert from "node:assert/strict";
import test from "node:test";
import {
  BAND,
  getAppPath,
  getCachePrefix,
  isOwnCache,
  readAppPath,
  SESSION,
  TEACHING,
} from "../../src/js/shared/apps.js";

const ROOT = "/Tune-Chest/";

test("l'adresse dit quelle appli est ouverte, et dans quelle version", () => {
  assert.deepEqual(readAppPath("/Tune-Chest/"), { root: ROOT, isTest: false, app: SESSION });
  assert.deepEqual(readAppPath("/Tune-Chest/beta/"), { root: ROOT, isTest: true, app: SESSION });
  assert.deepEqual(readAppPath("/Tune-Chest/band/"), { root: ROOT, isTest: false, app: BAND });
  assert.deepEqual(readAppPath("/Tune-Chest/beta/teach/index.html"), {
    root: ROOT,
    isTest: true,
    app: TEACHING,
  });
  assert.deepEqual(readAppPath("/"), { root: "/", isTest: false, app: SESSION });
  assert.equal(readAppPath("/band/").app, BAND);
});

test("on passe d'une appli à l'autre sans changer de version", () => {
  const inTest = readAppPath("/Tune-Chest/beta/band/");
  assert.equal(getAppPath(SESSION, inTest), "/Tune-Chest/beta/");
  assert.equal(getAppPath(TEACHING, inTest), "/Tune-Chest/beta/teach/");
  assert.equal(getAppPath(BAND, readAppPath(ROOT)), "/Tune-Chest/band/");
});

test("chaque appli ne reconnaît que son cache", () => {
  const paths = ["", "beta/", "band/", "beta/band/", "teach/", "beta/teach/"].map((folder) =>
    readAppPath(ROOT + folder),
  );
  const names = paths.map((path) => `${getCachePrefix(path)}tc-v791`);
  assert.equal(new Set(names).size, paths.length);
  paths.forEach((path, index) => {
    assert.deepEqual(
      names.filter((name) => isOwnCache(name, path)),
      [names[index]],
    );
  });
  assert.equal(isOwnCache("tc-badge", paths[0]), false);
});
