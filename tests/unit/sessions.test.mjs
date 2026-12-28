/** Sessions et concerts : dates, lieux, agenda, carte, adresses, répertoires. */
import assert from "node:assert/strict";
import test from "node:test";
import { buildAgenda } from "../../src/js/features/sessions/agenda/agenda-items.js";
import {
  listTiles,
  project,
  zoomAround,
} from "../../src/js/features/sessions/agenda/projection.js";
import {
  filterTunes,
  groupTunes,
  mergeCatalogues,
} from "../../src/js/features/sessions/common/merge.js";
import {
  readFrenchAddresses,
  readWorldAddresses,
} from "../../src/js/features/sessions/page/geocoding.js";
import { buildMapLinks } from "../../src/js/features/sessions/page/map-links.js";
import { buildSession, findProblem } from "../../src/js/features/sessions/page/session-form.js";
import {
  abbreviateRegion,
  describeRegion,
  getCountry,
} from "../../src/js/features/sessions/places.js";
import {
  addTune,
  groupByRhythm,
  removeTune,
} from "../../src/js/features/sessions/repertoire/contents.js";
import {
  describeSchedule,
  findNextDate,
  isActiveAnnouncement,
  toDayCode,
} from "../../src/js/features/sessions/schedule.js";

const NOW = new Date("2026-12-23T15:00:00"); // un mercredi
const WEDNESDAY = 3;
const THURSDAY = 4;
const lower = (text) => String(text || "").toLowerCase();
const nextDay = (session) => {
  const date = findNextDate(session, NOW);
  return date && toDayCode(date);
};

test("prochaine date d'une session", () => {
  assert.equal(nextDay({ freq: "weekly", weekday: THURSDAY }), "2026-12-24");
  assert.equal(nextDay({ freq: "weekly", weekday: WEDNESDAY }), "2026-12-23");
  // Le 1er jeudi de décembre est passé : on va en janvier, donc en 2027.
  assert.equal(nextDay({ freq: "monthly", weekday: THURSDAY, nth: 1 }), "2027-01-07");
  assert.equal(nextDay({ freq: "monthly", weekday: THURSDAY, nth: 4 }), "2026-12-24");
  assert.equal(nextDay({ freq: "monthly", weekday: THURSDAY, nth: 5 }), "2026-12-31");
  assert.equal(nextDay({ freq: "once", date: "2026-12-23" }), "2026-12-23");
  assert.equal(nextDay({ freq: "once", date: "2026-12-22" }), null);
  assert.equal(nextDay({ freq: "other" }), null);
});

test("jours de la session, en français et en anglais", () => {
  const weekly = { freq: "weekly", weekday: THURSDAY, heure: "20h30" };
  assert.equal(describeSchedule(weekly, "fr"), "Tous les jeudis à 20h30");
  assert.equal(describeSchedule(weekly, "en"), "Every Thursday at 20h30");
  const monthly = { freq: "monthly", weekday: 0, nth: 5 };
  assert.equal(describeSchedule(monthly, "fr"), "Le dernier dimanche du mois");
  assert.equal(describeSchedule(monthly, "en"), "The last Sunday of the month");
  const once = { freq: "once", date: "2026-12-25" };
  assert.equal(describeSchedule(once, "fr"), "Le vendredi 25 décembre 2026");
  assert.equal(describeSchedule({ freq: "other" }, "fr"), "Dates variables");
  assert.equal(describeSchedule({ freq: "other", info: "un lundi sur deux" }, "fr"), "");
});

test("une annonce reste active jusqu'à sa date, ou deux semaines", () => {
  const announce = true;
  assert.ok(isActiveAnnouncement({ announce, until: "2026-12-23" }, NOW));
  assert.ok(!isActiveAnnouncement({ announce, until: "2026-12-22" }, NOW));
  assert.ok(isActiveAnnouncement({ announce, created_at: "2026-12-12T10:00:00" }, NOW));
  assert.ok(!isActiveAnnouncement({ announce, created_at: "2026-12-01T10:00:00" }, NOW));
  assert.ok(!isActiveAnnouncement({ announce: false, until: "2026-12-30" }, NOW));
});

test("régions : code, nom entier et nom court", () => {
  assert.equal(getCountry("2A"), "FR");
  assert.equal(getCountry("IE-Clare"), "IE");
  assert.equal(getCountry("HF"), "XX");
  assert.equal(describeRegion("56"), "56 · Morbihan");
  assert.equal(describeRegion("IE-Down"), "Co. Down (Irlande du Nord), Irlande");
  assert.equal(describeRegion("BE"), "Belgique");
  assert.equal(abbreviateRegion("56"), "56");
  assert.equal(abbreviateRegion("IE-Down"), "Co. Down 🇮🇪");
  assert.equal(abbreviateRegion(null), "");
});

