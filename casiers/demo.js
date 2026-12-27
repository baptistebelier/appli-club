/* /Vestiaire — casiers/demo.js : le vestiaire d'exemple, montré à qui n'est pas connecté. Rien n'est enregistré. */
(function () {
  const VE = window.VE,
    V = VE.V;
  const PAGES = [22, 20, 0, 25, 31, 12, 20, 20, 24, 0, 28, 30, 35, 0, 21, 20, 20, 26, 40, 33, 20, 25, 0, 22, 30, 18],
    REPAS = [3, 3, 2, 3, 3, 3, 2, 3, 3, 1, 3, 3, 3, 0, 3, 3, 3, 3, 2, 3, 3, 3, 0, 3, 3, 2],
    SPORT = [1, 3, 5, 8, 10, 12, 13, 15, 17, 19, 20, 22, 24];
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
    const O = (id, nom, p, un, pl, total, deja, plus = {}) => ({
        id,
        nom,
        p,
        un,
        pl,
        v: 0,
        total,
        deja,
        mode: 'a',
        fini: null,
        ...plus
      }),
      PR = (id, nom, p, casier, objs, plus = {}) => ({
        id,
        nom,
        p,
        casier,
        vise: null,
        pause: false,
        fini: null,
        rouvert: false,
        objs,
        ...plus
      });
    e.projets = [
      PR('ppile', 'Ma pile à lire', 'marque', 'clivre', [
        O('odune', 'Dune', 'livre', 'page', 'pages', 661, 0),
        O('olivres', 'Livres de l’année', 'marque', 'livre', 'livres', 12, 8),
        O('osapiens', 'Sapiens', 'globe', 'page', 'pages', 512, 0),
        O('oetranger', 'L’Étranger', 'soleil', 'page', 'pages', 184, 120)
      ]),
      PR(
        'pmarathon',
        'Marathon de Paris',
        'route',
        'csport',
        [
          O('okilometres', 'Kilomètres courus', 'chaussure', 'kilomètre', 'kilomètres', 600, 170, { v: 1 }),
          O('orenfo', 'Renforcement', 'haltere', 'séance', 'séances', 20, 6)
        ],
        { vise: V.plus(auj, 105) }
      ),
      PR('pitalien', 'Apprendre l’italien', 'langue', null, [
        O('ovocabulaire', 'Vocabulaire', 'langue', '%', '%', 100, 30, { mode: 'b' })
      ]),
      PR('pcuisine', 'Cuisiner maison', 'casserole', 'crepas', [
        O('orecettes', 'Recettes', 'casserole', 'recette', 'recettes', 20, 5)
      ]),
      PR(
        'pdixlivres',
        'Lire 10 livres',
        'marque',
        'clivre',
        [O('odixlus', 'Livres', 'livre', 'livre', 'livres', 10, 10)],
        {
          fini: V.plus(auj, -27)
        }
      )
    ];
    const noter = (id, l) => (e.jours[id] = Object.fromEntries(l.map(([il, n]) => [V.plus(auj, -il), { n }])));
    noter(
      'odune',
      [1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((il, i) => [
        il,
        [30, 22, 40, 25, 32, 28, 20, 35, 24, 30, 26, 18, 34, 30][i]
      ])
    );
    noter('oetranger', [
      [15, 24],
      [17, 40]
    ]);
    noter('olivres', [[15, 1]]);
    noter('okilometres', [
      [2, 13],
      [5, 8.5],
      [9, 12],
      [12, 10.5]
    ]);
    noter('orenfo', [
      [4, 1],
      [11, 1]
    ]);
    noter('ovocabulaire', [
      [1, 5],
      [6, 10]
    ]);
    noter('orecettes', [
      [3, 1],
      [8, 1]
    ]);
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
