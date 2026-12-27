/** Horaires, lieu et adresse des concerts (core/concerts.js, services/address-search.js). */
import assert from "node:assert/strict";
import test from "node:test";
import { provide } from "../../src/js/bridges/registry.js";

provide({ translation: { language: "fr", translate: (text) => text } });

const concerts = await import("../../src/js/core/concerts.js");
const { searchAddresses, searchVenues, writeAddress } =
  await import("../../src/js/services/address-search.js");
const band = "../../src/js/features/band";
const { matchKnownVenues } = await import(`${band}/agenda/known-venues.js`);
const { writeCalendarFile } = await import(`${band}/agenda/calendar-file.js`);
const { buildConcertCopy } = await import(`${band}/substitutes/concert-copy.js`);
const { writeCallMessage } = await import(`${band}/substitutes/call-message.js`);

const CONCERT = {
  ...{ id: "e1", ty: "c", d: "2027-03-20", h: "20:30", hg: "17:00", hb: "18:00" },
  ...{ dur: "2 × 45 min", ses: 1, lieu: "Le Manège", adr: "10 Rue Colbert, 56100 Lorient" },
};
const DETAILS = [
  "🕒 Get-in 17:00 · Balances 18:00",
  "⏱ Temps de jeu : 2 × 45 min",
  "🎶 Session après le concert",
];

test("les horaires d'un concert se lisent ; une répétition n'en a pas", () => {
  assert.deepEqual(concerts.listConcertDetails(CONCERT), DETAILS);
  assert.deepEqual(concerts.listConcertDetails({ ...CONCERT, ty: "r" }), []);
  assert.deepEqual(concerts.listConcertDetails({ ty: "c", h: "20:30" }), []);
});

test("le plan reçoit l'adresse, avec le nom du lieu si elle n'a pas de numéro", () => {
  assert.equal(concerts.getDestination(CONCERT), "10 Rue Colbert, 56100 Lorient");
  const withoutNumber = { lieu: "Ti ar Vro", adr: "Rue Victor Massé, 29270 Carhaix" };
  assert.equal(
    concerts.getDestination(withoutNumber),
    "Ti ar Vro, Rue Victor Massé, 29270 Carhaix",
  );
  assert.equal(concerts.getDestination({ lieu: "Chez Paul" }), "Chez Paul");
  assert.equal(concerts.getDestination({}), "");
});

test("les horaires et l'adresse vont dans l'agenda du téléphone et chez le remplaçant", () => {
  const file = writeCalendarFile(CONCERT, "Trio").replaceAll("\r\n ", "");
  assert.match(file, /LOCATION:Le Manège\\, 10 Rue Colbert\\, 56100 Lorient\r\n/);
  assert.match(file, /DESCRIPTION:🕒 Get-in 17:00 · Balances 18:00\\n⏱/);
  const copy = buildConcertCopy({ name: "Trio", sls: [] }, { event: CONCERT }, () => null);
  assert.deepEqual(copy.ev, CONCERT);
  const message = writeCallMessage({ copy, day: "samedi", replaced: [] });
  assert.ok(message.includes(DETAILS[0]) && message.includes("📍 Le Manège, 10 Rue Colbert"));
});

test("un lieu où le groupe a joué est proposé avec son adresse", () => {
  const events = [CONCERT, { lieu: "Le Manège", adr: "ancienne", d: "2020-01-01" }, { lieu: "X" }];
  const [venue, ...others] = matchKnownVenues({ ev: events }, "manege");
  assert.deepEqual(venue, { name: "Le Manège", address: CONCERT.adr });
  assert.equal(others.length, 0);
});

const answerWith = (places) => async () => ({
  ok: true,
  json: async () => ({ features: places.map((properties) => ({ properties })) }),
});
const HALL = {
  ...{ name: "Le Manège", housenumber: "10", street: "Rue Colbert", postcode: "56100" },
  ...{ city: "Lorient", country: "France", countrycode: "FR", osm_key: "amenity" },
};
const PUB = {
  ...{ name: "Matt Molloy’s", street: "Bridge Street", city: "Westport", osm_key: "amenity" },
  ...{ country: "Irlande", countrycode: "IE" },
};

test("une salle est trouvée par son nom, sans les arrêts de bus", async () => {
  globalThis.fetch = answerWith([{ ...HALL, osm_key: "highway" }, HALL, HALL, PUB]);
  assert.deepEqual(await searchVenues("manège"), [
    { name: "Le Manège", address: "10 Rue Colbert, 56100 Lorient" },
    { name: "Matt Molloy’s", address: "Bridge Street, Westport, Irlande" },
  ]);
  assert.equal(
    writeAddress({ name: "Quay Street", city: "Galway", osm_key: "highway", country: "Irlande" }),
    "Quay Street, Galway, Irlande",
  );
});

test("une adresse est cherchée en France et ailleurs, même si un service est en panne", async () => {
  const label = "10 Rue Colbert 56100 Lorient";
  const isFrench = (address) => address.includes("geopf");
  globalThis.fetch = (address) => answerWith(isFrench(address) ? [{ label }] : [HALL, PUB])();
  const abroad = { address: "Bridge Street, Westport, Irlande" };
  assert.deepEqual(await searchAddresses("rue"), [{ address: label }, abroad]);
  globalThis.fetch = async (address) => {
    if (isFrench(address)) throw new Error("panne");
    return answerWith([HALL])();
  };
  assert.deepEqual(await searchAddresses("rue"), [{ address: "10 Rue Colbert, 56100 Lorient" }]);
  globalThis.fetch = async () => {
    throw new Error("panne");
  };
  await assert.rejects(searchAddresses("rue"));
});