const SESSIONS = [
  { name: "Jeudi", freq: "weekly", weekday: THURSDAY, departement: "56", isMember: true },
  { name: "Mercredi", freq: "weekly", weekday: WEDNESDAY, departement: "IE-Clare" },
  { name: "Aussi jeudi", freq: "weekly", weekday: THURSDAY, departement: "29" },
  { name: "Variable", freq: "other" },
  { name: "Finie", freq: "once", date: "2026-01-01", isMember: true },
  { name: "Loin", freq: "once", date: "2027-02-01" },
  { name: "Concert", kind: "concert", freq: "once", date: "2026-12-26" },
];
const listNames = (changes) => {
  const filters = { view: "ses", period: "7", country: "", region: "", onlyMine: false };
  const { days, undated, ended } = buildAgenda(SESSIONS, { ...filters, ...changes }, NOW);
  const names = (sessions) => sessions.map(({ name }) => name);
  return [days.map(({ sessions }) => names(sessions)), names(undated), names(ended)];
};

test("agenda : par jour, puis dates variables et sessions terminées", () => {
  assert.deepEqual(listNames({}), [[["Mercredi"], ["Aussi jeudi", "Jeudi"]], [], []]);
  assert.deepEqual(listNames({ period: "all" }), [
    [["Mercredi"], ["Aussi jeudi", "Jeudi"], ["Loin"]],
    ["Variable"],
    ["Finie"],
  ]);
  assert.deepEqual(listNames({ onlyMine: true }), [[["Jeudi"]], [], ["Finie"]]);
  assert.deepEqual(listNames({ country: "FR", region: "29" }), [[["Aussi jeudi"]], [], []]);
  assert.deepEqual(listNames({ view: "evt" }), [[["Concert"]], [], []]);
});

test("carte : le point zéro est au centre du monde", () => {
  assert.deepEqual(project({ lat: 0, lon: 0 }, 1), { x: 256, y: 256 });
});

test("carte : carreaux affichés, y compris autour du monde", () => {
  const size = { width: 256, height: 256 };
  const paths = listTiles({ x: -100, y: 10 }, size, 1).map(({ path }) => path);
  assert.deepEqual(paths, ["1/1/0", "1/1/1", "1/0/0", "1/0/1"]);
});

test("carte : zoomer garde en place le point touché", () => {
  const center = { x: 1000, y: 800 };
  const point = { x: 50, y: -20 };
  const zoomed = zoomAround(center, point, 2);
  assert.equal(zoomed.x + point.x, (center.x + point.x) * 2);
  assert.equal(zoomed.y + point.y, (center.y + point.y) * 2);
});

test("adresses françaises", () => {
  const properties = { label: "2 Rue du Port", city: "Port-Louis", context: "56, Morbihan" };
  const geometry = { coordinates: [-3.35, 47.7] };
  const [address] = readFrenchAddresses({ features: [{ properties, geometry }] });
  assert.equal(address.region, "56");
  assert.deepEqual([address.lat, address.lon], [47.7, -3.35]);
  assert.deepEqual(readFrenchAddresses({}), []);
});

test("adresses d'ailleurs : pays et région", () => {
  const read = (address) => {
    const [found] = readWorldAddresses([{ display_name: "x", lat: "1", lon: "2", address }]);
    return [found.country, found.region];
  };
  assert.deepEqual(read({ country_code: "ie", county: "County Clare" }), ["IE", "IE-Clare"]);
  assert.deepEqual(read({ country_code: "gb", state: "Irlande du Nord", county: "Londonderry" }), [
    "IE",
    "IE-Derry",
  ]);
  assert.deepEqual(read({ country_code: "gb", state: "Écosse" }), ["GB", "GB-SCT"]);
  assert.deepEqual(read({ country_code: "fr", postcode: "20200" }), ["FR", "2B"]);
  assert.deepEqual(read({ country_code: "fr", postcode: "97400" }), ["FR", "974"]);
  assert.deepEqual(read({ country_code: "be" }), ["BE", "BE"]);
  assert.deepEqual(read({ country_code: "jp" }), ["XX", "XX"]);
});

test("plans : la position est centrée", () => {
  const { frame, apple } = buildMapLinks({ lat: 47.7, lon: -3.35, lieu: "L'Ours & Co" });
  assert.match(frame, /bbox=-3\.35960,47\.69400,-3\.34040,47\.70600&layer=mapnik/);
  assert.equal(apple, "https://maps.apple.com/?q=L'Ours%20%26%20Co&ll=47.7,-3.35");
});

const FORM = {
  name: "Session",
  country: "FR",
  region: "56",
  frequency: "monthly",
  weekday: "4",
  rank: "5",
  date: "2026-12-25",
};

test("fiche : on n'enregistre que les champs de la fréquence choisie", () => {
  const monthly = buildSession(FORM, { lat: 1, lon: 2 }, false);
  assert.deepEqual([monthly.weekday, monthly.nth, monthly.date], [4, 5, null]);
  assert.equal(monthly.departement, "56");
  assert.equal(monthly.kind, undefined);
  const once = buildSession({ ...FORM, frequency: "once", country: "BE" }, null, true);
  assert.deepEqual([once.weekday, once.nth, once.date], [null, null, "2026-12-25"]);
  assert.deepEqual([once.departement, once.lat, once.kind], ["BE", null, "concert"]);
});

