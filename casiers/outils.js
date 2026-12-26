/* /Vestiaire — casiers/outils.js : pictos maison, dates en toutes lettres, petites briques de texte. */
(function () {
  Object.assign(window.SoclePictos, {
    sport: [
      'M16 8.500A5.500 6 0 1 0 5 8.500A5.500 6 0 1 0 16 8.500ZM13.500 13.500L19 21M8.500 7V7.100M12.500 7V7.100M10.500 10V10.100'
    ],
    repas: ['M7 3V8.500A2.500 2.500 0 0 0 12 8.500V3M9.500 3V21M18 21V3C15 5 14.500 9 15 13H18'],
    livre: [
      'M12 6C10 4.500 7 4 3 4.500V18C7 17.500 10 18 12 19.500C14 18 17 17.500 21 18V4.500C17 4 14 4.500 12 6ZM12 6V19.500'
    ],
    eau: ['M12 3C16 8 18 11 18 14A6 6 0 0 1 6 14C6 11 8 8 12 3Z'],
    etirement: ['M14 5A2 2 0 1 0 10 5A2 2 0 1 0 14 5ZM4 9L12 11L20 9M12 11V16M12 16L8 21M12 16L16 21'],
    pause: ['M9 6V18M15 6V18']
  });
  const f = (d, o) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', ...o }).format(new Date(d + 'T12:00:00Z')),
    grand = s => s.charAt(0).toUpperCase() + s.slice(1),
    jour = d => (+d.slice(8) === 1 ? '1er' : String(+d.slice(8)));
  const VE = (window.VE = { A: {}, S: {}, V: window.VRegles });
  VE.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  VE.P = (n, c) => window.Socle.picto(n, c);
  VE.grand = grand;
  VE.pluriel = (n, un, pl) => `${VE.nombre(n)} ${n >= 2 ? pl || un + 's' : un}`;
  VE.nombre = n => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(n);
  VE.unite = (n, u) => {
    const o = VE.V.UNITES[u];
    return `${VE.nombre(n)} ${n >= 2 ? u : o.un}`;
  };
  VE.date = {
    long: d => grand(`${f(d, { weekday: 'long' })} ${jour(d)} ${f(d, { month: 'long' })}`),
    court: d => `${jour(d)} ${f(d, { month: 'long' })}`,
    mois: d => grand(f(d, { month: 'long', year: 'numeric' })),
    moisCourt: d => grand(f(d, { month: 'short' })),
    /* « 21 au 27 décembre », « 28 décembre au 3 janvier » */
    entre: (a, b) =>
      a.slice(0, 7) === b.slice(0, 7)
        ? `${jour(a)} au ${VE.date.court(b)}`
        : `${VE.date.court(a)} au ${VE.date.court(b)}`,
    proche: d => {
      const n = VE.V.ecart(d, VE.D.auj());
      return n === 0 ? 'Aujourd’hui' : n === 1 ? 'Hier' : VE.date.long(d);
    }
  };
  VE.heure = t => {
    const h = new Date(t);
    return `${h.getHours()} h ${String(h.getMinutes()).padStart(2, '0')}`;
  };
  VE.duree = m =>
    m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}`;
  VE.RESSENTIS = ['Dur', 'Moyen', 'Bien', 'Top'];
  VE.JOURS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  VE.NOMS_JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
})();
