/* Page « Confidentialité », en français et en anglais : `[titre, texte HTML]`.
 À relire à chaque nouvelle donnée envoyée au serveur ou à un autre service ; tenir PRIVACY_DATE à jour. */
export const PRIVACY_DATE = "2026-12-28";

export const PRIVACY = [
  ["En bref", `<ul>
<li>Sans compte, tes morceaux, tes notes et tes groupes restent sur ton appareil.</li>
<li>Avec un compte, ils sont aussi gardés en ligne, pour les retrouver et les partager.</li>
<li>Pas de publicité, et aucune donnée vendue.</li>
<li>Tu peux supprimer ton compte à tout moment.</li>
</ul>`],
  ["Qui s’en occupe", `<p>Le créateur de ReelMate est responsable de ces données. Pour le joindre :
⚙️ Réglages → Aide et à propos → 💬 <b>Signaler un bug, proposer une idée</b>. Laisse une adresse
e-mail si tu veux une réponse.</p>`],
  ["Ce qui est gardé en ligne", `<p>Seulement si tu as un compte :</p><ul>
<li><b>Ton compte</b> : adresse e-mail, et si tu les donnes, pseudo, nom, prénom, instruments et photo.</li>
<li><b>Ton catalogue</b> : morceaux, suites, grilles, notes et réglages, avec leurs sauvegardes.</li>
<li><b>Tes échanges</b> : amis, messages, partages, sessions et présences.</li>
<li><b>Tes groupes et tes cours partagés</b> : agenda, réponses, contacts, frais, ventes, réserves,
adresses de départ.</li>
<li><b>Tes appareils</b>, si tu actives les notifications.</li>
</ul><p>Les enregistrements audio ne vont pas sur le serveur. Entre deux de tes appareils, ils passent
directement de l’un à l’autre.</p>`],
  ["Qui peut voir quoi", `<ul>
<li><b>Tous les musiciens connectés</b> : ton pseudo, ton nom, tes instruments, ta photo, les sessions,
leurs messages et leurs participants.</li>
<li><b>Tes amis</b> : ton catalogue, si tu le laisses visible.</li>
<li><b>Les membres d’un groupe</b> : tout ce qui est noté dans ce groupe, y compris l’argent. Les autres
groupes n’y ont pas accès.</li>
<li><b>Un remplaçant</b> : seulement le concert où il est appelé (date, lieu, infos, setlist et musiques).
Jamais l’argent ni les contacts.</li>
<li><b>Toi et ton correspondant</b> : vos messages privés.</li>
<li><b>Les responsables de ReelMate</b> : les catalogues visibles, les retours, les erreurs et les
statistiques. L’appli ne leur montre ni tes messages privés, ni les données de tes groupes.</li>
</ul><p>Comme pour la plupart des services en ligne, les personnes qui gèrent le serveur peuvent
techniquement accéder à la base de données. Elles ne le font que pour réparer un problème ou répondre
à ta demande.</p>`],
  ["Pourquoi", `<ul>
<li><b>Faire marcher ce que tu utilises</b> : compte, sauvegarde, partage, groupes, messages.</li>
<li><b>Corriger et améliorer l’appli</b> : signalement des erreurs et statistiques d’utilisation, envoyés
même sans compte, et avec ton compte si tu es connecté. Tu peux couper les statistiques dans ⚙️ Réglages → Données et partage.</li>
</ul>`],
  ["Où, et combien de temps", `<p>La base de données est hébergée par Supabase, à Londres (Royaume-Uni).</p><ul>
<li><b>Compte, catalogue, messages et groupes</b> : tant que tu ne les supprimes pas.</li>
<li><b>Sauvegardes en ligne</b> : les 3 dernières, plus une par jour sur
7 jours et une par semaine sur 8 semaines.</li>
<li><b>Erreurs</b> : 30 jours.</li>
<li><b>Statistiques</b> : environ 13 mois.</li>
</ul>`],
  ["Les autres services", `<p>Certaines fonctions interrogent un autre service, qui reçoit alors ta
recherche et ton adresse internet :</p><ul>
<li><b>Adresses, salles, cartes et distances</b> : IGN, Base Adresse Nationale, OpenStreetMap,
Photon (Komoot).</li>
<li><b>Morceaux, paroles et pochettes</b> : The Session, GitHub, LRCLIB, MusicBrainz, Cover Art Archive.</li>
<li><b>Liens et vidéos</b> : YouTube, Spotify, SoundCloud, Google Drive, Google Agenda, DuckDuckGo
pour les icônes.</li>
<li><b>Fonctionnement</b> : GitHub pour l’appli elle-même, cdnjs et jsDelivr pour certains outils, Google
et Cloudflare pour relier tes appareils, Apple, Google ou ton navigateur pour les notifications.</li>
</ul>`],
  ["Les personnes que tu notes", `<p>Dans un groupe ou un cours, tu peux noter les coordonnées d’un
organisateur, d’un musicien ou d’un élève. Préviens-les, ne note que l’utile, et efface ce qui ne sert
plus. Pour un enfant, demande l’accord des parents.</p>`],
  ["Tes droits", `<ul>
<li><b>Voir et corriger</b> : tes données sont dans l’appli, et tu peux les modifier.</li>
<li><b>Récupérer</b> : ⚙️ Réglages → Données et partage → 💾 Sauvegardes.</li>
<li><b>Tout effacer</b> : ⚙️ Réglages → Compte → Mon compte → <b>Supprimer mon compte</b>.</li>
<li><b>Demander ou t’opposer</b> : écris au créateur de l’appli, comme indiqué plus haut.</li>
</ul><p>Si la réponse ne te convient pas, tu peux saisir la CNIL :
<a href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noopener">cnil.fr</a>.</p>`],
];