test("fiche : ce qui manque", () => {
  const check = (changes, isConcert = false) => {
    const values = { ...FORM, ...changes };
    return findProblem(buildSession(values, null, isConcert), values.country);
  };
  assert.equal(check({}), "");
  assert.equal(check({ name: "S" }), "Donne un nom à la session.");
  assert.equal(check({ region: "" }), "Choisis le département.");
  assert.equal(check({ frequency: "once", date: "" }, true), "Choisis la date du concert.");
});

const CATALOGUES = [
  {
    pseudo: "Ana",
    data: {
      tunes: [
        { id: "1", title: "Cooley's", rhythm: "?", key: "Em", lvl: 3 },
        { id: "2", title: "Banshee", rhythm: "reel", key: "G", abc: "G" },
      ],
      sets: [{ name: "Duo", ids: ["1", "2", "disparu"] }],
    },
  },
  {
    pseudo: "Bob",
    data: { tunes: [{ id: "9", title: "COOLEY'S", rhythm: "reel", key: "Em", abc: "E" }] },
  },
  { pseudo: "Vide", data: null },
];

test("répertoire commun : les versions d'un même titre sont réunies", () => {
  const { tunes, sets, catalogueCount } = mergeCatalogues(CATALOGUES, lower);
  assert.equal(catalogueCount, 3);
  assert.deepEqual(
    sets[0].tunes.map(({ id }) => id),
    ["1", "2"],
  );
  const [cooleys] = tunes;
  assert.equal(cooleys.playerCount, 2);
  assert.equal(cooleys.rhythm, "reel");
  assert.equal(cooleys.perfectCount, 1);
  // Bob a la partition : c'est sa version qu'on propose.
  assert.equal(cooleys.best.pseudo, "Bob");
});

test("répertoire commun : filtres et groupes", () => {
  const { tunes } = mergeCatalogues(CATALOGUES, lower);
  const filters = { query: "", rhythm: "", key: "", minPlayers: "1", shared: "" };
  const list = (changes) =>
    filterTunes(tunes, { ...filters, ...changes }, ({ key }) => key === "banshee").map(
      ({ key }) => key,
    );
  assert.deepEqual(list({ minPlayers: "2" }), ["cooley's"]);
  assert.deepEqual(list({ shared: "known" }), ["banshee"]);
  assert.deepEqual(list({ shared: "unknown" }), ["cooley's"]);
  assert.deepEqual(list({ key: "G" }), ["banshee"]);
  const compare = (a, b) => a.localeCompare(b);
  const byPlayers = groupTunes(tunes, { groupBy: "players", sortBy: "players" }, compare);
  assert.deepEqual(
    byPlayers.map(({ value }) => value),
    [2, 1],
  );
  const [reels] = groupTunes(tunes, { groupBy: "rhythm", sortBy: "title" }, compare);
  assert.deepEqual(
    reels.tunes.map(({ key }) => key),
    ["banshee", "cooley's"],
  );
});

test("répertoire choisi : ajouter sans doublon, retirer avec ses suites", () => {
  const repertoire = { tunes: [{ id: "1", title: "Banshee" }], sets: [] };
  assert.equal(addTune(repertoire, { id: "7", title: "BANSHEE" }, lower), "1");
  assert.equal(addTune(repertoire, { id: "8", title: "Kesh", rhythm: "jig" }, lower), "8");
  repertoire.sets.push({ ids: ["1", "8"] }, { ids: ["8"] });
  const groups = groupByRhythm(repertoire.tunes, {
    compareRhythms: (a, b) => a.localeCompare(b),
    normalizeTitle: lower,
  });
  assert.deepEqual(
    groups.map(({ rhythm }) => rhythm),
    ["?", "jig"],
  );
  removeTune(repertoire, "1");
  assert.deepEqual(repertoire, {
    tunes: [{ id: "8", title: "Kesh", rhythm: "jig" }],
    sets: [{ ids: ["8"] }],
  });
});

test("réactions : une par personne, comptées par smiley", async () => {
  const { countReactions, replaceReaction } =
    await import("../../src/js/shared/reactions/counts.js");
  const reactions = [
    { user_id: "bob", smiley: "👍" },
    { user_id: "zoé", smiley: "🎻" },
  ];
  const changed = replaceReaction(replaceReaction(reactions, "moi", "🎻"), "moi", "👍");
  assert.deepEqual(countReactions(changed, "moi"), [
    { smiley: "👍", count: 2, isMine: true },
    { smiley: "🎻", count: 1, isMine: false },
  ]);
  assert.deepEqual(replaceReaction(changed, "moi", null), reactions);
});
