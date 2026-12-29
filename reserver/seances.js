/* « Mes séances » sur la page de réservation (29/12/2026, Figma 350:2) : ce qui attend l'élève connecté et ce qu'il a déjà fait.
   Trois vues : B « Calendrier » par défaut, A « Liste » et C « Par formule » par le bouton « Affichage », retenu sur l'appareil.
   Les séances viennent de /api/public/resa/seances ; reserver.js prête ses briques et garde la main sur les étapes. */
window.MesSeances = function (R) {
  const { S, E, M, P, esc, dt, iso, plus, maj, jourLong, MOIS, JOURS, entete, page, charge, bouton, panneau } = R;
  const CLE = 'resa-seances-vue',
    VUES = [
      ['b', 'agenda', 'Calendrier', 'Le mois d’un coup d’œil'],
      ['a', 'menu', 'Liste', 'À venir, puis déjà faites mois par mois'],
      ['c', 'cours', 'Par formule', 'Chaque formule et ses séances']
    ];
  const grand = matchMedia('(min-width: 768px)');
  let choisie = '';
  const V = { onglet: 'avenir', mois: '', jour: '', nb: 3, ouvertes: null, tout: new Set() };
  const vue = () => {
    try {
      choisie = choisie || localStorage.getItem(CLE) || '';
    } catch (e) {
      /* stockage interdit : la vue tient jusqu'à la fermeture */
    }
    return VUES.some(v => v[0] === choisie) ? choisie : 'b';
  };
  const ecran = () => 'seances-' + vue();
  const s = (n, un, des) => `${n} ${n > 1 ? des || un + 's' : un}`;
  const auj = () => iso(new Date());
  const minutes = h => {
    const m = /(\d+)\s*h\s*(\d*)/.exec(h || '') || [0, 0, 0];
    return +m[1] * 60 + (+m[2] || 0);
  };
  const moisLong = m =>
    `${maj(MOIS[+m.slice(5) - 1])}${m.slice(0, 4) === auj().slice(0, 4) ? '' : ' ' + m.slice(0, 4)}`;
  const moisPlus = (m, n) => iso(new Date(+m.slice(0, 4), +m.slice(5) - 1 + n, 1, 12)).slice(0, 7);

  /* ---------- les séances de toutes ses fiches, dans l'ordre ---------- */
  const fiches = () => E.seances.fiches;
  const nomFiche = x => (fiches().length > 1 ? x.fiche.nom : '');
  const toutes = () =>
    fiches()
      .flatMap(f => f.seances.map(x => ({ ...x, fiche: f, formule: f.formules.find(k => k.k === x.f) })))
      .sort((a, b) => a.d.localeCompare(b.d) || minutes(a.h) - minutes(b.h));
  const aVenir = l => l.filter(x => !x.passee);
  const faites = l => l.filter(x => x.passee).reverse();
  const presentes = l => l.filter(x => x.passee && x.etat !== 'absent' && x.etat !== 'excuse');
  const quoi = x => [x.formule ? x.formule.nom : x.nom, nomFiche(x)].filter(Boolean).join(' · ');

  /* ---------- briques ---------- */
  const ETATS = { present: 'Présent', absent: 'Absent', excuse: 'Excusé' };
  const ligne = x =>
    `<li class="rs-seance"${x.passee ? ' data-passee' : ''}><span class="rs-seance__date" aria-hidden="true"><b>${dt(x.d).getDate()}</b>${MOIS[
      dt(x.d).getMonth()
    ]
      .slice(0, 4)
      .replace(/^(janv|févr|juil)$/, '$1.')
      .replace(
        /^(sept|octo|nove|déce)$/,
        m => m.slice(0, m === 'sept' ? 4 : 3) + '.'
      )}</span><span class="ligne__textes"><span class="ligne__titre"><span class="rs-cache">${esc(jourLong(x.d))}, </span>${esc(maj(JOURS[dt(x.d).getDay()]))}, ${esc(x.h)}</span><span class="ligne__detail">${esc(quoi(x))}</span></span>${
      ETATS[x.etat] ? `<span class="rs-etat" data-etat="${x.etat}">${ETATS[x.etat]}</span>` : ''
    }${
      x.annuler
        ? `<button class="bouton-picto bouton-picto--plat" type="button" data-a="annulerSeance" data-v="${esc(x.id)}" aria-label="Annuler ${esc(jourLong(x.d).toLowerCase())}">${P('fermer')}</button>`
        : ''
    }</li>`;
  const liste = l => `<ul class="rs-seances__liste">${l.map(ligne).join('')}</ul>`;
  const rien = texte => `<p class="rs-texte rs-seances__rien">${esc(texte)}</p>`;
  const regle = l =>
    l.some(x => x.annuler) ? '<p class="rs-texte rs-petit">Annulation gratuite jusqu’à 24 h avant.</p>' : '';
  const dans = d => {
    const n = Math.round((dt(d) - dt(auj())) / 864e5);
    return n <= 0 ? 'Aujourd’hui' : n === 1 ? 'Demain' : `Dans ${n} jours`;
  };
  /* la combientième de son pack */
  const rang = (x, l) => {
    if (!x.formule || !x.formule.total) return '';
    const n =
      x.formule.faites +
      aVenir(l)
        .filter(y => y.fiche === x.fiche && y.f === x.f && y.etat !== 'excuse')
        .indexOf(x) +
      1;
    return n > x.formule.faites && n <= x.formule.total ? `${n}${n === 1 ? 're' : 'e'} séance` : '';
  };
  function prochaine(l) {
    const x = aVenir(l).find(y => y.etat !== 'excuse');
    if (!x)
      return `<section class="rs-prochaine"><p class="rs-prochaine__petit">Prochaine séance</p><h2 class="rs-prochaine__titre">Rien de prévu</h2>${bouton('Réserver un cours', 'agenda', { classe: 'bouton--principal rs-large', a: 'formule' })}</section>`;
    return `<section class="rs-prochaine"><div class="rs-prochaine__haut"><p class="rs-prochaine__petit">Prochaine séance</p><span class="rs-prochaine__quand">${dans(x.d)}</span></div><h2 class="rs-prochaine__titre">${esc(jourLong(x.d))}, ${esc(x.h)}</h2><p class="rs-prochaine__petit">${esc([quoi(x), rang(x, l)].filter(Boolean).join(' · '))}</p><div class="rs-prochaine__gestes">${bouton('Mon agenda', 'agenda', { a: 'agendaSeance', v: x.id + '|' + x.d })}${x.annuler ? bouton('Annuler', '', { a: 'annulerSeance', v: x.id }) : ''}</div></section>`;
  }
  const bilan = l => {
    const n = l.filter(x => x.etat === 'absent').length;
    return `<dl class="rs-bilan">${[
      [presentes(l).length, 'faite', 'faites'],
      [aVenir(l).length, 'à venir', 'à venir'],
      [n, 'absence', 'absences']
    ]
      .map(([v, un, des]) => `<div><dt>${v > 1 ? des : un}</dt><dd>${v}</dd></div>`)
      .join('')}</dl>`;
  };
  const parMois = l => {
    const mois = [...new Set(l.map(x => x.d.slice(0, 7)))],
      vus = mois.slice(0, V.nb);
    return `${vus
      .map(m => {
        const du = l.filter(x => x.d.startsWith(m));
        return `<div class="rs-seances__mois"><h2 class="rs-section">${moisLong(m)}</h2><span class="rs-petit">${s(du.length, 'séance')}</span></div>${liste(du)}`;
      })
      .join('')}${
      mois.length > vus.length
        ? bouton('Voir les mois d’avant', 'bas', { classe: 'bouton--discret rs-large', a: 'moisAvant' })
        : ''
    }`;
  };

  /* ---------- A : la prochaine en grand, puis deux onglets (côte à côte dès l'iPad) ---------- */
  function enListe(l) {
    const suite = aVenir(l),
      passe = faites(l),
      pasEncore = rien('Tes séances faites s’afficheront ici.'),
      dedansSuite = suite.length ? liste(suite) : rien('Aucune séance prévue.');
    if (grand.matches)
      return `<div class="rs-deux-parts"><div class="rs-corps">${prochaine(l)}<section class="rs-carte rs-seances__boite"><h2 class="rs-section">À venir</h2>${dedansSuite}</section>${regle(suite)}</div><div class="rs-corps">${bilan(l)}<section class="rs-carte rs-seances__boite" aria-label="Déjà faites">${passe.length ? parMois(passe) : pasEncore}</section></div></div>`;
    const ici = V.onglet,
      onglet = (v, nom, n) =>
        `<button class="dossier__onglet" type="button" role="tab" data-a="ongletSeances" data-v="${v}" aria-selected="${ici === v}">${nom}<span class="rs-seances__nb">${n}</span></button>`;
    return `${ici === 'avenir' ? prochaine(l) : bilan(l)}<div class="dossier rs-seances__dossier"><div class="dossier__onglets" role="tablist" aria-label="Mes séances">${onglet('avenir', 'À venir', suite.length)}${onglet('faites', 'Déjà faites', presentes(l).length)}</div><div class="dossier__panneau" role="tabpanel">${ici === 'avenir' ? dedansSuite : passe.length ? parMois(passe) : pasEncore}</div></div>${ici === 'avenir' ? regle(suite) : ''}`;
  }

  /* ---------- B : le mois ; un jour touché montre ses séances ---------- */
  function enCalendrier(l) {
    const ce = auj(),
      bornes = [ce.slice(0, 7), ...l.map(x => x.d.slice(0, 7))].sort(),
      suivante = aVenir(l).find(x => x.etat !== 'excuse');
    if (!V.mois) {
      V.mois = suivante ? suivante.d.slice(0, 7) : ce.slice(0, 7);
      V.jour = suivante ? suivante.d : '';
    }
    const un = V.mois + '-01',
      nb = new Date(+V.mois.slice(0, 4), +V.mois.slice(5), 0).getDate(),
      du = l.filter(x => x.d.startsWith(V.mois)),
      jour = du.filter(x => x.d === V.jour),
      autres = du.filter(x => x.d !== V.jour),
      fleche = n =>
        `<button class="bouton-picto bouton-picto--plat" type="button" data-a="moisSeances" data-v="${n}" data-pas="${n}" aria-label="Mois ${n < 0 ? 'd’avant' : 'd’après'}"${(n < 0 ? V.mois > bornes[0] : V.mois < bornes.at(-1)) ? '' : ' disabled'}>${P(n < 0 ? 'gauche' : 'droite')}</button>`;
    const etatJour = x =>
      x.some(y => !y.passee && y.etat !== 'excuse')
        ? 'avenir'
        : x.every(y => y.etat === 'absent' || y.etat === 'excuse')
          ? 'absent'
          : 'faite';
    const cases = Array.from({ length: nb }, (_, i) => {
      const d = plus(un, i),
        x = du.filter(y => y.d === d),
        e = x.length ? etatJour(x) : '';
      return `<button class="rs-cal__jour rs-cal__jour--seance" type="button" data-a="jourSeances" data-v="${d}"${i ? '' : ` style="grid-column-start:${((dt(un).getDay() + 6) % 7) + 1}"`}${e ? ` data-etat="${e}" aria-pressed="${d === V.jour}"` : ' disabled'}${d === ce ? ' aria-current="date"' : ''} aria-label="${esc(jourLong(d))}${x.length ? `, ${s(x.length, 'séance')}, ${{ avenir: 'à venir', faite: 'faite', absent: 'absent' }[e]}` : ''}"><span>${i + 1}</span></button>`;
    }).join('');
    const cal = `<section class="rs-carte rs-cal" aria-label="Mes séances du mois"><div class="rs-cal__tete">${fleche(-1)}<h2 class="rs-cal__titre" aria-live="polite">${maj(MOIS[+V.mois.slice(5) - 1])} ${V.mois.slice(0, 4)}</h2>${fleche(1)}</div><div class="rs-cal__grille" data-periode="${V.mois}" data-genre="seances">${[1, 2, 3, 4, 5, 6, 0].map(j => `<span class="rs-cal__nom" aria-hidden="true">${JOURS[j].slice(0, 3)}</span>`).join('')}${cases}</div><p class="rs-legende"><span data-etat="faite">Faite</span><span data-etat="avenir">À venir</span><span data-etat="absent">Absent</span></p></section>`;
    const n = {
        f: presentes(autres).length,
        a: autres.filter(x => x.etat === 'absent').length,
        v: aVenir(autres).length
      },
      resume = [n.f && s(n.f, 'faite'), n.a && s(n.a, 'absence'), n.v && `${n.v} à venir`].filter(Boolean).join(', ');
    return `<div class="rs-deux-parts"><div class="rs-corps">${cal}</div><div class="rs-corps">${
      jour.length
        ? `<h2 class="rs-section">${esc(jourLong(V.jour))}</h2><section class="rs-carte rs-seances__boite">${liste(jour)}</section>`
        : ''
    }${
      autres.length
        ? `<div class="rs-seances__mois"><h2 class="rs-section">${jour.length ? 'Le reste du mois' : 'Tout le mois'}</h2><span class="rs-petit">${resume}</span></div><section class="rs-carte rs-seances__boite">${liste(autres)}</section>`
        : jour.length
          ? ''
          : rien('Aucune séance ce mois-ci.')
    }${regle(du)}</div></div>`;
  }

  /* ---------- C : une boîte par formule, puis les séances hors formule, puis ce qui est terminé ---------- */
  function blocs(l) {
    const out = [];
    fiches().forEach(f => {
      const siennes = l.filter(x => x.fiche === f);
      f.formules.forEach(k =>
        out.push({ k: f.id + '|' + k.k, nom: k.nom, fiche: f, formule: k, l: siennes.filter(x => x.f === k.k) })
      );
      const hors = siennes.filter(x => !x.formule);
      [...new Set(hors.map(x => x.nom))].forEach(nom =>
        out.push({ k: f.id + '|-' + nom, nom, fiche: f, l: hors.filter(x => x.nom === nom) })
      );
    });
    const rangBloc = b => (b.formule ? (b.formule.encours ? 0 : 2) : aVenir(b.l).length ? 1 : 3);
    return out.sort((a, b) => rangBloc(a) - rangBloc(b));
  }
  function parFormule(l) {
    const tous = blocs(l);
    if (!V.ouvertes) V.ouvertes = new Set(tous.slice(0, grand.matches ? 2 : 1).map(b => b.k));
    const bloc = (b, i) => {
      const f = b.formule,
        ouvert = V.ouvertes.has(b.k),
        fini = f && !f.encours,
        nFaites = f ? f.faites : presentes(b.l).length,
        nSuite = f ? Math.max(f.prevues, aVenir(b.l).length) : aVenir(b.l).length,
        detail = [
          fiches().length > 1 && b.fiche.nom,
          fini && 'Terminée',
          s(nFaites, 'faite'),
          nSuite && `${nSuite} à venir`
        ]
          .filter(Boolean)
          .join(' · '),
        rangees = [...aVenir(b.l), ...faites(b.l)],
        vues = V.tout.has(b.k) ? rangees : rangees.slice(0, 4),
        droit = f && f.encours && f.reste > 0 && R.droit(b.fiche.id, f.k);
      return `<article class="rs-bloc" data-bloc="${esc(b.k)}"${ouvert ? ' data-ouvert' : ''}${fini ? ' data-fini' : ''}><h2><button class="rs-bloc__tete" type="button" data-a="blocSeances" data-v="${esc(b.k)}" aria-expanded="${ouvert}"><span class="ligne__textes"><span class="ligne__titre">${esc(b.nom)}</span><span class="ligne__detail">${esc(detail)}</span></span>${droit ? `<span class="rs-bloc__reste">${f.reste} à placer</span>` : ''}${P('bas', 'rs-bloc__chevron')}</button></h2>${
        ouvert
          ? `<div class="rs-bloc__corps">${f && f.total && f.encours ? R.ronds(f.total, Math.min(f.total, f.faites), 0, f.prevues) : ''}${
              rangees.length
                ? `<div class="rs-seances__boite rs-bloc__liste">${liste(vues)}${rangees.length > vues.length ? bouton(`Voir ${rangees.length - vues.length > 1 ? `les ${rangees.length - vues.length} autres` : 'l’autre'}`, 'bas', { classe: 'bouton--discret rs-large', a: 'toutBloc', v: b.k }) : ''}</div>`
                : rien('Aucune séance pour le moment.')
            }${droit ? bouton('Poser mes dates', 'agenda', { classe: (i ? 'bouton--surface' : 'bouton--principal') + ' rs-large', a: 'poser1', v: b.fiche.id + '|' + f.k }) : ''}</div>`
          : ''
      }</article>`;
    };
    // dès l'iPad : deux colonnes indépendantes, ouvrir une boîte ne pousse que la sienne
    const html = tous.map(bloc);
    return grand.matches && html.length > 1
      ? `<div class="rs-deux-parts"><div class="rs-corps">${html.filter((_, i) => i % 2 === 0).join('')}</div><div class="rs-corps">${html.filter((_, i) => i % 2).join('')}</div></div>${regle(l)}`
      : html.join('') + regle(l);
  }

  /* ---------- l'écran ---------- */
  function tete() {
    entete('Mes séances', `Avec ${R.prenomDe(E.o.coach)}`, 'mesFormules');
    const nom = VUES.find(v => v[0] === vue())[2];
    document
      .querySelector('#rs-entete')
      .insertAdjacentHTML(
        'beforeend',
        `<button class="rs-compte" type="button" data-a="affichageSeances" aria-label="Affichage : ${nom}">${P('filtre')}<span>Affichage</span></button>`
      );
  }
  function dessiner() {
    tete();
    const l = toutes();
    page(
      l.length || fiches().some(f => f.formules.length)
        ? { a: enListe, b: enCalendrier, c: parFormule }[vue()](l)
        : R.vide(
            'agenda',
            'Pas encore de séance',
            `Tes cours avec ${R.prenomDe(E.o.coach)} s’afficheront ici, faits et à venir.`,
            bouton('Réserver un cours', 'agenda', { classe: 'bouton--principal rs-large', a: 'formule' })
          ),
      ecran()
    );
  }
  /* lues d'avance depuis « Mes formules » : l'écran s'ouvre d'habitude sans attendre */
  let lecture = null;
  function lire() {
    if (E.demo) return Promise.resolve((E.seances = demo()));
    if (E.seances) return Promise.resolve(E.seances);
    if (lecture && lecture.moi === E.moi) return lecture.p;
    const moi = E.moi,
      p = R.appel(`seances?c=${encodeURIComponent(E.c)}&k=${encodeURIComponent(E.k)}`)
        .then(x => (E.moi === moi ? (E.seances = x) : lire()))
        .finally(() => (lecture = lecture && lecture.p === p ? null : lecture));
    lecture = { moi, p };
    return p;
  }
  async function ouvrir(garde) {
    if (!garde) Object.assign(V, { onglet: 'avenir', mois: '', jour: '', nb: 3, ouvertes: null, tout: new Set() });
    if (!E.seances && !E.demo) {
      tete();
      charge(ecran(), true);
    }
    try {
      await lire();
    } catch (e) {
      if (!R.ici()) return;
      return page(
        R.vide(
          'attention',
          'Tes séances n’arrivent pas',
          e.message,
          bouton('Réessayer', 'recharger', { classe: 'bouton--surface rs-large', a: 'mesSeances' })
        )
      );
    }
    if (R.ici()) dessiner();
  }
  grand.addEventListener('change', () => R.ici() && E.seances && dessiner());

  /* le mois d'à côté, prêt derrière le bord */
  window.Socle.transitions.voisines(n => {
    if (document.querySelector('#rs-page').dataset.ecran !== 'seances-b' || !E.seances) return '';
    const garde = { mois: V.mois, jour: V.jour };
    V.mois = moisPlus(V.mois, n);
    V.jour = '';
    try {
      return enCalendrier(toutes());
    } finally {
      Object.assign(V, garde);
    }
  });

  const A = {
    mesSeances: () => R.aller(),
    ongletSeances: v => ((V.onglet = v), dessiner()),
    moisAvant: () => ((V.nb += 6), dessiner()),
    moisSeances: v => {
      V.mois = moisPlus(V.mois, +v);
      V.jour = '';
      M.mois(dessiner);
    },
    jourSeances: v => ((V.jour = V.jour === v ? '' : v), dessiner()),
    blocSeances: v => {
      if (!V.ouvertes.delete(v)) V.ouvertes.add(v);
      dessiner();
    },
    toutBloc: v => (V.tout.add(v), dessiner()),
    agendaSeance: v => {
      const x = toutes().find(y => y.id + '|' + y.d === v);
      if (x) R.agenda([{ d: x.d, t: minutes(x.h) }], { nom: x.nom, duree: x.min || 60 });
    },
    affichageSeances: () =>
      panneau(
        'Affichage',
        `<div class="liste" role="group" aria-label="Choisir l’affichage">${VUES.map(([v, picto, nom, detail]) => {
          const ici = v === vue();
          return `<button class="ligne" type="button" data-a="vueSeances" data-v="${v}" aria-pressed="${ici}"${ici ? ' aria-selected="true"' : ''}>${P(picto)}<span class="ligne__textes"><span class="ligne__titre">${nom}</span><span class="ligne__detail">${detail}</span></span>${ici ? P('cocher') : ''}</button>`;
        }).join('')}</div>`
      ),
    vueSeances: v => {
      choisie = v;
      try {
        localStorage.setItem(CLE, v);
      } catch (e) {
        /* stockage interdit : la vue tient jusqu'à la fermeture */
      }
      S.fermer(document.querySelector('#rs-panneau'));
      scrollTo(0, 0);
      dessiner();
    }
  };

  /* la démonstration : son pack en cours, un groupe chaque semaine, un pack terminé */
  function demo() {
    const f = E.moi.fiches[0],
      d = f.droits[0],
      j = n => plus(auj(), n),
      x = (id, n, h, nom, k, etat) => ({ id, d: j(n), h, min: 60, nom, f: k, passee: n < 0, etat });
    return {
      fiches: [
        {
          id: f.id,
          nom: f.nom,
          formules: [
            {
              k: d.k,
              t: 'pack',
              nom: d.nom,
              total: d.total,
              faites: d.faites,
              prevues: d.aVenir.length,
              reste: d.reste,
              encours: true
            },
            { k: 'h:0', t: 'pack', nom: 'Pack 5 séances', total: 5, faites: 5, prevues: 0, reste: 0, encours: false }
          ],
          seances: [
            ...f.cours.map(c => ({
              id: c.id,
              d: c.d,
              h: c.h,
              min: 60,
              nom: c.nom,
              f: d.k,
              passee: false,
              etat: '',
              annuler: true
            })),
            ...[7, 14, 21].map(n => x('g1', n, '19 h', 'Groupe du soir', '', '')),
            ...[7, 14, 21, 28, 35, 42].map((n, i) =>
              x('g1', -n, '19 h', 'Groupe du soir', '', i === 2 ? 'absent' : 'present')
            ),
            ...[5, 12, 19, 26].map(n => x('p' + n, -n, '17 h', d.nom, d.k, 'present')),
            ...[40, 47, 54, 61, 68].map(n => x('q' + n, -n, '17 h', 'Pack 5 séances', 'h:0', 'present'))
          ]
        }
      ]
    };
  }
  return { ouvrir, lire, A };
};
