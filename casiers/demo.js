/* /Vestiaire — casiers/demo.js : le vestiaire d'exemple, montré à qui n'est pas connecté. Rien n'est enregistré. */
(function () {
  const VE = window.VE,
    V = VE.V;
  const PAGES = [22, 20, 0, 25, 31, 12, 20, 20, 24, 0, 28, 30, 35, 0, 21, 20, 20, 26, 40, 33, 20, 25, 0, 22, 30, 18],
    REPAS = [3, 3, 2, 3, 3, 3, 2, 3, 3, 1, 3, 3, 3, 0, 3, 3, 3, 3, 2, 3, 3, 3, 0, 3, 3, 2],
    SPORT = [1, 3, 5, 8, 10, 12, 13, 15, 17, 19, 20, 22, 24, 26];
  VE.demo = auj => {
    const debut = V.plus(auj, -25),
      cree = V.plus(auj, -200),
      base = { obj: null, jours: [0, 1, 2, 3, 4, 5, 6], pauses: [], cree, partage: false },
      e = {
        ...V.vide(),
        casiers: [
          { ...base, id: 'csport', nom: 'Sport', c: 'bleu', p: 'sport' },
          {
            ...base,
            id: 'crepas',
            nom: 'Nourriture',
            c: 'peche',
            p: 'repas',
            obj: { u: 'repas', n: 3, par: 'j', des: 'un' }
          },
          {
            ...base,
            id: 'clivre',
            nom: 'Lecture',
            c: 'lilas',
            p: 'livre',
            partage: true,
            obj: { u: 'pages', n: 20, par: 'j', des: 'un' }
          },
          { ...base, id: 'csommeil', nom: 'Sommeil', c: 'indigo', p: 'lune', pauses: [[V.plus(auj, -54), null]] }
        ],
        jours: { csport: {}, crepas: {}, clivre: {}, csommeil: {} },
        depuis: cree
      };
    for (let i = 0; i < 26; i++) {
      const d = V.plus(debut, i);
      if (SPORT.includes(i + 1))
        e.jours.csport[d] = { f: 1, ...(i % 3 ? {} : { s: i % 2 ? 'Padel' : 'Course', m: i % 2 ? 90 : 40, x: 3 }) };
      if (REPAS[i]) e.jours.crepas[d] = { f: 1, r: { 1: 2, 2: 3, 3: 11 }[REPAS[i]], n: REPAS[i] };
      if (PAGES[i]) e.jours.clivre[d] = { f: 1, n: PAGES[i] };
    }
    for (let i = 29; i < 180; i++) {
      const d = V.plus(auj, -i),
        h = (i * 7 + i * i * 3) % 10;
      if (h < 4) e.jours.csport[d] = { f: 1 };
      if (h < 8) e.jours.crepas[d] = { f: 1, r: 11, n: 3 };
      if (h > 2) e.jours.clivre[d] = { f: 1, n: 10 + h * 2 };
    }
    V.trophees(e, auj).forEach(t => t.gagne && (e.troph[t.id] = auj));
    const t = Date.now();
    e.recus = [
      { nom: 'Hugo', at: t - 2 * 36e5 },
      { nom: 'Léa', at: t - 26 * 36e5 }
    ];
    return e;
  };
  VE.demoAmis = () => [
    { id: 'hugo', nom: 'Hugo', encourage: true, series: [{ nom: 'Course', c: 'bleu', p: 'sport', n: 34, u: 'jour' }] },
    { id: 'lea', nom: 'Léa', encourage: false, series: [{ nom: 'Lecture', c: 'peche', p: 'livre', n: 26, u: 'jour' }] },
    {
      id: 'nathan',
      nom: 'Nathan',
      encourage: false,
      series: [{ nom: 'Sport', c: 'vert', p: 'sport', n: 12, u: 'jour' }]
    },
    {
      id: 'emma',
      nom: 'Emma',
      encourage: false,
      series: [{ nom: 'Étirements', c: 'indigo', p: 'etirement', n: 0, u: 'jour', pause: true }]
    }
  ];
})();
