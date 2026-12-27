/* /Vestiaire — regles.js : tous les calculs (jours prévus, séries, objectifs, trophées) et les changements permis.
   Le même fichier sert au serveur (lib/vestiaire.js) et à l'appli : ce qui est coché sans réseau donne le même résultat partout.
   etat = { casiers: [casier], jours: { casier: { 'AAAA-MM-JJ': v } }, reg: { repos }, troph: { id: jour gagné }, lu }
   casier = { id, nom, c: couleur, p: picto, obj: null | { u, n, par: 'j' | 's', des: 'un' | 'tout' }, jours: [0…6], pauses: [[du, au]], cree, partage, hum: demander l'humeur }
   v = { f: 1 si la case est cochée, n: quantité, r: repas (un bit chacun), s: sport, m: minutes, x: ressenti 1 à 4, h: [humeurs], a: heure du geste }
   La case cochée (f) est rangée dans le jour : changer ou retirer un objectif ne décoche jamais un jour passé. */
(function (racine, fabrique) {
  if (typeof module === 'object' && module.exports) module.exports = fabrique();
  else racine.VRegles = fabrique();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const COULEURS = ['bleu', 'peche', 'lilas', 'lagon', 'indigo', 'vert'];
  const PICTOS = ['sport', 'repas', 'livre', 'eau', 'lune', 'etirement'];
  const UNITES = {
    repas: { un: 'repas', des: 'des repas', nom: 'Repas', premier: 'Dès le premier repas', pas: [1, 2], n: 3 },
    pages: { un: 'page', des: 'des pages', nom: 'Pages lues', premier: 'Dès la première page', pas: [5, 10], n: 20 },
    minutes: {
      un: 'minute',
      des: 'des minutes',
      nom: 'Minutes',
      premier: 'Dès la première minute',
      pas: [10, 30],
      n: 30
    },
    heures: { un: 'heure', des: 'des heures', nom: 'Heures', premier: 'Dès la première heure', pas: [1, 7], n: 8 },
    verres: { un: 'verre', des: 'des verres', nom: 'Verres', premier: 'Dès le premier verre', pas: [1, 2], n: 8 },
    km: { un: 'km', des: 'des kilomètres', nom: 'Kilomètres', premier: 'Dès le premier kilomètre', pas: [1, 5], n: 5 },
    fois: { un: 'fois', des: 'des fois', nom: 'Fois', premier: 'Dès la première fois', pas: [1, 2], n: 3 }
  };
  const REPAS = [
    [1, 'Petit-déjeuner'],
    [2, 'Déjeuner'],
    [4, 'Goûter'],
    [8, 'Dîner']
  ];
  /* de la moins à la plus agréable ; rangées dans cet ordre, jamais envoyées aux amis */
  const HUMEURS = [
    'triste',
    'colere',
    'decu',
    'stresse',
    'fatigue',
    'bof',
    'surpris',
    'calme',
    'content',
    'motive',
    'fier',
    'heureux'
  ];
  const MAX_CASIERS = 30;

  /* ---------- dates, écrites AAAA-MM-JJ, comptées en jours entiers (aucun fuseau, aucun changement d'heure) ---------- */
  const num = d => Math.round(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5);
  const texte = n => new Date(n * 864e5).toISOString().slice(0, 10);
  const plus = (d, n) => texte(num(d) + n);
  const ecart = (a, b) => num(b) - num(a);
  const rang = d => (num(d) + 3) % 7; // 0 = lundi
  const lundi = d => plus(d, -rang(d));
  const semaine = d => Array.from({ length: 7 }, (_, i) => plus(lundi(d), i));
  const debutMois = d => d.slice(0, 8) + '01';
  const finMois = d => texte(Math.round(Date.UTC(+d.slice(0, 4), +d.slice(5, 7), 0) / 864e5));
  const mois = d => Array.from({ length: +finMois(d).slice(8) }, (_, i) => plus(debutMois(d), i));
  const estJour = d => typeof d === 'string' && /^20\d\d-\d\d-\d\d$/.test(d) && !isNaN(num(d)) && texte(num(d)) === d;

  /* ---------- un casier, un jour ---------- */
  const casier = (e, id) => e.casiers.find(c => c.id === id);
  const valeur = (e, c, d) => (e.jours[c.id] || {})[d];
  const fait = (e, c, d) => !!(valeur(e, c, d) || {}).f;
  const pauseLe = (c, d) => (c.pauses || []).some(([du, au]) => d >= du && (!au || d < au));
  const enPause = c => (c.pauses || []).some(p => !p[1]);
  const prevu = (c, d) => c.jours.includes(rang(d)) && !pauseLe(c, d);
  /* ce qu'on attendait ce jour-là : le casier existait, ce jour était prévu */
  const attendu = (e, c, d) => fait(e, c, d) || (d >= c.cree && prevu(c, d));
  const servis = e => e.casiers.filter(c => !enPause(c));
  const parRepas = c => !!c.obj && c.obj.u === 'repas' && c.obj.par === 'j' && c.obj.n <= 4;
  const lesRepas = c =>
    ({ 1: [2], 2: [2, 8], 3: [1, 2, 8], 4: [1, 2, 4, 8] })[c.obj.n].map(b => REPAS.find(r => r[0] === b));
  const bits = r => REPAS.filter(([b]) => r & b).length;
  const quantite = (e, c, d) => (valeur(e, c, d) || {}).n || 0;
  const total = (e, c, jours) => Math.round(jours.reduce((s, d) => s + quantite(e, c, d), 0) * 10) / 10;
  const atteint = (e, c, d) => !!c.obj && (c.obj.par === 's' ? total(e, c, semaine(d)) : quantite(e, c, d)) >= c.obj.n;

  /* toucher la case : cochée, avec la quantité que ça dit forcément */
  function cocher(c, avant, heure) {
    if (avant && avant.f) {
      const { f, n, r, ...reste } = avant;
      return Object.keys(reste).some(k => k !== 'a') ? { ...reste, f: 0 } : null;
    }
    const v = { ...avant, f: 1 };
    if (!c.obj) return v;
    const tout = c.obj.par === 'j' && c.obj.des === 'tout';
    if (parRepas(c)) {
      const l = lesRepas(c).map(x => x[0]);
      if (tout) v.r = l.reduce((a, b) => a | b, 0);
      else if (!v.r) {
        const h = heure == null ? 0 : heure,
          voulu = h < 10.5 ? 1 : h < 15 ? 2 : h < 18 ? 4 : 8;
        v.r = l.includes(voulu) ? voulu : heure == null ? l[0] : l.find(b => b > voulu) || l[l.length - 1];
      }
      v.n = bits(v.r);
    } else if (tout) v.n = Math.max(v.n || 0, c.obj.n);
    else if (!v.n && ['fois', 'repas'].includes(c.obj.u)) v.n = 1;
    return v;
  }
  /* noter une quantité ou des repas : la case suit la règle du casier */
  function noter(c, avant, change) {
    const v = { ...avant, ...change };
    if ('r' in change) v.n = bits(v.r);
    if (c.obj && ('n' in change || 'r' in change))
      v.f = v.n >= (c.obj.par === 'j' && c.obj.des === 'tout' ? c.obj.n : 0.1) ? 1 : 0;
    return v.f || v.n || v.s || v.m || v.x || (v.h || []).length ? v : null;
  }

  /* ---------- séries ---------- */
  const cochesDe = (e, c) =>
    Object.entries(e.jours[c.id] || {})
      .filter(([, v]) => v.f)
      .map(([d]) => d)
      .sort();
  /* Du premier jour coché à aujourd'hui. Un jour non prévu ne compte pas ; aujourd'hui, pas encore coché, ne casse rien ;
     avec les jours de repos, un oubli est pardonné tous les 7 jours, sans s'ajouter au compte. */
  function suite(debut, auj, estFait, estPrevu, repos) {
    let n = 0,
      max = 0,
      pardon = null;
    if (!debut) return { n, max };
    for (let i = num(debut), fin = num(auj); i <= fin; i++) {
      const d = texte(i);
      if (estFait(d)) max = Math.max(max, ++n);
      else if (i === fin || !estPrevu(d)) continue;
      else if (repos && n && (pardon == null || i - pardon >= 7)) pardon = i;
      else {
        n = 0;
        pardon = null;
      }
    }
    return { n, max };
  }
  const repos = e => (e.reg || {}).repos !== false;
  function serie(e, c, auj) {
    const l = cochesDe(e, c);
    if (c.obj && c.obj.par === 's') {
      // l'objectif est par semaine : la série aussi ; la semaine en cours ne casse rien
      const debut = Object.keys(e.jours[c.id] || {}).sort()[0];
      let n = 0,
        max = 0;
      if (debut)
        for (let s = lundi(debut); s <= auj; s = plus(s, 7)) {
          if (atteint(e, c, s)) max = Math.max(max, ++n);
          else if (s !== lundi(auj) && semaine(s).some(d => prevu(c, d))) n = 0;
        }
      return { n, max, u: 'semaine' };
    }
    return {
      ...suite(
        l[0],
        auj,
        d => fait(e, c, d),
        d => prevu(c, d),
        repos(e)
      ),
      u: 'jour'
    };
  }
  /* la série de la personne : les jours avec au moins un casier coché */
  function serieGenerale(e, auj) {
    const jours = new Set(e.casiers.flatMap(c => cochesDe(e, c)));
    return suite(
      [...jours].sort()[0],
      auj,
      d => jours.has(d),
      d => e.casiers.some(c => attendu(e, c, d)),
      repos(e)
    );
  }
  const compte = (e, jours, l = e.casiers) => l.reduce((s, c) => s + jours.filter(d => fait(e, c, d)).length, 0);
  const pleine = (e, d) => {
    const l = e.casiers.filter(c => attendu(e, c, d));
    return l.length > 1 && l.every(c => fait(e, c, d));
  };

  /* ---------- trophées : 24, gagnés une fois pour toutes ---------- */
  const T = (groupe, quoi, l) => l.map(([cible, nom]) => ({ id: quoi + cible, groupe, quoi, cible, nom }));
  const TROPHEES = [
    ...T('Séries', 'suite', [
      [7, 'Une semaine'],
      [14, 'Deux semaines'],
      [30, 'Un mois'],
      [100, 'Cent jours'],
      [200, 'Deux cents'],
      [365, 'Un an']
    ]),
    ...T('Un même casier', 'casier', [
      [10, 'Dix jours'],
      [50, 'Cinquante'],
      [100, 'Cent jours'],
      [200, 'Deux cents'],
      [365, 'Trois cent soixante-cinq'],
      [500, 'Cinq cents']
    ]),
    ...T('Journées pleines', 'pleine', [
      [1, 'La première'],
      [7, 'Sept'],
      [30, 'Trente'],
      [50, 'Cinquante'],
      [100, 'Cent'],
      [200, 'Deux cents']
    ]),
    ...T('Vestiaire', 'case', [
      [1, 'Première case'],
      [1000, 'Mille cases']
    ]),
    ...T('Vestiaire', 'objectif', [
      [1, 'Premier objectif'],
      [50, 'Cinquante objectifs']
    ]),
    ...T('Vestiaire', 'ami', [[1, 'Premier ami']]),
    ...T('Vestiaire', 'retour', [[1, 'Le retour']])
  ];
  const PHRASES = {
    suite: n => [n + ' jours de suite', 'jours de suite'],
    casier: n => [n + ' jours cochés dans un même casier', 'jours'],
    pleine: n => [
      n > 1 ? n + ' journées avec tous les casiers cochés' : 'Une journée avec tous les casiers cochés',
      n > 1 ? 'journées' : 'journée'
    ],
    case: n => [n > 1 ? 'Mille cases cochées' : 'Ta toute première case cochée', n > 1 ? 'cases' : 'case'],
    objectif: n => [
      n > 1 ? 'Cinquante objectifs atteints' : 'Un objectif atteint pour la première fois',
      n > 1 ? 'objectifs' : 'objectif'
    ],
    ami: () => ['Un premier ami dans ton vestiaire', 'ami'],
    retour: () => ['Recocher une case après quatorze jours d’arrêt', 'retour']
  };
  function mesures(e, auj) {
    const jours = [...new Set(e.casiers.flatMap(c => cochesDe(e, c)))].sort();
    return {
      suite: serieGenerale(e, auj).max,
      casier: Math.max(0, ...e.casiers.map(c => cochesDe(e, c).length)),
      pleine: jours.filter(d => pleine(e, d)).length,
      case: e.casiers.reduce((s, c) => s + cochesDe(e, c).length, 0),
      objectif: e.casiers.reduce((s, c) => {
        if (!c.obj) return s;
        const l = Object.keys(e.jours[c.id] || {});
        return s + (c.obj.par === 's' ? [...new Set(l.map(lundi))] : l).filter(d => atteint(e, c, d)).length;
      }, 0),
      ami: (e.amis || []).length,
      retour: jours.some((d, i) => i && ecart(jours[i - 1], d) > 14) ? 1 : 0
    };
  }
  function trophees(e, auj) {
    const m = mesures(e, auj);
    return TROPHEES.map(t => ({
      ...t,
      phrase: PHRASES[t.quoi](t.cible)[0],
      unite: PHRASES[t.quoi](t.cible)[1],
      v: Math.min(m[t.quoi], t.cible),
      gagne: (e.troph || {})[t.id] || (m[t.quoi] >= t.cible ? auj : '')
    }));
  }
  const nouveaux = (e, auj) => trophees(e, auj).filter(t => t.gagne && !(e.troph || {})[t.id]);

  /* ---------- changements : chacun pose une valeur entière, le rejouer deux fois ne change rien ---------- */
  const court = (s, n) =>
    String(s == null ? '' : s)
      .replace(/[\u0000-\u001f]/g, ' ')
      .trim()
      .slice(0, n);
  const borne = (x, a, b) => Math.min(b, Math.max(a, x));
  const dixieme = (x, b) => borne(Math.round((+x || 0) * 10) / 10, 0, b);
  const ID = /^c[a-z0-9]{4,20}$/;
  const memeNom = (a, b) => a.toLocaleLowerCase('fr') === b.toLocaleLowerCase('fr');
  class Refus extends Error {}
  function propreCasier(c, avant, auj) {
    const nom = court(c.nom, 30);
    if (!nom) throw new Refus('Donne un nom à ce casier.');
    const o = c.obj && UNITES[c.obj.u] ? c.obj : null,
      jours = [
        ...new Set((Array.isArray(c.jours) ? c.jours : []).filter(j => Number.isInteger(j) && j >= 0 && j < 7))
      ].sort(),
      pauses = (Array.isArray(c.pauses) ? c.pauses : [])
        .filter(p => Array.isArray(p) && estJour(p[0]) && (p[1] == null || estJour(p[1])))
        .map(p => [p[0], p[1] || null])
        .slice(-60);
    return {
      id: c.id,
      nom,
      c: COULEURS.includes(c.c) ? c.c : COULEURS[0],
      p: PICTOS.includes(c.p) ? c.p : PICTOS[0],
      obj: o
        ? {
            u: o.u,
            n: Math.max(1, dixieme(o.n, 9999)),
            par: o.par === 's' ? 's' : 'j',
            des: o.des === 'tout' ? 'tout' : 'un'
          }
        : null,
      jours: jours.length ? jours : [0, 1, 2, 3, 4, 5, 6],
      pauses,
      cree: (avant && avant.cree) || (estJour(c.cree) && c.cree <= auj ? c.cree : auj),
      partage: !!c.partage,
      hum: !!c.hum
    };
  }
  function propreJour(v) {
    if (!v || typeof v !== 'object') return null;
    const j = { f: v.f ? 1 : 0 };
    if (+v.n > 0) j.n = dixieme(v.n, 99999);
    if (v.r & 15) j.r = v.r & 15;
    if (v.s) j.s = court(v.s, 24);
    if (+v.m > 0) j.m = borne(Math.round(+v.m), 0, 1440);
    if ([1, 2, 3, 4].includes(v.x)) j.x = v.x;
    const h = Array.isArray(v.h) ? HUMEURS.filter(k => v.h.includes(k)) : [];
    if (h.length) j.h = h;
    if (+v.a > 0) j.a = Math.round(+v.a);
    return j.f || j.n || j.s || j.m || j.x || j.h ? j : null;
  }
  const OPS = {
    casier(e, o, auj) {
      const c = o.c || {};
      if (!ID.test(c.id)) throw new Refus('Casier inconnu.');
      const i = e.casiers.findIndex(x => x.id === c.id),
        neuf = propreCasier(c, e.casiers[i], auj);
      if (e.casiers.some(x => x.id !== c.id && memeNom(x.nom, neuf.nom)))
        throw new Refus(`Tu as déjà un casier ${neuf.nom}. Choisis un autre nom.`);
      if (i >= 0) e.casiers[i] = neuf;
      else if (e.casiers.length >= MAX_CASIERS) throw new Refus(`Pas plus de ${MAX_CASIERS} casiers.`);
      else e.casiers.push(neuf);
    },
    ordre(e, o) {
      const l = Array.isArray(o.ids) ? o.ids : [],
        place = c => (l.includes(c.id) ? l.indexOf(c.id) : l.length);
      e.casiers = e.casiers
        .map((c, i) => [c, i])
        .sort((a, b) => place(a[0]) - place(b[0]) || a[1] - b[1])
        .map(x => x[0]);
    },
    suppr(e, o) {
      if (!ID.test(o.id)) return;
      e.casiers = e.casiers.filter(c => c.id !== o.id);
      delete e.jours[o.id];
    },
    jour(e, o, auj) {
      if (!casier(e, o.id)) return; // supprimé entre-temps sur un autre appareil
      if (!estJour(o.d) || o.d > auj) throw new Refus('Ce jour n’est pas encore arrivé.');
      const v = propreJour(o.v),
        j = (e.jours[o.id] = e.jours[o.id] || {});
      if (v) j[o.d] = v;
      else delete j[o.d];
    },
    reg(e, o) {
      if ('repos' in (o.r || {})) e.reg = { ...e.reg, repos: !!o.r.repos };
    },
    troph(e, o, auj) {
      e.troph = e.troph || {};
      const d = estJour(o.d) && o.d <= auj ? o.d : auj;
      (Array.isArray(o.ids) ? o.ids : []).forEach(id => {
        if (TROPHEES.some(t => t.id === id) && !e.troph[id]) e.troph[id] = d;
      });
    },
    lu(e, o) {
      e.lu = Math.max(e.lu || 0, Math.min(+o.at || 0, Date.now()));
    }
  };
  function appliquer(e, op, auj) {
    const f = op && Object.prototype.hasOwnProperty.call(OPS, op.t) && OPS[op.t];
    if (!f) throw new Refus('Changement inconnu.');
    f(e, op, auj);
    return e;
  }
  const vide = () => ({ casiers: [], jours: {}, reg: { repos: true }, troph: {}, lu: 0 });

  return {
    COULEURS,
    PICTOS,
    UNITES,
    REPAS,
    HUMEURS,
    TROPHEES,
    MAX_CASIERS,
    Refus,
    plus,
    ecart,
    rang,
    lundi,
    semaine,
    debutMois,
    finMois,
    mois,
    estJour,
    casier,
    valeur,
    fait,
    enPause,
    prevu,
    attendu,
    servis,
    parRepas,
    lesRepas,
    quantite,
    total,
    atteint,
    cocher,
    noter,
    cochesDe,
    serie,
    serieGenerale,
    compte,
    pleine,
    trophees,
    nouveaux,
    memeNom,
    appliquer,
    vide
  };
});
