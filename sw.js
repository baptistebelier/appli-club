/* ---------- Service worker de l'appli du club : hors connexion + notifications push ----------
   Changer VERSION à chaque mise en ligne : l'ancien cache est supprimé à l'activation. */
const VERSION = '2027-02-08-calendrier-au-lacher';
/* /Dojo et /Vestiaire enregistrent ce même fichier avec « ?app=coach » et « ?app=vestiaire » : leur page et leurs fichiers à eux */
const APPS = { coach: ['dojo', '/Dojo'], vestiaire: ['vestiaire', '/Vestiaire'], club: ['buvette', '/Buvette'] };
const voulue = new URL(location.href).searchParams.get('app'),
  APP = Object.hasOwn(APPS, voulue) ? voulue : 'club',
  [PAGE, NOM] = APPS[APP],
  SHELL = PAGE + '.html',
  ICONE = APP === 'club' ? 'icon-180.png' : PAGE + '-icon-180.png'; // PAGE : la page à garder hors connexion (en-tête X-Club-Page) : jamais les anciennes
const CACHE = 'appli-' + APP + '-' + VERSION;
/* regroupement des notifications d'une même discussion (FIL_NOTIF) */
try {
  importScripts('fil-notif.js');
} catch (_) {}
/* Images et polices mises en cache dès l'installation ; les scripts et les styles sont lus dans la page (voir « cites ») */
const CORE = [
  'fonts/Anton-400-latin.woff2',
  'fonts/WorkSans-400-latin.woff2',
  'fonts/WorkSans-500-latin.woff2',
  'fonts/WorkSans-600-latin.woff2',
  // la forme des écrans pour le squelette : demandée par socle.js, jamais citée dans la page
  'socle/formes-' + { coach: 'dj', vestiaire: 've', club: 'bv' }[APP] + '.js'
].concat(
  APP === 'coach'
    ? ['coach.webmanifest', 'dojo-icon-180.png', 'dojo-icon-192.png', 'dojo-icon-512.png', 'img/dojo-favicon.png']
    : APP === 'vestiaire'
      ? [
          'vestiaire.webmanifest',
          'vestiaire-icon-180.png',
          'vestiaire-icon-192.png',
          'vestiaire-icon-512.png',
          'img/vestiaire-favicon.png',
          'buvette/ko/emoji-salut.webp',
          'buvette/ko/trop-content.webp',
          'buvette/ko/allez.webp',
          'buvette/ko/high-five.webp',
          'buvette/ko/pause-cafe.webp',
          'buvette/ko/emoji-clin-doeil.webp',
          'buvette/ko/emoji-confettis.webp',
          'buvette/ko/emoji-je-croise-les-doigts.webp'
        ]
      : ['manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'img/favicon.png']
);

self.addEventListener('install', e => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then(async c => {
        // les fichiers que la page cite vraiment : le fichier réuni en ligne, les fichiers séparés sur GitHub Pages
        const rep = await fetch(SHELL, { cache: 'no-cache' }),
          html = await rep.clone().text(),
          cites = [...html.matchAll(/(?:src|href)="([\w./-]+\.(?:js|css))"/g)].map(m => m[1]),
          page = SHELL.replace('.html', '');
        if (!html.includes('data-app="' + page + '"')) throw new Error('page inattendue');
        await c.addAll([...new Set(cites.concat(CORE))]);
        await c.put(SHELL, rep); // dès la première visite, l'appli s'ouvre sans réseau
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches
      .keys()
      .then(keys =>
        Promise.all(keys.filter(k => k.startsWith('appli-' + APP + '-') && k !== CACHE).map(k => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

/* index.html (et toute navigation) : réseau d'abord, cache en secours.
   css, js, icônes, polices : cache d'abord, réseau sinon (et on garde la réponse pour la prochaine fois). */
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  /* données du club (API du serveur) : jamais en cache, toujours fraîches */
  if (new URL(req.url).pathname.includes('/api/')) return;
  /* images des clubs (/medias/…) : gardées un an par le navigateur lui-même, pas dans le cache de l'appli
     (vidé à chaque mise à jour) */
  if (new URL(req.url).pathname.startsWith('/medias/')) return;
  const url = new URL(req.url),
    page = req.mode === 'navigate' || url.pathname.endsWith('/' + SHELL) || url.pathname.endsWith('/');
  if (page) {
    e.respondWith(
      fetch(req)
        .then(res => {
          if (res.ok && res.headers.get('X-Club-Page') === PAGE) {
            const copy = res.clone();
            caches.open(CACHE).then(c => c.put(SHELL, copy));
          }
          return res;
        })
        .catch(() => caches.open(CACHE).then(c => c.match(SHELL, { ignoreSearch: true })))
    );
    return;
  }
  const asset = url.origin === location.origin || /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!asset) return;
  // dans le cache de cette appli seulement : une autre appli du même site (/Pista) peut garder une vieille copie du fichier
  e.respondWith(
    caches.open(CACHE).then(c =>
      c.match(req, { ignoreSearch: url.origin === location.origin }).then(
        hit =>
          hit ||
          fetch(req).then(res => {
            if (res.ok || res.type === 'opaque') {
              const copy = res.clone();
              c.put(req, copy);
            }
            return res;
          })
      )
    )
  );
});

/* ---------- Notifications push ----------
   Le serveur envoie un JSON : {"title":"…","body":"…","url":"#/rec/r1","tag":"direct-r1"}
   url = écran à ouvrir dans l'appli (voir openFromUrl dans buvette/coque.js, BV.ouvrirLien). */
self.addEventListener('push', e => {
  let d = {};
  try {
    d = e.data ? e.data.json() : {};
  } catch (_) {
    d = { body: e.data ? e.data.text() : '' };
  }
  e.waitUntil(montrer(d));
});
/* le club ouvert dans l'appli (socle/appareil.js) ; vide : tous réunis, ou pas encore su */
async function clubOuvert() {
  try {
    const r = await (await caches.open('club-ouvert')).match('/club-ouvert-' + APP);
    return r ? await r.text() : '';
  } catch (_) {
    return '';
  }
}
/* une discussion : la notification encore affichée est remplacée (« 5 nouveaux messages dans Équipe 1 »), voir fil-notif.js */
async function montrer(d) {
  // un autre de mes clubs que celui qui est ouvert : une petite notification par club, sans le détail (une urgence passe entière)
  const club = (/[?&]club=([\w-]+)/.exec(d.url || '') || [])[1],
    ici = club && !d.urgent ? await clubOuvert() : '';
  if (ici && ici !== club)
    return self.registration.showNotification(d.title || NOM, {
      body: 'Il y a du nouveau dans ton autre club.',
      icon: ICONE,
      badge: ICONE,
      tag: 'autre-' + club,
      data: { url: '#/notifs?club=' + club }
    });
  let prev = null;
  if (d.fil && d.tag && self.registration.getNotifications)
    try {
      const l = await self.registration.getNotifications({ tag: d.tag });
      prev = l.length ? l[l.length - 1].data : null;
    } catch (_) {}
  const f = self.FIL_NOTIF
    ? self.FIL_NOTIF.filNotif(prev, d)
    : { body: d.body || '', data: { url: d.url || '' }, renotify: !!d.tag };
  return self.registration.showNotification(d.title || NOM, {
    body: f.body,
    icon: ICONE,
    badge: ICONE,
    tag: d.tag,
    data: f.data,
    renotify: f.renotify
  });
}

/* Toucher la notification : on remet l'appli au premier plan (ou on l'ouvre) sur le bon écran */
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const target = (e.notification.data && e.notification.data.url) || '';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      const win = list.find(c => c.url.startsWith(self.registration.scope));
      if (win) {
        win.postMessage({ type: 'open', url: target });
        return win.focus();
      }
      return self.clients.openWindow(new URL(target.startsWith('#') ? target : '', self.registration.scope).href);
    })
  );
});
