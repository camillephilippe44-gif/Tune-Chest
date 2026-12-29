/** Liens vers un enregistrement (src/js/shared/links.js). */
import assert from "node:assert/strict";
import test from "node:test";
import {
  AUDIO,
  completeLink,
  describeLink,
  EMBEDDED,
  EXTERNAL,
  findPlayableLink,
  getLinkIcon,
  listSongLinks,
} from "../../src/js/shared/links.js";

test("un texte qui n'est pas une adresse n'est pas un lien", () => {
  for (const text of ["", "bonjour", "https://bonjour", "ftp://site.fr/a.mp3"]) {
    assert.equal(describeLink(text), null, text);
  }
  assert.equal(completeLink("youtu.be/abcdefgh"), "https://youtu.be/abcdefgh");
  assert.equal(completeLink("HTTP://site.fr"), "HTTP://site.fr");
});

test("Google Drive : un fichier se lit dans la page, un dossier s'ouvre dans le navigateur", () => {
  const file = describeLink("https://drive.google.com/file/d/abc_1-2/view?resourcekey=0-x");
  assert.equal(file.kind, EMBEDDED);
  assert.equal(file.source, "https://drive.google.com/file/d/abc_1-2/preview?resourcekey=0-x");
  const byId = describeLink("https://docs.google.com/uc?id=xyz").source;
  assert.equal(byId, "https://drive.google.com/file/d/xyz/preview");
  assert.equal(file.direct, null);
  const { direct } = describeLink("https://drive.google.com/file/d/abc_1-2/view");
  assert.match(direct, /\/files\/abc_1-2\?alt=media&key=/);
  assert.equal(describeLink("https://drive.google.com/drive/folders/abc").kind, EXTERNAL);
});

test("YouTube : vidéo, version courte, diffusion en direct", () => {
  const id = "dQw4w9WgXcQ";
  for (const url of [
    `https://youtu.be/${id}?t=3`,
    `https://www.youtube.com/watch?v=${id}`,
    `https://m.youtube.com/shorts/${id}`,
  ]) {
    assert.equal(
      describeLink(url).source,
      `https://www.youtube-nocookie.com/embed/${id}?playsinline=1`,
    );
  }
  assert.equal(describeLink("https://www.youtube.com/@reelmate").kind, EXTERNAL);
});

test("fichiers audio : le nom vient de l'adresse", () => {
  const link = describeLink("https://www.site.fr/sons/The_Butterfly%20live.mp3");
  assert.deepEqual([link.kind, link.site], [AUDIO, "site.fr"]);
  assert.equal(link.fileName, "The Butterfly live");
  const dropbox = describeLink("https://www.dropbox.com/s/abc/reel.m4a?dl=0");
  assert.equal(dropbox.source, "https://www.dropbox.com/s/abc/reel.m4a?raw=1");
});

test("symbole d'un lien", () => {
  const icons = {
    "https://youtu.be/dQw4w9WgXcQ": "🎬",
    "https://music.apple.com/fr/album/1": "🎧",
    "https://www.deezer.com/track/1": "🎧",
    "https://thesession.org/tunes/10": "🔗",
    "https://soundcloud.com/a/b": "▶",
  };
  for (const [url, icon] of Object.entries(icons)) assert.equal(getLinkIcon(url), icon, url);
});

test("premier lien à écouter ici : ni YouTube, ni service de musique", () => {
  const drive = { u: "https://drive.google.com/file/d/abc/view" };
  const others = ["https://youtu.be/dQw4w9WgXcQ", "https://music.apple.com/fr/album/1", "essai"];
  const links = others.map((u) => ({ u }));
  assert.equal(findPlayableLink([...links, drive]), drive);
  assert.equal(findPlayableLink(links), undefined);
  assert.deepEqual(listSongLinks({ link: drive.u }), [drive]);
  assert.deepEqual(listSongLinks({}), []);
});
