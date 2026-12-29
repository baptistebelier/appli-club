/* /Vestiaire — casiers/casiers.js : ranger ses casiers, la fiche d'un casier, le régler ou en créer un. */
(function () {
  const VE = window.VE,
    { D, A, V, P, esc } = VE;
  const existe = id => !!V.casier(D.etat, id);

  VE.objectif = c =>
    c.obj ? `Rythme : ${VE.unite(c.obj.n, c.obj.u)} par ${c.obj.par === 's' ? 'semaine' : 'jour'}` : 'Case à cocher';
  const depuisPause = c => 'Depuis le ' + VE.date.court(c.pauses.find(p => !p[1])[0]);

  /* ---------- Mes casiers ---------- */
  VE.ECRANS.casiers = {
    parent: 'aujourdhui',
    titre: () => ['Mes casiers', V.servis(D.etat).length > 1 ? 'Glisse pour changer l’ordre' : ''],
    corps() {
      const servis = V.servis(D.etat),
        pauses = D.etat.casiers.filter(c => V.enPause(c));
      if (!D.etat.casiers.length)
        return `<div class="carte ve-pile"><h2 class="t-section">Aucun casier</h2><p class="t-petit t-second">Un casier par habitude à suivre.</p></div>`;
      return (
        (servis.length
          ? VE.section(
              'En service',
              `<div class="liste ve-liste" data-ranger>${servis
                .map(c =>
                  VE.ligne({
                    avant: VE.tuile(c),
                    titre: c.nom,
                    detail: VE.objectif(c),
                    a: 'voirCasier',
                    data: `data-id="${c.id}"`,
                    attr: `data-rang="${c.id}"`,
                    fin:
                      servis.length > 1
                        ? `<button class="ve-poignee" type="button" data-poignee data-cle="rang-${c.id}" aria-label="Déplacer ${esc(c.nom)} : flèches haut et bas">${P('deplacer')}</button>`
                        : P('droite', 'picto ligne__chevron')
                  })
                )
                .join('')}</div>`
            )
          : '') +
        (pauses.length
          ? VE.section(
              'En pause',
              VE.liste(
                pauses.map(c =>
                  VE.ligne({
                    avant: VE.tuile(c),
                    titre: c.nom,
                    detail: depuisPause(c),
                    a: 'voirCasier',
                    data: `data-id="${c.id}"`,
                    fin: VE.bouton('Reprendre', 'reprendre', { petit: true, data: `data-id="${c.id}"` })
                  })
                )
              )
            )
          : '')
      );
    },
    pied: () => VE.bouton('Nouveau casier', 'nouveau', { genre: 'principal', picto: 'plus' })
  };
  const ranger = ids => {
    const pauses = D.etat.casiers.filter(c => V.enPause(c)).map(c => c.id);
    if (VE.tenter({ t: 'ordre', ids: [...ids, ...pauses] })) VE.redessiner();
  };
  const ordre = z => [...z.querySelectorAll('[data-rang]')].map(l => l.dataset.rang);
  let g = null;
  document.addEventListener('pointerdown', e => {
    const p = e.target.closest('[data-poignee]');
    if (!p || !e.isPrimary || e.button) return;
    const ligne = p.closest('[data-rang]');
    g = { ligne, z: ligne.parentElement, y: e.clientY, id: e.pointerId };
    p.setPointerCapture(e.pointerId);
    ligne.dataset.deplacee = '';
  });
  document.addEventListener('pointermove', e => {
    if (!g || e.pointerId !== g.id) return;
    const { ligne } = g,
      av = ligne.previousElementSibling,
      ap = ligne.nextElementSibling,
      passe = (autre, faire) => {
        const y = ligne.offsetTop;
        faire(autre);
        g.y += ligne.offsetTop - y;
      };
    let d = e.clientY - g.y;
    if (av && d < -av.offsetHeight / 2) passe(av, a => a.before(ligne));
    else if (ap && d > ap.offsetHeight / 2) passe(ap, a => a.after(ligne));
    d = e.clientY - g.y;
    ligne.style.transform = `translateY(${d}px)`;
  });
  const poser = e => {
    if (!g || e.pointerId !== g.id) return;
    const { ligne, z } = g;
    g = null;
    delete ligne.dataset.deplacee;
    ligne.style.transform = '';
    deposer(z, ordre(z));
  };
  /* la liste dit qui garde son ordre ; sans rien dire, ce sont les casiers */
  const deposer = (z, ids) => (A[z.dataset.ranger] || ranger)(ids);
  document.addEventListener('pointerup', poser);
  document.addEventListener('pointercancel', poser);
  document.addEventListener('keydown', e => {
    const p = e.target.closest && e.target.closest('[data-poignee]'),
      n = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!p || !n) return;
    e.preventDefault();
    const l = p.closest('[data-rang]'),
      ids = ordre(l.parentElement),
      i = ids.indexOf(l.dataset.rang);
    if (!ids[i + n]) return;
    [ids[i], ids[i + n]] = [ids[i + n], ids[i]];
    deposer(l.parentElement, ids);
  });

  /* ---------- la fiche ---------- */
  let moisVu = '';
  function chiffres(c, auj) {
    const l = V.cochesDe(D.etat, c),
      n = l.length;
    if (!c.obj) {
      const s = V.semaine(auj),
        a = l.filter(d => d.startsWith(auj.slice(0, 5))).length;
      return [
        [VE.nombre(n), n > 1 ? 'jours cochés' : 'jour coché'],
        [l.filter(d => s.includes(d)).length, 'cette semaine'],
        [a, 'cette année']
      ];
    }
    const jours = Object.keys(D.etat.jours[c.id] || {}),
      t = V.total(D.etat, c, jours),
      f = (c.obj.par === 's' ? [...new Set(jours.map(V.lundi))] : jours).filter(d => V.atteint(D.etat, c, d)).length;
    return [
      [VE.nombre(n), n > 1 ? 'jours cochés' : 'jour coché'],
      [VE.nombre(t), VE.V.UNITES[c.obj.u].nom.toLowerCase()],
      [f, c.obj.par === 's' ? (f > 1 ? 'semaines tenues' : 'semaine tenue') : f > 1 ? 'jours tenus' : 'jour tenu']
    ];
  }
  /* les sept derniers jours, ou les six dernières semaines quand le rythme est à la semaine */
  function barres(c, auj) {
    const s = c.obj.par === 's',
      l = s
        ? [5, 4, 3, 2, 1, 0].map(i => V.plus(V.lundi(auj), -7 * i))
        : [6, 5, 4, 3, 2, 1, 0].map(i => V.plus(auj, -i)),
      v = l.map(d => (s ? V.total(D.etat, c, V.semaine(d)) : V.quantite(D.etat, c, d)));
    return `<section class="carte ve-pile"><h2 class="t-section">${s ? 'Six dernières semaines' : 'Sept derniers jours'}</h2>${VE.barres(
      v.map((n, i) => ({
        n,
        nom: s ? `${+l[i].slice(8)}/${+l[i].slice(5, 7)}` : +l[i].slice(8),
        fort: V.atteint(D.etat, c, l[i])
      })),
      c.c
    )}<p class="t-petit t-second">En couleur, ${s ? 'les semaines' : 'les jours'} où le rythme est tenu.</p></section>`;
  }
  VE.barres = (l, c) => {
    const max = Math.max(1, ...l.map(x => x.n));
    return `<div class="ve-barres" ${c ? VE.fond(c) : ''}>${l.map(x => `<div><b>${VE.nombre(x.n)}</b><i${x.fort ? ' data-fort' : ''} style="height:${Math.max(4, Math.round((x.n / max) * 120))}px"></i><span>${esc(x.nom)}</span></div>`).join('')}</div>`;
  };
  VE.ECRANS.casier = {
    parent: 'casiers',
    existe,
    ouvrir: () => (moisVu = ''),
    titre: id => {
      const c = V.casier(D.etat, id);
      return c ? [c.nom, V.enPause(c) ? 'En pause' : VE.objectif(c)] : ['Casier', ''];
    },
    outils: id => `<a class="bouton-picto" href="#/regler/${id}" aria-label="Régler ce casier">${P('reglages')}</a>`,
    corps(id) {
      const c = V.casier(D.etat, id),
        auj = D.auj(),
        m = moisVu || auj,
        s = V.serie(D.etat, c, auj),
        derniers = Object.keys(D.etat.jours[id] || {})
          .sort()
          .reverse()
          .slice(0, 5);
      return (
        VE.projetsDuCasier(c) +
        `<section class="ve-fonce">${VE.chiffres(chiffres(c, auj))}${s.max ? `<p class="t-petit t-second">Série en cours : ${VE.pluriel(s.n, s.u)}. La plus longue : ${VE.pluriel(s.max, s.u)}.</p>` : ''}</section>` +
        (V.enPause(c)
          ? `<div class="carte ve-pile"><p class="t-petit t-second">En pause ${esc(depuisPause(c).toLowerCase())}. Tes jours cochés sont gardés.</p>${VE.bouton('Reprendre', 'reprendre', { data: `data-id="${id}"` })}</div>`
          : '') +
        (c.obj ? barres(c, auj) : '') +
        `<section class="carte ve-pile">${VE.nav(VE.date.mois(m), 'moisCasier', { apres: V.finMois(m) < auj })}<div data-periode="${m.slice(0, 7)}">${VE.mois(c, m, auj)}</div><p class="t-petit t-second">Touche un jour pour le cocher. Appui long pour noter le détail.</p></section>` +
        VE.mesHumeurs(c, m) +
        (derniers.length
          ? VE.section(
              'Derniers jours',
              VE.liste(
                derniers.map(d =>
                  VE.ligne({
                    avant: VE.case('horloge'),
                    titre: VE.date.proche(d),
                    detail: VE.resume(c, d) || 'Sans détail',
                    a: 'noter',
                    data: `data-id="${id}" data-d="${d}"`
                  })
                )
              )
            )
          : '')
      );
    }
  };
  window.Socle.transitions.voisines(n => {
    const c = VE.S.vue === 'casier' && V.casier(D.etat, VE.S.id),
      m = VE.decaler(moisVu || D.auj(), 'mois', n);
    return c ? `<div data-periode="${m.slice(0, 7)}">${VE.mois(c, m, D.auj())}</div>` : '';
  });
  A.moisCasier = d => {
    moisVu = VE.decaler(moisVu || D.auj(), 'mois', +d.n);
    VE.redessiner();
  };

  /* ---------- régler, créer ---------- */
  let B = null; // le brouillon : rien n'est gardé avant « Enregistrer »
  const copie = c => JSON.parse(JSON.stringify(c));
  const nomPris = () => {
    const autre = D.etat.casiers.find(c => c.id !== B.id && V.memeNom(c.nom, B.nom.trim()));
    return autre ? `Tu as déjà un casier ${autre.nom}. Choisis un autre nom.` : '';
  };
  const champNom = () => {
    const err = nomPris();
    return `<div class="champ"${err ? ' data-etat="erreur"' : ''}><label class="champ__boite"><span class="champ__contenu"><input class="champ__saisie" id="ve-nom" data-cle="nom" data-i="nomCasier" maxlength="30" placeholder=" " autocomplete="off" value="${esc(B.nom)}"${err ? ' aria-invalid="true"' : ''} aria-describedby="ve-nom-aide"><span class="champ__nom">Nom</span></span><span class="champ__etat"></span></label><span class="champ__aide" id="ve-nom-aide" role="alert">${esc(err)}</span></div>`;
  };
  const NOMS = { bleu: 'Bleu', peche: 'Pêche', lilas: 'Lilas', lagon: 'Lagon', indigo: 'Indigo', vert: 'Vert' };
  /* six pictos sous la main (le sien d'abord s'il vient d'ailleurs), toute la bibliothèque derrière le bouton */
  const sousLaMain = () => (V.PICTOS.includes(B.p) ? V.PICTOS : [B.p, ...V.PICTOS.slice(0, 5)]);
  const pastilles = () =>
    `<div class="carte ve-pile"><div class="ve-pastilles" role="radiogroup" aria-label="Couleur">${V.COULEURS.map(k => `<button type="button" role="radio" aria-checked="${k === B.c}" aria-label="${NOMS[k]}" data-a="couleurCasier" data-v="${k}" data-cle="c-${k}" ${VE.fond(k)}>${k === B.c ? P('cocher') : ''}</button>`).join('')}</div><div class="ve-pastilles ve-pastilles--pictos" role="radiogroup" aria-label="Picto">${sousLaMain()
      .map(
        k =>
          `<button type="button" role="radio" aria-checked="${k === B.p}" aria-label="${esc(VE.nomPicto(k))}" data-a="pictoCasier" data-v="${k}" data-cle="p-${k}">${P(k)}</button>`
      )
      .join('')}</div>${VE.bouton('Tous les pictos', 'tousPictos', { picto: 'recherche' })}</div>`;
  function objectif() {
    const o = B.obj,
      u = o && V.UNITES[o.u],
      l = [
        VE.ligne({
          titre: 'Me fixer un rythme',
          detail: o
            ? `Oui : je compte ${o.par === 's' ? 'sur la semaine' : 'dans la journée'}.`
            : 'Non : une simple case à cocher.',
          fin: VE.interrupteur('Me fixer un rythme', !!o, 'avecObjectif')
        })
      ];
    if (o)
      l.push(
        VE.ligne({
          titre: 'Je compte',
          a: 'choisirUnite',
          fin: `<button class="ve-choix" type="button" data-a="choisirUnite" aria-label="Changer : ${u.des}">${u.des}${P('bas')}</button>`
        }),
        `<div class="ligne"><label class="ligne__textes" for="ve-objectif"><span class="ligne__titre">Mon rythme</span></label>${VE.compteur('ve-objectif', o.n, 'nombreObjectif', 1).replace('<input', '<input data-i="saisirObjectif" data-cle="objectif"')}</div>`,
        `<div class="ligne">${VE.segments(
          'Période',
          [
            ['j', 'Par jour'],
            ['s', 'Par semaine']
          ],
          o.par,
          'parObjectif'
        )}</div>`
      );
    const radio = (v, titre) =>
      `<button class="ligne" type="button" role="radio" aria-checked="${o.des === v}" data-a="desObjectif" data-v="${v}"><span class="ligne__textes"><span class="ligne__titre">${titre}</span></span><span class="ve-rond">${o.des === v ? P('cocher') : ''}</span></button>`;
    return (
      VE.section('Rythme', VE.liste(l)) +
      (o && o.par === 'j' && o.n > 1
        ? VE.section(
            'La case se coche',
            `<div class="liste ve-liste" role="radiogroup" aria-label="La case se coche">${radio('un', u.premier)}${radio('tout', 'Quand le rythme est tenu')}</div>`
          )
        : '') +
      (o && !B.neuf
        ? '<p class="t-petit t-second ve-note">Changer ou retirer le rythme ne décoche aucun jour passé.</p>'
        : '')
    );
  }
  const jours = () => {
    const tous = B.jours.length === 7;
    return VE.section(
      'Quels jours ?',
      `<div class="carte ve-pile"><div class="ve-sem" role="group" aria-label="Jours prévus">${VE.JOURS.map((j, i) => `<button class="ve-jourprevu" type="button" aria-pressed="${B.jours.includes(i)}" aria-label="${VE.NOMS_JOURS[i]}" data-a="jourPrevu" data-v="${i}">${j}</button>`).join('')}</div><p class="t-petit t-second">${tous ? 'Tous les jours. ' : ''}Un jour retiré ne compte pas dans ta série.</p></div>`
    );
  };
  const formulaire = () => {
    const c = { c: B.c, p: B.p };
    return (
      (B.neuf
        ? champNom() + VE.section('Couleur et picto', pastilles())
        : champNom() +
          VE.liste([
            VE.ligne({
              titre: 'Couleur et picto',
              a: 'ouvrirPastilles',
              fin: `<button class="ve-nu" type="button" data-a="ouvrirPastilles" aria-label="Changer la couleur et le picto">${VE.tuile(c)}</button>`
            })
          ]) +
          (B.pastilles ? pastilles() : '')) +
      objectif() +
      jours() +
      VE.section(
        'Humeur',
        VE.liste([
          VE.ligne({
            titre: 'Demander mon humeur',
            detail: 'Chaque fois que je coche ce casier. Toi seul la vois.',
            fin: VE.interrupteur('Demander mon humeur', !!B.hum, 'avecHumeur')
          })
        ])
      ) +
      (B.neuf
        ? ''
        : VE.section(
            'Ce casier',
            VE.liste([
              V.enPause(B)
                ? VE.ligne({
                    avant: VE.case('jouer'),
                    titre: 'Reprendre',
                    detail: depuisPause(B),
                    a: 'reprendre',
                    data: `data-id="${B.id}"`,
                    chevron: false
                  })
                : VE.ligne({
                    avant: VE.case('pause'),
                    titre: 'Mettre en pause',
                    detail: 'Tes jours cochés sont gardés',
                    a: 'pause',
                    data: `data-id="${B.id}"`,
                    chevron: false
                  }),
              VE.ligne({
                avant: VE.case('corbeille'),
                titre: 'Supprimer ce casier',
                a: 'supprimer',
                data: `data-id="${B.id}"`,
                danger: true,
                chevron: false
              })
            ])
          ))
    );
  };
  const pied = () => {
    const err = nomPris(),
      nom = B.neuf ? 'Créer le casier' : 'Enregistrer';
    return (
      (err
        ? `<p class="t-petit t-second ve-centre">Change le nom pour pouvoir ${B.neuf ? 'créer' : 'enregistrer'} ce casier.</p>`
        : '') +
      `<button class="bouton bouton--principal bouton--plein" type="button" data-a="garderCasier"${err ? ' disabled' : ''}>${nom}</button>`
    );
  };
  VE.ECRANS.nouveau = {
    parent: 'casiers',
    ouvrir() {
      const libre = V.COULEURS.find(k => !D.etat.casiers.some(c => c.c === k)) || 'bleu';
      B = { ...VE.neuf({ c: libre, p: 'sport' }), neuf: true };
    },
    titre: () => ['Nouveau casier', 'Un nom suffit'],
    corps: () => (B && B.neuf ? '' : VE.ECRANS.nouveau.ouvrir(), formulaire()),
    pied: () => (B && B.neuf ? '' : VE.ECRANS.nouveau.ouvrir(), pied())
  };
  const charger = id => {
    if (!B || B.id !== id) B = copie(V.casier(D.etat, id));
  };
  VE.ECRANS.regler = {
    parent: 'casiers',
    existe,
    ouvrir: id => (B = copie(V.casier(D.etat, id))),
    titre: id => [(V.casier(D.etat, id) || {}).nom || 'Casier', 'Régler ce casier'],
    corps: id => (charger(id), formulaire()),
    pied: id => (charger(id), pied())
  };
  const change = f => d => {
    f(d);
    VE.redessiner();
  };
  A.nomCasier = change(d => (B.nom = d.valeur));
  A.couleurCasier = change(d => (B.c = d.v));
  A.pictoCasier = change(d => (B.p = d.v));
  A.tousPictos = () => VE.choisirPicto(B.p, k => A.pictoCasier({ v: k }));
  A.ouvrirPastilles = change(() => (B.pastilles = !B.pastilles));
  A.avecObjectif = change(d => {
    const u =
        B.p === 'repas'
          ? 'repas'
          : B.p === 'livre'
            ? 'pages'
            : B.p === 'eau'
              ? 'verres'
              : B.p === 'lune'
                ? 'heures'
                : 'minutes',
      sport = B.p === 'sport';
    if (!d.on) B.ancien = B.obj;
    B.obj = d.on
      ? B.ancien || { u: sport ? 'fois' : u, n: V.UNITES[sport ? 'fois' : u].n, par: sport ? 's' : 'j', des: 'un' }
      : null;
  });
  A.avecHumeur = change(d => (B.hum = d.on));
  A.nombreObjectif = change(d => {
    B.obj.n = Math.max(1, VE.lireNombre('ve-objectif') + +d.n);
    VE.poserNombre('ve-objectif', B.obj.n);
  });
  A.saisirObjectif = () => (B.obj.n = Math.max(1, VE.lireNombre('ve-objectif')));
  A.parObjectif = change(d => (B.obj.par = d.v));
  A.desObjectif = change(d => (B.obj.des = d.v));
  A.jourPrevu = change(d => {
    const i = +d.v,
      l = B.jours.includes(i) ? B.jours.filter(j => j !== i) : [...B.jours, i].sort();
    if (!l.length)
      return VE.dire('Garde au moins un jour', 'Pour l’arrêter un temps, mets le casier en pause.', 'info');
    B.jours = l;
  });
  A.choisirUnite = () =>
    VE.panneau(
      'Je compte',
      `<div class="liste" role="radiogroup" aria-label="Je compte">${Object.entries(V.UNITES)
        .map(
          ([k, u]) =>
            `<button class="ligne" type="button" role="radio" aria-checked="${B.obj.u === k}" data-a="unite" data-v="${k}"><span class="ligne__textes"><span class="ligne__titre">${VE.grand(u.des)}</span></span>${B.obj.u === k ? P('cocher') : ''}</button>`
        )
        .join('')}</div>`
    );
  A.unite = change(d => {
    if (B.obj.u !== d.v) B.obj = { ...B.obj, u: d.v, n: V.UNITES[d.v].n };
    VE.fermer();
  });
  A.garderCasier = () => {
    const nom = B.nom.trim(),
      { neuf, pastilles: _p, ancien: _a, ...c } = B;
    if (!nom) {
      const i = document.getElementById('ve-nom');
      i.focus();
      return VE.dire('Donne un nom à ce casier', '', 'attention');
    }
    if (!VE.tenter({ t: 'casier', c: { ...c, nom } })) return;
    B = null;
    VE.dire(neuf ? `Casier ${nom} créé` : `${nom}, c’est enregistré`);
    if (neuf) VE.remplacer('aujourdhui');
    else VE.retour();
  };

  /* ---------- pause, reprise, suppression ---------- */
  const poserPauses = (id, pauses) => {
    const c = V.casier(D.etat, id);
    if (!c || !VE.tenter({ t: 'casier', c: { ...c, pauses } })) return false;
    if (B && B.id === id) B.pauses = copie(pauses);
    VE.redessiner();
    return true;
  };
  A.pause = d => {
    const c = V.casier(D.etat, d.id),
      avant = c.pauses;
    VE.fermer();
    if (!V.enPause(c) && poserPauses(c.id, [...avant, [D.auj(), null]]))
      VE.annulable(`${c.nom} en pause`, 'Tes jours cochés sont gardés.', () => poserPauses(c.id, avant));
  };
  A.reprendre = d => {
    const c = V.casier(D.etat, d.id);
    if (
      poserPauses(
        c.id,
        c.pauses.map(p => (p[1] ? p : [p[0], D.auj()]))
      )
    )
      VE.dire(`${c.nom}, c’est reparti`);
  };
  A.supprimer = d => {
    const c = V.casier(D.etat, d.id),
      n = V.cochesDe(D.etat, c).length;
    VE.panneau(
      `Supprimer ${c.nom} ?`,
      `<p>${n ? `${n > 1 ? `Ses ${VE.nombre(n)} jours cochés seront effacés` : 'Son jour coché sera effacé'} pour de bon.` : 'Ce casier est vide.'}${V.enPause(c) || !n ? '' : ' Pour les garder, mets plutôt le casier en pause.'}</p>${V.enPause(c) ? '' : VE.bouton('Mettre en pause', 'pause', { genre: 'surface', picto: 'pause', data: `data-id="${c.id}"` })}<button class="bouton maintenir bouton--plein" type="button" data-suppr="${c.id}">Maintiens pour supprimer</button>`
    );
  };
  document.addEventListener('maintenu', e => {
    const { suppr } = e.target.dataset,
      c = suppr && V.casier(D.etat, suppr);
    if (!c || !VE.tenter({ t: 'suppr', id: suppr })) return;
    B = null;
    VE.fermer();
    VE.dire(`Casier ${c.nom} supprimé`);
    VE.remplacer('casiers');
  });
})();
