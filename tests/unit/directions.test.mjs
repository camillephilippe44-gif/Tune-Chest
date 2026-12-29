/** Itinéraire : une adresse par appli de guidage (core/directions.js). */
import assert from "node:assert/strict";
import test from "node:test";
import { listDirections } from "../../src/js/core/directions.js";

const getLinks = (place, hasAppleMaps = true) =>
  Object.fromEntries(
    listDirections(place, { hasAppleMaps }).map(({ label, link }) => [label, new URL(link)]),
  );

test("l'adresse arrive entière dans les trois applis", () => {
  const address = "12 rue de l'Église & Cie, 56100 Lorient";
  const links = getLinks({ address });
  assert.deepEqual(Object.keys(links), ["Plans", "Google Maps", "Waze"]);
  assert.equal(links.Plans.searchParams.get("daddr"), address);
  assert.equal(links["Google Maps"].searchParams.get("destination"), address);
  assert.equal(links.Waze.searchParams.get("q"), address);
  assert.equal(links.Waze.searchParams.get("navigate"), "yes");
});

test("un point connu est donné tel quel, même à zéro", () => {
  const links = getLinks({ lat: 47.7, lon: 0 });
  assert.equal(links.Waze.searchParams.get("ll"), "47.7,0");
  assert.equal(links.Plans.searchParams.get("daddr"), "47.7,0");
});

test("pas de Plans hors des appareils Apple", () => {
  assert.deepEqual(Object.keys(getLinks({ address: "Brest" }, false)), ["Google Maps", "Waze"]);
});
