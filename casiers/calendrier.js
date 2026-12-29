/* /Vestiaire — casiers/calendrier.js : semaine, mois, année. Toucher un jour passé le coche ; un appui long ouvre son détail. */
(function () {
  const VE = window.VE,
    { D, A, V, P, esc } = VE;
  const F = (VE.F = { vue: 'semaine', casier: '', jour: '' });
  const ici = () => (F.jour && F.jour <= D.auj() ? F.jour : D.auj());
  const visibles = d => D.etat.casiers.filter(c => !V.enPause(c) || V.serie(D.etat, c, d).max);

  function semaine(auj) {
    const s = V.semaine(ici());
    return (
      VE.nav(VE.date.entre(s[0], s[6]), 'reculer', { apres: s[6] < auj }) +
      `<div class="ve-pile" data-periode="${s[0]}" data-genre="semaine">${V.servis(D.etat)
        .map((c, n0) => {
          const n = s.filter(d => V.fait(D.etat, c, d)).length;
          return `<section class="carte ve-pile ve-pile--serree"${n0 ? ` data-rang="casier ${n0}"` : ''}><div class="ve-entre"><h3 class="ve-rang">${VE.tuile(c)}<span class="t-fort">${esc(c.nom)}</span></h3><span class="t-petit t-second">${VE.pluriel(n, 'jour')}</span></div><div class="ve-sem"${n0 ? '' : ` data-rang="${s[0]}" data-choisi`}>${s.map((d, i) => `<div class="ve-sem__jour"><span${d === auj ? ' data-auj' : ''}>${VE.JOURS[i]}</span>${VE.jour(c, d, auj)}</div>`).join('')}</div></section>`;
        })
        .join('')}</div>`
    );
  }
  /* un jour qu'on touche : coché ou décoché */
  VE.jour = (c, d, auj) => {
    const on = V.fait(D.etat, c, d);
    return `<button class="ve-jour" type="button" role="checkbox" aria-checked="${on}" aria-label="${esc(c.nom)}, ${esc(VE.date.long(d))}" data-a="cocherCalendrier" data-id="${c.id}" data-d="${d}" data-cle="${c.id}${d}" data-long${d === auj ? ' data-auj' : ''}${d > auj ? ' disabled' : ''} ${VE.fond(c.c)}>${on ? P('cocher') : +d.slice(8)}</button>`;
  };
  VE.mois = (c, d0, auj) => {
    const l = V.mois(d0),
      choisie = V.lundi(ici()),
      // chaque jour sait dans quelle semaine il est : d'une vue à l'autre, la même ligne reste
      rang = d => ` data-rang="${V.lundi(d)}"${V.lundi(d) === choisie ? ' data-choisi' : ''}`;
    return `<div class="ve-mois">${VE.JOURS.map((j, i) => `<span class="ve-mois__nom"><span aria-hidden="true">${j}</span><span class="lecteur">${VE.NOMS_JOURS[i]}</span></span>`).join('')}${`<span${rang(l[0])}></span>`.repeat(V.rang(l[0]))}${l
      .map(d => {
        if (c)
          return VE.jour(c, d, auj)
            .replace(P('cocher'), String(+d.slice(8)))
            .replace('<button', '<button' + rang(d));
        const faits = D.etat.casiers.filter(x => V.fait(D.etat, x, d));
        return `<button class="ve-jour ve-jour--tous" type="button"${rang(d)} data-a="jour" data-d="${d}" data-cle="${d}"${d === auj ? ' data-auj' : ''}${d > auj ? ' disabled' : ''} aria-label="${esc(VE.date.long(d))}, ${faits.length ? VE.pluriel(faits.length, 'casier coché', 'casiers cochés') : 'rien de coché'}">${+d.slice(8)}<span class="ve-points">${faits
          .slice(0, 5)
          .map(x => `<i ${VE.fond(x.c)}></i>`)
          .join('')}</span></button>`;
      })
      .join('')}</div>`;
  };
  function choix() {
    const l = visibles(D.auj());
    if (F.casier && !l.some(c => c.id === F.casier)) F.casier = '';
    return VE.filtres('Casier', [['', 'Tout'], ...l.map(c => [c.id, c.nom])], F.casier, 'casierCalendrier');
  }
  function mois(auj) {
    const d = ici(),
      choisi = choix(),
      c = V.casier(D.etat, F.casier),
      l = V.mois(d),
      n = V.compte(D.etat, l, c ? [c] : undefined);
    return (
      choisi +
      VE.nav(VE.date.mois(d), 'reculer', { apres: l[l.length - 1] < auj }) +
      `<div class="carte"><div data-periode="${d.slice(0, 7)}" data-genre="mois">${VE.mois(c, d, auj)}</div></div>` +
      (c
        ? VE.liste([
            VE.ligne({
              avant: VE.tuile(c),
              titre: `${VE.pluriel(n, 'jour coché', 'jours cochés')}`,
              detail: 'Appui long sur un jour pour noter le détail',
              a: 'voirCasier',
              data: `data-id="${c.id}"`
            })
          ])
        : '')
    );
  }
  function annee(auj) {
    const d = ici(),
      a = d.slice(0, 4),
      choisi = choix(),
      c = V.casier(D.etat, F.casier),
      l = c ? [c] : D.etat.casiers,
      max = Math.max(1, l.length);
    let n = 0;
    const blocs = Array.from({ length: 12 }, (_, m) => {
      const m0 = `${a}-${String(m + 1).padStart(2, '0')}-01`,
        jours = V.mois(m0);
      let k = 0;
      const cases = jours
        .map(j => {
          const f = l.filter(x => V.fait(D.etat, x, j)).length;
          if (f) k++;
          return `<i${f ? ` data-fait style="opacity:${c ? 1 : (0.4 + (0.6 * f) / max).toFixed(2)}"` : ''}></i>`;
        })
        .join('');
      n += k;
      return `<button class="ve-an__mois" type="button" data-a="ouvrirMois" data-d="${m0}"${m0 > auj ? ' disabled' : ''} aria-label="${esc(VE.date.mois(m0))}, ${VE.pluriel(k, 'jour coché', 'jours cochés')}"><span>${esc(VE.date.moisCourt(m0))}</span><span class="ve-an__cases" ${c ? VE.fond(c.c) : ''}>${'<u></u>'.repeat(V.rang(m0))}${cases}</span></button>`;
    }).join('');
    return (
      choisi +
      VE.nav(a, 'reculer', { apres: a < auj.slice(0, 4) }) +
      `<div class="carte"><div class="ve-an" data-periode="${a}" data-genre="annee">${blocs}</div></div>` +
      VE.liste([
        VE.ligne({
          avant: c ? VE.tuile(c) : VE.case('agenda'),
          titre: VE.pluriel(n, 'jour coché', 'jours cochés'),
          detail: c ? c.nom : 'Au moins un casier dans la journée'
        })
      ])
    );
  }
  const SOUS = {
    semaine: 'Touche une case pour la cocher',
    mois: 'Touche un jour pour le cocher',
    annee: 'Touche un mois pour l’ouvrir'
  };
  VE.ECRANS.calendrier = {
    titre: () => ['Calendrier', F.vue === 'mois' && !F.casier ? 'Touche un jour pour le corriger' : SOUS[F.vue]],
    corps() {
      if (!D.etat.casiers.length)
        return VE.vide(
          'je-regarde',
          'Rien à cocher',
          'Ton calendrier se remplit dès ton premier casier.',
          VE.bouton('Créer un casier', 'nouveau', { genre: 'principal', picto: 'plus' })
        );
      return (
        VE.segments(
          'Période',
          [
            ['semaine', 'Semaine'],
            ['mois', 'Mois'],
            ['annee', 'Année']
          ],
          F.vue,
          'vueCalendrier'
        ) + { semaine, mois, annee }[F.vue](D.auj())
      );
    }
  };
  A.vueCalendrier = d => {
    F.vue = d.v;
    VE.redessiner();
  };
  A.casierCalendrier = d => {
    F.casier = d.v;
    VE.redessiner();
  };
  A.ouvrirMois = d => {
    F.jour = d.d;
    F.vue = 'mois';
    VE.dessiner(true);
  };
  /* un mois ou une année plus loin, sans dépasser aujourd'hui */
  VE.decaler = (d, vue, n) => {
    if (vue === 'semaine') d = V.plus(V.lundi(d), 7 * n);
    else if (vue === 'mois') d = n < 0 ? V.debutMois(V.plus(V.debutMois(d), -1)) : V.plus(V.finMois(d), 1);
    else d = `${+d.slice(0, 4) + n}-${n < 0 ? '12' : '01'}-01`;
    return d > D.auj() ? D.auj() : d;
  };
  /* la semaine, le mois ou l'année d'à côté, prêts derrière le bord */
  window.Socle.transitions.voisines(n => {
    if (VE.S.vue !== 'calendrier') return '';
    const garde = F.jour;
    F.jour = VE.decaler(ici(), F.vue, n);
    try {
      return VE.ECRANS.calendrier.corps();
    } finally {
      F.jour = garde;
    }
  });
  A.reculer = d => {
    F.jour = VE.decaler(ici(), F.vue, +d.n);
    VE.redessiner();
  };
  A.cocherCalendrier = d => {
    VE.changerCase(d.id, d.d, true);
    VE.demanderHumeur(d.id, d.d);
  };

  /* ---------- appui long (ou clic droit) : noter une quantité ce jour-là ---------- */
  let appui = null;
  const lacher = () => {
    if (appui) clearTimeout(appui.t);
    appui = null;
  };
  const ouvrir = b => {
    lacher();
    VE.appuiLong = performance.now();
    if (navigator.vibrate) navigator.vibrate(14);
    VE.noter(b.dataset.id, b.dataset.d);
  };
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-long]');
    lacher();
    VE.appuiLong = 0; // un nouveau toucher compte toujours
    if (b && !b.disabled && e.isPrimary && !e.button)
      appui = { x: e.clientX, y: e.clientY, t: setTimeout(() => ouvrir(b), 480) };
  });
  document.addEventListener(
    'pointermove',
    e => appui && Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 8 && lacher()
  );
  ['pointerup', 'pointercancel'].forEach(t =>
    document.addEventListener(t, () => {
      if (VE.appuiLong && performance.now() - VE.appuiLong < 5000)
        VE.appuiLong = t === 'pointerup' ? performance.now() : 0;
      lacher();
    })
  );
  addEventListener('scroll', lacher, { passive: true });
  document.addEventListener('contextmenu', e => {
    const b = e.target.closest('[data-long]');
    if (!b) return;
    e.preventDefault();
    if (!document.querySelector('dialog[open]')) ouvrir(b);
  });
})();