export const PRIVACY_EN = [
  ["In short", `<ul>
<li>Without an account, your tunes, notes and bands stay on your device.</li>
<li>With an account, they are also kept online, so you can get them back and share them.</li>
<li>No ads, and no data is sold.</li>
<li>You can delete your account at any time.</li>
</ul>`],
  ["Who is in charge", `<p>The creator of ReelMate is responsible for this data. To get in touch:
⚙️ Settings → Help and about → 💬 <b>Report a bug, suggest an idea</b>. Leave an email address if you
would like an answer.</p>`],
  ["What is kept online", `<p>Only if you have an account:</p><ul>
<li><b>Your account</b>: email address and, if you give them, nickname, name, instruments and photo.</li>
<li><b>Your catalogue</b>: tunes, sets, chord grids, notes and settings, with their backups.</li>
<li><b>Your exchanges</b>: friends, messages, shares, sessions and attendance.</li>
<li><b>Your bands and shared lessons</b>: calendar, answers, contacts, expenses, sales, cash reserves,
departure addresses.</li>
<li><b>Your devices</b>, if you turn on notifications.</li>
</ul><p>Audio recordings do not go to the server. Between two of your devices, they travel directly from
one to the other.</p>`],
  ["Who can see what", `<ul>
<li><b>All signed-in musicians</b>: your nickname, name, instruments, photo, the sessions, their messages
and who takes part.</li>
<li><b>Your friends</b>: your catalogue, if you leave it visible.</li>
<li><b>Members of a band</b>: everything noted in that band, including money. Other bands cannot see
it.</li>
<li><b>A stand-in</b>: only the gig they are called for (date, place, details, setlist and its music). Never
the money or the contacts.</li>
<li><b>You and the person you write to</b>: your private messages.</li>
<li><b>The ReelMate team</b>: visible catalogues, feedback, errors and statistics. The app shows them
neither your private messages nor your bands’ data.</li>
</ul><p>As with most online services, the people who run the server can technically access the database.
They only do so to fix a problem or answer your request.</p>`],
  ["Why", `<ul>
<li><b>To make what you use work</b>: account, backup, sharing, bands, messages.</li>
<li><b>To fix and improve the app</b>: error reports and usage statistics, sent even without an
account, and with your account if you are signed in. You can turn statistics off in ⚙️ Settings → Data and sharing.</li>
</ul>`],
  ["Where, and for how long", `<p>The database is hosted by Supabase, in London (United Kingdom).</p><ul>
<li><b>Account, catalogue, messages and bands</b>: until you delete them.</li>
<li><b>Online backups</b>: the last 3, plus one a day for 7 days and one a week for
8 weeks.</li>
<li><b>Errors</b>: 30 days.</li>
<li><b>Statistics</b>: about 13 months.</li>
</ul>`],
  ["Other services", `<p>Some features ask another service, which then receives your search and your
internet address:</p><ul>
<li><b>Addresses, venues, maps and distances</b>: IGN, Base Adresse Nationale, OpenStreetMap,
Photon (Komoot).</li>
<li><b>Tunes, lyrics and covers</b>: The Session, GitHub, LRCLIB, MusicBrainz, Cover Art Archive.</li>
<li><b>Links and videos</b>: YouTube, Spotify, SoundCloud, Google Drive, Google Calendar, DuckDuckGo for
icons.</li>
<li><b>Running the app</b>: GitHub for the app itself, cdnjs and jsDelivr for some tools, Google and
Cloudflare to connect your devices, Apple, Google or your browser for notifications.</li>
</ul>`],
  ["People you write down", `<p>In a band or a lesson, you can note the contact details of an organiser,
a musician or a pupil. Let them know, only note what is useful, and delete what is no longer needed.
For a child, ask the parents.</p>`],
  ["Your rights", `<ul>
<li><b>See and correct</b>: your data is in the app, and you can change it.</li>
<li><b>Take it with you</b>: ⚙️ Settings → Data and sharing → 💾 Backups.</li>
<li><b>Delete everything</b>: ⚙️ Settings → Account → My account → <b>Delete my account</b>.</li>
<li><b>Ask or object</b>: write to the creator of the app, as explained above.</li>
</ul><p>If the answer does not suit you, you can contact the French authority, the CNIL:
<a href="https://www.cnil.fr/en" target="_blank" rel="noopener">cnil.fr</a>.</p>`],
];
