/* Nouvelle /Dojo — dojo/formules.js : la carte des prix (Figma 303:2, version A, validée le 28/12/2026).
   Une carte par façon de jouer, un prix par tuile ; les packs et leurs séances ; les abonnements. On touche un prix pour
   le changer, un cadre en pointillés pour en ajouter un. Le terrain et les ronds viennent de socle/cours.js, comme sur la
   page publique ; l'enregistrement, de dojo/offres.js. */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    P = DJ.P,
    C = window.Cours,
    esc = DJ.esc;
  const O = () => D.offres || {};
  const refus = t => window.Socle.message({ etat: 'erreur', titre: t });
  const PERIODES = { mois: 'mois', trimestre: 'trimestre', '6 mois': '6 mois', an: 'an' };
  const nombreDe = f => Math.max(1, +f.joueurs || 1);
  const chacun = f => f.par === 'personne' && nombreDe(f) > 1;
  const nomPack = p => p.nom || `Pack ${p.seances} séances`;
  const lien = (sorte, id) => `data-a="offre" data-sorte="${sorte}"${id ? ` data-id="${esc(id)}"` : ''}`;
  const cache = x => (x.masque ? ` data-masque` : '');
  const oeil = x => (x.masque ? `${P('oeilbarre')}<span class="lecteur">Masqué sur ta page. </span>` : '');

  /* ---------- l'onglet ---------- */
  const FAMILLES = [
    ['solo', 'Individuel', 1, 'Une durée', n => n === 1],
    ['duo', 'À deux', 2, 'Une durée', n => n === 2],
    ['groupe', 'Collectif', 4, 'Un tarif', n => n > 2]
  ];
  const familleDe = f => FAMILLES.find(x => x[4](nombreDe(f)));
  const ajout = (attr, nom, c = '') =>
    `<button class="dj-prix__ajout${c}" type="button" ${attr}>${P('plus')}<span>${nom}</span></button>`;
  function famille([cle, nom, joueurs, quoi, ok], toutes) {
    const l = toutes
        .filter(f => ok(nombreDe(f)))
        .sort((a, b) => nombreDe(a) - nombreDe(b) || a.duree - b.duree || a.prix - b.prix),
      sports = new Set(l.map(f => f.sport)).size > 1,
      tous = l.length && l.every(chacun),
      court = f =>
        [cle === 'groupe' ? 'À ' + nombreDe(f) : '', C.duree(+f.duree || 60), sports ? f.sport : '']
          .filter(Boolean)
          .join(', '),
      vus = l.map(court),
      detail =
        cle === 'solo'
          ? 'Un élève et toi'
          : !l.length
            ? 'Pas encore proposé'
            : tous
              ? 'Prix par joueur'
              : l.some(chacun)
                ? 'Prix par joueur, ou pour la séance'
                : 'Prix pour la séance';
    return `<section class="dj-prix__carte" aria-label="${nom}"><div class="dj-prix__tete"><span class="dj-prix__scene">${C.terrain(l.length ? Math.max(...l.map(nombreDe)) : joueurs)}</span><span class="dj-prix__textes"><h4 class="dj-prix__nom">${nom}</h4><span class="t-petit t-second">${detail}</span></span></div><div class="dj-prix__tuiles">${l
      .map((f, i) => {
        // deux tarifs qui se ressemblent : leur nom les distingue
        const dit = vus.filter(v => v === vus[i]).length > 1 ? f.nom : vus[i];
        return `<button class="dj-prix__tuile" type="button" ${lien('formules', f.id)}${cache(f)} title="${esc(f.nom)}"><span class="dj-prix__quoi">${oeil(f)}<span>${esc(dit)}</span></span><b>${esc(C.euros(f.prix))}${!tous && chacun(f) ? '<small> / joueur</small>' : ''}</b></button>`;
      })
      .join('')}${ajout(`${lien('formules')} data-joueurs="${joueurs}"`, quoi)}</div></section>`;
  }
  function pack(p, toutes) {
    const f = toutes.find(x => x.id === p.formule),
      n = Math.max(1, +p.seances || 1);
    return `<button class="dj-prix__pack" type="button" ${lien('packs', p.id)}${cache(p)}><span class="dj-prix__haut"><span class="dj-prix__textes"><span class="t-corps-fort">${oeil(p)}${esc(nomPack(p))}</span><span class="t-petit">${esc([f ? familleDe(f)[1] : '', f ? C.duree(+f.duree || 60) : '', p.stage ? 'stage' : '', p.validite ? `valable ${p.validite} mois` : ''].filter(Boolean).join(', '))}</span></span><span class="dj-prix__prix"><b>${esc(C.euros(p.prix))}</b><span class="t-petit">${esc(C.euros(p.prix / n))} la séance</span></span></span>${C.ronds(n, 0)}</button>`;
  }
  function abo(a, toutes) {
    const f = toutes.find(x => x.id === a.formule);
    return `<button class="dj-prix__abo" type="button" ${lien('abos', a.id)}${cache(a)}><span class="dj-prix__textes"><span class="t-corps-fort">${oeil(a)}${esc(a.nom)}</span><span class="t-petit t-second">${esc([f ? f.nom : '', a.parMois ? DJ.pluriel(a.parMois, 'séance') + ' par mois' : ''].filter(Boolean).join(', ') || 'Toutes les formules')}</span></span><span class="dj-prix__prix"><b>${esc(C.euros(a.prix))}</b><span class="t-petit t-second">par ${esc(PERIODES[a.periode] || 'mois')}</span></span></button>`;
  }
  const bloc = (titre, detail, html) =>
    `<section class="dj-prix__bloc"><div class="dj-prix__titre"><h3>${titre}</h3><span class="t-petit t-second">${detail}</span></div><div class="dj-prix__grille">${html}</div></section>`;
  DJ.ongletFormules = () => {
    const o = O(),
      f = o.formules || [],
      p = o.packs || [],
      a = o.abos || [],
      m = [...f, ...p, ...a].filter(x => x.masque).length,
      combien = [
        f.length && DJ.pluriel(f.length, 'tarif'),
        p.length && DJ.pluriel(p.length, 'pack'),
        a.length && DJ.pluriel(a.length, 'abonnement')
      ].filter(Boolean);
    return `<div class="dj-prix"><div class="dj-prix__entete"><p class="t-petit t-second">${combien.length ? combien.join(', ') + '.' : 'Rien pour l’instant : commence par un cours à la séance.'}${m ? ` ${m} ${m > 1 ? 'sont masqués' : 'est masqué'}.` : ''}</p><div class="dj-prix__gestes">${
      DJ.pageOuverte()
        ? `<a class="bouton bouton--surface" href="${esc(DJ.adresseResa())}" target="_blank" rel="noopener">${P('dehors')}<span class="bouton__nom">Ma page</span></a>`
        : `<a class="bouton bouton--surface" href="#/reglage/reservation">${P('agenda')}<span class="bouton__nom">Ma page</span></a>`
    }<button class="bouton bouton--principal" type="button" ${lien('formules')}>${P('plus')}<span class="bouton__nom">Ajouter</span></button></div></div>${
      bloc('À la séance', 'Touche un prix pour le changer', FAMILLES.map(x => famille(x, f)).join('')) +
      bloc(
        'Packs',
        f.length ? 'Plusieurs séances, un seul prix' : 'Crée d’abord un cours à la séance',
        p.map(x => pack(x, f)).join('') + (f.length ? ajout(lien('packs'), 'Un pack', ' dj-prix__ajout--grand') : '')
      ) +
      bloc(
        'Abonnements',
        'Un prix par période',
        a.map(x => abo(x, f)).join('') + ajout(lien('abos'), 'Un abonnement', ' dj-prix__ajout--grand')
      )
    }</div>`;
  };

  /* ---------- le panneau : la même façon de faire pour les trois ---------- */
  const nombre = v =>
    parseFloat(
      String(v || '')
        .replace(/[\s€]/g, '')
        .replace(',', '.')
    );
  const ecrit = v => String(v).replace('.', ',');
  /* un nombre entre − et + ; il s'écrit aussi au clavier */
  const pas = (nom, titre, v, { de = 0, a = 100000, par = 1, unite = '', aide = '' } = {}) =>
    `<div class="dj-nombre" data-pas-de="${de}" data-pas-a="${a}" data-pas-par="${par}"><span class="dj-pas__titre" id="dj-nombre-${nom}">${titre}${aide ? `<small>${esc(aide)}</small>` : ''}</span><button class="bouton-picto" type="button" data-a="pasOffre" data-n="-1" aria-label="Moins">${P('moins')}</button><label class="dj-pas__valeur"><input name="${nom}" inputmode="decimal" autocomplete="off" aria-labelledby="dj-nombre-${nom}" value="${esc(ecrit(v))}" size="4">${unite ? `<span aria-hidden="true">${unite}</span>` : ''}</label><button class="bouton-picto" type="button" data-a="pasOffre" data-n="1" aria-label="Plus">${P('plus')}</button></div>`;
  DJ.pas = pas;
  DJ.nombre = nombre;
  DJ.suivrePas = f => suivre(f);
  const DUREES = [60, 90, 120];
  const nomAuto = v =>
    `Cours ${v.joueurs === 1 ? 'individuel' : v.joueurs === 2 ? 'duo' : `collectif à ${v.joueurs},`} ${C.duree(v.duree)}`;
  const question = (titre, html) => `<div class="dj-question"><p class="t-petit-fort">${titre}</p>${html}</div>`;
  function feuilleFormule(x, d) {
    const j = x.id ? nombreDe(x) : +d.joueurs || 1,
      memes = (O().formules || []).filter(f => nombreDe(f) === j),
      duree = +x.duree || DUREES.find(m => !memes.some(f => +f.duree === m)) || 60,
      proche = memes[0] || {},
      autre = !DUREES.includes(duree),
      nom = x.nom || nomAuto({ joueurs: j, duree });
    return (
      question(
        'Combien d’élèves ?',
        `<div class="dj-combien" role="radiogroup" aria-label="Combien d’élèves">${[1, 2, 3, 4, 5].map(n => `<button class="dj-combien__choix" type="button" role="radio" aria-checked="${n === 5 ? j > 4 : n === j}" data-a="combienOffre" data-n="${n}"${n === 5 ? ' aria-label="5 ou plus"' : ''}>${C.terrain(n === 5 ? 6 : n)}<span>${n === 5 ? '5 +' : n}</span></button>`).join('')}</div><div data-plus-de-4${j > 4 ? '' : ' hidden'}>${pas('joueurs', 'Élèves', j, { de: 1, a: 12 })}</div>`
      ) +
      question(
        'Quelle durée ?',
        DJ.segments(
          'duree',
          'Durée',
          DUREES.map(m => [String(m), C.duree(m)]).concat([['autre', 'Autre']]),
          autre ? 'autre' : String(duree)
        ) +
          `<div data-autre-duree${autre ? '' : ' hidden'}>${pas('minutes', 'Minutes', autre ? duree : 45, { de: 15, a: 300, par: 15 })}</div>`
      ) +
      pas('prix', 'Prix', x.prix == null ? proche.prix || 30 : x.prix, { par: 1, unite: '€' }) +
      `<div data-par${j > 1 ? '' : ' hidden'}>${DJ.segments(
        'par',
        'Le prix est',
        [
          ['personne', 'Par joueur'],
          ['seance', 'La séance']
        ],
        x.par || (j > 1 && proche.par) || 'personne'
      )}</div>` +
      pas('max', 'Places au maximum', Math.max(j, +x.max || 0), {
        de: 1,
        a: 60,
        aide: 'Pour chaque séance réservée. Tu peux le changer séance par séance.'
      }) +
      DJ.champ('nom', 'Nom', nom, { requis: true, max: 60 }) +
      DJ.segments(
        'sport',
        'Sport',
        [
          ['Padel', 'Padel'],
          ['Tennis', 'Tennis']
        ],
        x.sport || proche.sport || ((O().formules || [])[0] || {}).sport || 'Padel'
      )
    );
  }
  const liste = () => (O().formules || []).map(f => [f.id, f.nom]);
  const feuillePack = x =>
    DJ.choix('formule', 'Quel cours ?', liste(), x.formule || (liste()[0] || [])[0]) +
    pas('seances', 'Séances', x.seances || 10, { de: 2, a: 100 }) +
    pas('prix', 'Prix du pack', x.prix == null ? 100 : x.prix, { par: 5, unite: '€' }) +
    '<p class="t-petit t-second" data-revient role="status"></p>' +
    DJ.champ('nom', 'Nom', x.nom || '', { max: 60, aide: 'Vide : « Pack 10 séances ».' }) +
    pas('validite', 'Valable (mois)', x.validite || 0, { a: 60 }) +
    '<p class="t-petit t-second">Zéro : sans limite de temps.</p>' +
    `<div class="reglages__groupe">${DJ.inter('stage', 'Stage : 3 à 5 séances en 7 jours', !!x.stage, 'agenda')}</div>`;
  const feuilleAbo = x =>
    DJ.champ('nom', 'Nom', x.nom || '', { requis: true, max: 60 }) +
    DJ.choix('formule', 'Quel cours ?', [['', 'Tous']].concat(liste()), x.formule || '') +
    pas('prix', 'Prix', x.prix == null ? 80 : x.prix, { par: 5, unite: '€' }) +
    question('Payé chaque', DJ.segments('periode', 'Payé chaque', Object.entries(PERIODES), x.periode || 'mois')) +
    pas('parMois', 'Séances par mois', x.parMois == null ? 4 : x.parMois, { a: 31 }) +
    pas('duree', 'Engagement (périodes)', x.duree || 1, { de: 1, a: 36 });
  DJ.A.offre = d => {
    const sorte = d.sorte,
      x = (O()[sorte] || []).find(y => y.id === d.id) || {},
      neuf = !x.id,
      titre = {
        formules: ['Nouvelle formule', 'Formule'],
        packs: ['Nouveau pack', 'Pack'],
        abos: ['Nouvel abonnement', 'Abonnement']
      }[sorte][neuf ? 0 : 1],
      corps = { formules: feuilleFormule, packs: feuillePack, abos: feuilleAbo }[sorte](x, d);
    const p = DJ.panneau(
      titre,
      `<form class="dj-feuille" data-formule="${sorte}" data-id="${esc(x.id || '')}">${corps}<div class="reglages__groupe">${DJ.inter('visible', 'Visible sur ma page', !x.masque, 'oeil')}</div><button class="bouton bouton--principal bouton--plein" type="submit">${P('cocher')}<span class="bouton__nom">${neuf ? 'Ajouter' : 'Enregistrer'}</span></button>${neuf ? '' : `<button class="action-panneau action-panneau--danger" type="button" data-a="supprimerOffre" data-sorte="${sorte}" data-id="${esc(x.id)}">${P('corbeille')}<span class="bouton__nom">Supprimer</span></button>`}</form>`
    );
    const f = p.querySelector('[data-formule]'),
      v = lireFeuille(f);
    // le nom se remplit tout seul tant qu'on n'y a pas touché
    if (sorte === 'formules') f._auto = neuf || x.nom === nomAuto(v);
    suivre(f);
  };

  /* ---------- la feuille réagit sur place ---------- */
  const lireFeuille = f => {
    const v = DJ.lire(f);
    if (f.dataset.formule === 'formules') {
      v.joueurs = Math.round(nombre(v.joueurs)) || 1;
      v.duree = v.duree === 'autre' ? Math.round(nombre(v.minutes)) || 0 : +v.duree;
    }
    return v;
  };
  function suivre(f) {
    const v = lireFeuille(f),
      montre = (sel, oui) => {
        const z = f.querySelector(sel);
        if (z) z.hidden = !oui;
      };
    f.querySelectorAll('.dj-nombre').forEach(z => {
      const n = nombre(z.querySelector('input').value),
        [moins, plus] = z.querySelectorAll('button');
      moins.disabled = n <= +z.dataset.pasDe;
      plus.disabled = n >= +z.dataset.pasA;
    });
    if (f.dataset.formule === 'formules') {
      const large = v.joueurs > 4 || f._large;
      f.querySelectorAll('.dj-combien__choix').forEach(b =>
        b.setAttribute('aria-checked', String(b.dataset.n === '5' ? large : !large && +b.dataset.n === v.joueurs))
      );
      montre('[data-plus-de-4]', large);
      // jamais moins de places que d'élèves dans la formule
      const z = f.elements.max.closest('.dj-nombre');
      z.dataset.pasDe = v.joueurs;
      if (nombre(v.max) < v.joueurs) f.elements.max.value = v.joueurs;
      z.querySelector('button').disabled = !(nombre(f.elements.max.value) > v.joueurs);
      montre('[data-par]', v.joueurs > 1);
      montre('[data-autre-duree]', DJ.lire(f).duree === 'autre');
      if (f._auto && v.duree) f.elements.nom.value = nomAuto(v);
    }
    if (f.dataset.formule === 'packs') {
      const n = nombre(v.seances),
        prix = nombre(v.prix),
        x = (O().formules || []).find(y => y.id === v.formule),
        gain = x ? Math.round(x.prix * n - prix) : 0;
      f.querySelector('[data-revient]').textContent =
        n >= 1 && prix >= 0
          ? `Soit ${C.euros(prix / n)} la séance${gain >= 1 ? `, ${C.euros(gain)} de moins qu’à la séance` : ''}.`
          : '';
    }
  }
  const feuille = e => e.target.closest && e.target.closest('[data-formule]');
  ['input', 'choix', 'change'].forEach(n =>
    document.addEventListener(n, e => {
      const f = feuille(e);
      if (!f) return;
      if (e.target.name === 'nom')
        f._auto = !e.target.value.trim() && f.dataset.formule === 'formules' && n === 'change';
      suivre(f);
    })
  );
  document.addEventListener('click', e => {
    const f = e.target.closest('.option') && feuille(e);
    if (f) setTimeout(() => f.isConnected && suivre(f)); // une liste vient de changer
  });
  DJ.A.pasOffre = (d, b) => {
    const z = b.closest('.dj-nombre'),
      i = z.querySelector('input'),
      par = +z.dataset.pasPar,
      n = nombre(i.value) || 0,
      // de 32 à 35, puis de 5 en 5 : on tombe toujours sur un compte rond
      suivant = +d.n > 0 ? (Math.floor(n / par + 1e-9) + 1) * par : (Math.ceil(n / par - 1e-9) - 1) * par;
    i.value = ecrit(Math.min(+z.dataset.pasA, Math.max(+z.dataset.pasDe, suivant)));
    suivre(z.closest('form'));
    i.dispatchEvent(new Event('change', { bubbles: true }));
  };
  DJ.A.combienOffre = (d, b) => {
    const f = b.closest('form'),
      i = f.elements.joueurs;
    f._large = d.n === '5';
    if (!f._large || nombre(i.value) < 5) i.value = d.n;
    suivre(f);
  };

  /* ---------- enregistrer, supprimer ---------- */
  document.addEventListener('submit', ev => {
    const f = ev.target.closest('[data-formule]');
    if (!f) return;
    ev.preventDefault();
    const v = lireFeuille(f),
      sorte = f.dataset.formule,
      prix = nombre(v.prix);
    if (!(prix >= 0)) return refus('Prix à vérifier');
    const x = { id: f.dataset.id || DJ.nouvelId(sorte[0]).slice(0, 24), nom: v.nom, prix, masque: !v.visible };
    if (sorte === 'formules') {
      if (!(v.joueurs >= 1 && v.joueurs <= 12)) return refus('De 1 à 12 élèves');
      if (!(v.duree >= 15 && v.duree <= 300)) return refus('Entre 15 minutes et 5 heures');
      Object.assign(x, {
        sport: v.sport,
        joueurs: v.joueurs,
        duree: v.duree,
        max: Math.min(60, Math.max(v.joueurs, Math.round(nombre(v.max)) || 1)),
        par: v.joueurs > 1 ? v.par || 'seance' : 'seance'
      });
    }
    if (sorte === 'packs') {
      const n = nombre(v.seances);
      if (!(n >= 2)) return refus('Un pack compte au moins 2 séances');
      if (v.stage && (n < 3 || n > 5)) return refus('Un stage compte 3 à 5 séances');
      Object.assign(x, { formule: v.formule, seances: n, validite: nombre(v.validite) || 0, stage: !!v.stage });
    }
    if (sorte === 'abos')
      Object.assign(x, {
        formule: v.formule,
        periode: v.periode,
        parMois: nombre(v.parMois) || 0,
        duree: nombre(v.duree) || 1
      });
    DJ.garderOffres(
      o => {
        const l = (o[sorte] = o[sorte] || []),
          i = l.findIndex(y => y.id === x.id);
        if (i < 0) l.push(x);
        else l[i] = Object.assign({}, l[i], x);
      },
      f.dataset.id ? 'Enregistré' : 'Ajouté'
    );
  });
})();
