/* /Vestiaire — casiers/projets.js : mes projets (des dossiers), un projet ouvert, le créer et le régler.
   Un projet est privé : rien n'en part chez les amis (lib/vestiaire.js). Ses calculs sont dans regles.js. */
(function () {
  const VE = window.VE,
    { D, A, V, P, esc } = VE;
  const projet = id => V.projet(D.etat, id),
    casierDe = p => V.casierDe(D.etat, p),
    fini = p => V.projetFini(D.etat, p),
    atteints = p => p.objs.filter(o => V.acheve(D.etat, o)).length;

  /* ---------- briques ---------- */
  VE.idNeuf = lettre => lettre + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  /* un projet prend la couleur de son casier */
  VE.couleurDe = p => (casierDe(p) || { c: 'neutre' }).c;
  VE.pourcent = o => o.pl === '%';
  VE.qte = (n, o) => (VE.pourcent(o) ? `${VE.nombre(n)} %` : `${VE.nombre(n)} ${Math.abs(n) >= 2 ? o.pl : o.un}`);
  /* une quantité ajoutée : « 18 pages », « + 5 % » */
  VE.ajout = (n, o) => (VE.pourcent(o) && n > 0 ? '+ ' : '') + VE.qte(n, o);
  VE.avancement = o => {
    const n = V.ouEnEst(D.etat, o);
    if (VE.pourcent(o)) return n ? `${VE.nombre(n)} % faits` : 'Pas commencé';
    return n
      ? `${VE.nombre(n)} sur ${VE.nombre(o.total)} ${o.total >= 2 ? o.pl : o.un}`
      : `Pas commencé, ${VE.qte(o.total, o)}`;
  };
  VE.pct = o => Math.floor(V.part(D.etat, o) * 100);
  /* une jauge par objectif en cours, les unes sous les autres ; un objectif atteint quitte les jauges pour la pile */
  VE.rail = p =>
    `<span class="ve-rail" ${VE.fond(VE.couleurDe(p))} aria-hidden="true">${(p.objs.length ? p.objs.filter(o => !V.acheve(D.etat, o)) : [null]).map(o => `<i>${o && VE.pct(o) ? `<b style="width:${VE.pct(o)}%"></b>` : ''}</i>`).join('')}</span>`;
  /* la pile des objectifs atteints : un badge, leur nombre, et l'épaisseur derrière (maquette Figma 310:1129) */
  VE.pile = p => {
    const n = atteints(p);
    return n
      ? `<span class="ve-badge" data-n="${Math.min(n, 3)}" ${VE.fond(VE.couleurDe(p))} aria-hidden="true">${P('cocher')}${n}</span>`
      : '';
  };
  VE.champ = (id, nom, valeur, a, { type = 'text', max = 40, aide = '', data = '' } = {}) =>
    `<div class="champ"><label class="champ__boite"><span class="champ__contenu"><input class="champ__saisie" id="${id}" data-cle="${id}" data-i="${a}" type="${type}" ${type === 'text' ? `maxlength="${max}"` : ''} placeholder=" " autocomplete="off" value="${esc(valeur)}" ${data}><span class="champ__nom">${esc(nom)}</span></span></label>${aide ? `<span class="champ__aide">${esc(aide)}</span>` : ''}</div>`;
  VE.choix = (valeur, a, dit, data = '') =>
    `<button class="ve-choix" type="button" data-a="${a}" ${data} aria-label="${esc(dit)}">${valeur}${P('bas')}</button>`;
  VE.radio = ({ avant, titre, detail, on, a, data }) =>
    `<button class="ligne" type="button" role="radio" aria-checked="${on}" data-a="${a}" ${data}>${avant || ''}<span class="ligne__textes"><span class="ligne__titre">${esc(titre)}</span>${detail ? `<span class="ligne__detail">${esc(detail)}</span>` : ''}</span><span class="ve-rond">${on ? P('cocher') : ''}</span></button>`;
  const sous = p => (casierDe(p) ? `Projet du casier ${casierDe(p).nom}` : 'Sans casier');
  const compte = p =>
    p.objs.length
      ? `${VE.pluriel(atteints(p), 'objectif atteint', 'objectifs atteints')} sur ${p.objs.length}`
      : 'Aucun objectif';
  const ligne = (p, plus = VE.rail(p)) =>
    VE.ligne({
      avant: VE.tuile({ c: VE.couleurDe(p), p: p.p }),
      titre: p.nom,
      detail: compte(p),
      plus,
      coin: VE.pile(p),
      a: 'voirProjet',
      data: `data-id="${p.id}"`
    });
  A.voirProjet = d => {
    VE.fermer();
    VE.aller('projet', d.id);
  };

  /* ---------- mes projets : des dossiers ---------- */
  let filtre = '';
  const dossier = p =>
    `<button class="ve-dos" type="button" data-ligne="${p.id}" ${VE.fond(VE.couleurDe(p))} data-a="voirProjet" data-id="${p.id}" data-cle="${p.id}"><span class="ve-dos__onglet"></span>${VE.pile(p)}${P(p.p)}<span class="t-fort">${esc(p.nom)}</span><span class="ve-dos__bas t-petit">${p.objs.length ? `${atteints(p)} sur ${p.objs.length} atteint${atteints(p) > 1 ? 's' : ''}` : 'Aucun objectif'}</span>${VE.rail(p)}</button>`;
  const IDEES = [
    ['marque', 'Lire 12 livres', 'livre', { nom: 'Livres lus', p: 'livre', un: 'livre', pl: 'livres', total: 12 }],
    [
      'route',
      'Préparer une course',
      'sport',
      { nom: 'Kilomètres courus', p: 'chaussure', un: 'kilomètre', pl: 'kilomètres', v: 1, total: 100 }
    ],
    [
      'casserole',
      'Tester 20 recettes',
      'repas',
      { nom: 'Recettes', p: 'casserole', un: 'recette', pl: 'recettes', total: 20 }
    ]
  ];
  const casierDeLIdee = picto => V.servis(D.etat).find(c => c.p === picto);
  VE.ECRANS.projets = {
    titre: () => {
      const n = D.etat.projets.filter(p => !fini(p) && !p.pause).length;
      return ['Mes projets', n ? `${VE.pluriel(n, 'projet')} en cours` : 'Toi seul les vois'];
    },
    corps() {
      const finis = D.etat.projets.filter(fini),
        pauses = D.etat.projets.filter(p => !fini(p) && p.pause),
        cours = D.etat.projets.filter(p => !fini(p) && !p.pause),
        casiers = D.etat.casiers.filter(c => cours.some(p => p.casier === c.id)),
        bas = finis.length
          ? VE.liste([
              VE.ligne({
                avant: VE.case('drapeau'),
                titre: 'Projets terminés',
                detail: VE.pluriel(finis.length, 'projet'),
                href: '#/termines'
              })
            ])
          : '';
      if (!cours.length && !pauses.length)
        return (
          VE.vide(
            'emoji-je-croise-les-doigts',
            finis.length ? 'Et maintenant ?' : 'Un grand but en tête ?',
            'Un projet range tes objectifs. À chaque case cochée, tu avances vers le total.',
            VE.bouton('Créer un projet', 'nouveauProjet', { genre: 'principal', picto: 'plus' })
          ) +
          VE.section(
            'Ou pars d’une idée',
            VE.liste(
              IDEES.map(([p, nom, pc], i) =>
                VE.ligne({
                  avant: VE.tuile({ c: (casierDeLIdee(pc) || { c: 'neutre' }).c, p }),
                  titre: nom,
                  detail: (casierDeLIdee(pc) || {}).nom,
                  a: 'ideeProjet',
                  data: `data-v="${i}"`,
                  fin: `<button class="bouton-picto bouton-picto--creux" type="button" data-a="ideeProjet" data-v="${i}" aria-label="Ajouter ${esc(nom)}">${P('plus')}</button>`
                })
              )
            )
          ) +
          bas
        );
      if (!casiers.some(c => c.id === filtre)) filtre = '';
      return (
        (casiers.length > 1
          ? VE.filtres('Activité', [['', 'Tout'], ...casiers.map(c => [c.id, c.nom])], filtre, 'filtreProjets')
          : '') +
        `<div class="ve-dossiers">${cours
          .filter(p => !filtre || p.casier === filtre)
          .map(dossier)
          .join(
            ''
          )}<button class="ve-dos ve-dos--plus" type="button" data-ligne="plus" data-a="nouveauProjet" data-id="${filtre}" data-cle="plus">${P('plus')}<span class="t-fort">Nouveau projet</span></button></div>` +
        (pauses.length ? VE.section('En pause', VE.liste(pauses.map(p => ligne(p)))) : '') +
        bas
      );
    }
  };
  A.filtreProjets = d => {
    filtre = d.v;
    VE.redessiner();
  };
  A.nouveauProjet = d => VE.aller('projetneuf', d.id);
  A.ideeProjet = d => {
    const [p, nom, pc, o] = IDEES[+d.v],
      id = VE.idNeuf('p');
    if (
      VE.tenter([
        { t: 'projet', p: { id, nom, p, casier: (casierDeLIdee(pc) || {}).id } },
        { t: 'objectif', pid: id, o: { ...o, id: VE.idNeuf('o') } }
      ])
    )
      VE.aller('projet', id);
  };
  VE.ECRANS.termines = {
    parent: 'projets',
    titre: () => ['Projets terminés', VE.pluriel(D.etat.projets.filter(fini).length, 'projet')],
    corps() {
      const l = D.etat.projets
        .filter(fini)
        .map(p => [V.projetFiniLe(D.etat, p), p])
        .sort((a, b) => (a[0] < b[0] ? 1 : -1));
      return (
        (l.length
          ? VE.liste(
              l.map(([d, p]) =>
                VE.ligne({
                  avant: VE.tuile({ c: VE.couleurDe(p), p: p.p }),
                  titre: p.nom,
                  detail: d ? 'Fini le ' + VE.date.court(d) : 'Fini',
                  a: 'voirProjet',
                  data: `data-id="${p.id}"`
                })
              )
            )
          : '<div class="carte"><p class="t-petit t-second">Rien ici pour l’instant.</p></div>') +
        '<p class="t-petit t-second ve-note">Un projet se range ici quand tous ses objectifs sont atteints. Tu peux le rouvrir quand tu veux.</p>'
      );
    }
  };

  /* ---------- sur la fiche d'un casier ---------- */
  VE.projetsDuCasier = c => {
    const l = D.etat.projets.filter(p => p.casier === c.id && !fini(p));
    return l.length
      ? VE.section(
          'Mes projets',
          VE.liste(l.map(p => ligne(p))),
          `<a class="ve-lien" href="#/projetneuf/${c.id}">Ajouter</a>`
        )
      : VE.liste([
          VE.ligne({
            avant: VE.case('dossier'),
            titre: 'Ajouter un projet',
            detail: 'Un grand but qui avance quand tu coches',
            href: '#/projetneuf/' + c.id
          })
        ]);
  };

  /* ---------- un projet ouvert ---------- */
  const ligneObjectif = (o, p) => {
    const ok = V.acheve(D.etat, o),
      le = ok && V.finLe(D.etat, o);
    return VE.ligne({
      avant: VE.tuile({ c: VE.couleurDe(p), p: o.p }),
      titre: o.nom,
      detail: ok ? `${VE.qte(o.total, o)}${le ? `, fini le ${VE.date.court(le)}` : ''}` : VE.avancement(o),
      plus: ok ? '' : VE.jauge(V.part(D.etat, o), VE.couleurDe(p)),
      a: 'voirObjectif',
      data: `data-id="${o.id}"`,
      fin: ok ? P('cocher') : `<span class="ve-pct">${VE.pct(o)} %</span>`
    });
  };
  A.voirObjectif = d => {
    VE.fermer();
    VE.aller('objectif', d.id);
  };
  VE.ECRANS.projet = {
    parent: 'projets',
    existe: id => !!projet(id),
    titre: id => (projet(id) ? [projet(id).nom, sous(projet(id))] : ['Projet', '']),
    outils: id =>
      projet(id)
        ? `<button class="bouton-picto" type="button" data-a="reglerProjet" data-id="${id}" aria-label="Régler ce projet">${P('reglages')}</button>`
        : '',
    corps(id) {
      const p = projet(id),
        faits = p.objs.filter(o => V.acheve(D.etat, o)),
        reste = p.objs.filter(o => !V.acheve(D.etat, o)),
        dans = p.vise ? V.ecart(D.auj(), p.vise) : 0,
        puce = fini(p) ? 'Terminé' : p.pause ? 'En pause' : '';
      if (!p.objs.length)
        return VE.vide(
          'emoji-clin-doeil',
          'Il manque un objectif',
          'Un total à atteindre : des pages, des kilomètres, des séances. Autant que tu veux.'
        );
      return (
        `<section class="ve-fonce"><div class="ve-entre"><p class="t-petit-fort t-second">Objectifs atteints</p><span class="ve-outils">${puce ? VE.puce(puce) : ''}${VE.pile(p)}</span></div><p class="ve-grand">${faits.length} sur ${p.objs.length}</p>${VE.rail(p)}${p.vise ? `<p class="t-petit t-second">${esc(`Date visée : ${VE.date.court(p.vise)}${fini(p) ? '' : dans > 1 ? `, dans ${VE.nombre(dans)} jours` : dans === 1 ? ', demain' : dans === 0 ? ', aujourd’hui' : ', passée'}`)}</p>` : ''}</section>` +
        (reste.length ? VE.section('En cours', VE.liste(reste.map(o => ligneObjectif(o, p)))) : '') +
        (faits.length ? VE.section('Atteints', VE.liste(faits.map(o => ligneObjectif(o, p)))) : '')
      );
    },
    pied: id =>
      projet(id)
        ? VE.bouton('Ajouter un objectif', 'nouvelObjectif', {
            genre: 'principal',
            picto: 'plus',
            data: `data-id="${id}"`
          })
        : ''
  };
  A.nouvelObjectif = d => VE.aller('objneuf', d.id);

  /* ---------- le régler ---------- */
  A.reglerProjet = d => {
    const p = projet(d.id),
      data = `data-id="${p.id}"`,
      l = (picto, titre, detail, a) => VE.ligne({ avant: VE.case(picto), titre, detail, a, data, chevron: false });
    VE.panneau(
      p.nom,
      VE.liste([
        l('crayon', 'Modifier', 'Nom, picto, activité, date visée', 'modifierProjet'),
        p.objs.length > 1 ? l('deplacer', 'Ranger les objectifs', '', 'rangerProjet') : '',
        fini(p)
          ? l('jouer', 'Rouvrir le projet', 'Il revient dans tes projets en cours', 'rouvrirProjet')
          : p.pause
            ? l('jouer', 'Reprendre', 'Il est de nouveau proposé quand tu coches', 'pauseProjet')
            : l('pause', 'Mettre en pause', 'Il n’est plus proposé quand tu coches', 'pauseProjet'),
        fini(p) ? '' : l('drapeau', 'Terminer le projet', 'Il rejoint les projets terminés', 'terminerProjet')
      ]) +
        VE.liste([
          VE.ligne({
            avant: VE.case('corbeille'),
            titre: 'Supprimer ce projet',
            detail: 'Tes cases cochées restent',
            a: 'supprimerProjet',
            data,
            danger: true,
            chevron: false
          })
        ]),
      { sous: sous(p) }
    );
  };
  const poser = (p, change) => {
    const { objs: _o, ...x } = p;
    if (!VE.tenter({ t: 'projet', p: { ...x, ...change } })) return false;
    VE.redessiner();
    return true;
  };
  const changer = (id, change, titre, detail) => {
    const { objs: _o, ...avant } = projet(id);
    VE.fermer();
    if (poser(projet(id), change)) VE.annulable(titre, detail, () => projet(id) && poser(projet(id), avant));
  };
  A.modifierProjet = d => {
    VE.fermer();
    VE.aller('projetregler', d.id);
  };
  A.rangerProjet = d => {
    VE.fermer();
    VE.aller('projetranger', d.id);
  };
  A.pauseProjet = d => {
    const p = projet(d.id);
    if (p.pause) changer(p.id, { pause: false }, `${p.nom}, c’est reparti`, '');
    else changer(p.id, { pause: true }, `${p.nom} en pause`, 'Ce que tu as noté est gardé.');
  };
  A.terminerProjet = d =>
    changer(
      d.id,
      { fini: D.auj(), rouvert: false },
      `${projet(d.id).nom} est terminé`,
      'Il est dans les projets terminés.'
    );
  A.rouvrirProjet = d =>
    changer(d.id, { fini: null, rouvert: true, pause: false }, `${projet(d.id).nom} est rouvert`, '');
  A.supprimerProjet = d => {
    const p = projet(d.id);
    VE.panneau(
      `Supprimer ${p.nom} ?`,
      `<p>${p.objs.length ? `${p.objs.length > 1 ? 'Ses objectifs' : 'Son objectif'} et tout ce que tu y as noté seront effacés pour de bon.` : 'Ce projet est vide.'} Tes cases cochées restent.</p><button class="bouton maintenir bouton--plein" type="button" data-supprprojet="${p.id}">Maintiens pour supprimer</button>`
    );
  };
  document.addEventListener('maintenu', e => {
    const p = projet(e.target.dataset.supprprojet);
    if (!p || !VE.tenter({ t: 'supprprojet', id: p.id })) return;
    VE.fermer();
    VE.dire(`Projet ${p.nom} supprimé`);
    VE.remplacer('projets');
  });
  VE.ECRANS.projetranger = {
    parent: id => 'projet/' + id,
    existe: id => !!projet(id),
    titre: id => ['Ranger', (projet(id) || {}).nom],
    corps: id =>
      `<div class="liste ve-liste" data-ranger="ordreObjectifs">${projet(id)
        .objs.map(o =>
          VE.ligne({
            avant: VE.tuile({ c: VE.couleurDe(projet(id)), p: o.p }),
            titre: o.nom,
            detail: VE.avancement(o),
            attr: `data-rang="${o.id}"`,
            fin: `<button class="ve-poignee" type="button" data-poignee data-cle="rang-${o.id}" aria-label="Déplacer ${esc(o.nom)} : flèches haut et bas">${P('deplacer')}</button>`
          })
        )
        .join('')}</div><p class="t-petit t-second ve-note">Glisse un objectif pour changer l’ordre.</p>`
  };
  A.ordreObjectifs = ids => {
    if (VE.tenter({ t: 'rangobj', pid: VE.S.id, ids })) VE.redessiner();
  };

  /* ---------- créer, modifier ---------- */
  let B = null; // le brouillon
  const PICTO_DE = {
    sport: 'medaille',
    repas: 'casserole',
    livre: 'marque',
    eau: 'eau',
    lune: 'lune',
    etirement: 'etirement'
  };
  const pictoDe = c => (c ? PICTO_DE[c.p] || c.p : 'dossier');
  const formulaire = () => {
    const c = V.casier(D.etat, B.casier),
      couleur = c ? c.c : 'neutre',
      l = D.etat.casiers.filter(x => !V.enPause(x) || x.id === B.casier);
    return (
      VE.champ('ve-pnom', 'Nom du projet', B.nom, 'nomProjet') +
      VE.section(
        'Quelle activité le fait avancer ?',
        `<div class="liste ve-liste" role="radiogroup" aria-label="Activité">${l
          .map(x =>
            VE.radio({
              avant: VE.tuile(x),
              titre: x.nom,
              on: x.id === B.casier,
              a: 'casierProjet',
              data: `data-v="${x.id}"`
            })
          )
          .join('')}${VE.radio({
          avant: VE.case('dossier'),
          titre: 'Aucune pour l’instant',
          detail: 'Je noterai depuis le projet',
          on: !c,
          a: 'casierProjet',
          data: 'data-v=""'
        })}</div>`
      ) +
      VE.liste([
        VE.ligne({
          titre: 'Pictogramme',
          a: 'pictoProjet',
          fin: VE.choix(VE.tuile({ c: couleur, p: B.p }), 'pictoProjet', `Changer le pictogramme : ${VE.nomPicto(B.p)}`)
        })
      ]) +
      VE.champ('ve-pdate', 'Date visée, facultatif', B.vise || '', 'dateProjet', { type: 'date' }) +
      '<p class="t-petit t-second ve-note">Le projet prend la couleur de son activité. Toi seul le vois.</p>'
    );
  };
  const pied = () => VE.bouton(B.neuf ? 'Créer le projet' : 'Enregistrer', 'garderProjet', { genre: 'principal' });
  const neuf = cid => {
    const c = V.casier(D.etat, cid);
    B = {
      id: VE.idNeuf('p'),
      nom: '',
      p: pictoDe(c),
      casier: c ? c.id : '',
      vise: null,
      neuf: true
    };
  };
  VE.ECRANS.projetneuf = {
    parent: 'projets',
    ouvrir: neuf,
    titre: () => ['Nouveau projet', 'Un nom suffit'],
    corps: id => (B && B.neuf ? '' : neuf(id), formulaire()),
    pied: () => pied()
  };
  const charger = id => {
    if (B && B.id === id) return;
    const { objs: _o, ...x } = projet(id);
    B = { ...x, choisi: true };
  };
  VE.ECRANS.projetregler = {
    parent: id => 'projet/' + id,
    existe: id => !!projet(id),
    ouvrir: id => {
      B = null;
      charger(id);
    },
    titre: id => [(projet(id) || {}).nom || 'Projet', 'Modifier ce projet'],
    corps: id => (charger(id), formulaire()),
    pied: id => (charger(id), pied())
  };
  A.nomProjet = d => (B.nom = d.valeur);
  A.dateProjet = d => (B.vise = V.estJour(d.valeur) ? d.valeur : null);
  A.casierProjet = d => {
    const c = V.casier(D.etat, d.v);
    B.casier = d.v;
    if (!B.choisi) B.p = pictoDe(c);
    VE.redessiner();
  };
  A.pictoProjet = () =>
    VE.choisirPicto(B.p, k => {
      B.p = k;
      B.choisi = true;
      VE.redessiner();
    });
  A.garderProjet = () => {
    const { neuf: estNeuf, choisi: _c, ...p } = B;
    if (!p.nom.trim()) {
      document.getElementById('ve-pnom').focus();
      return VE.dire('Donne un nom à ce projet', '', 'attention');
    }
    if (!VE.tenter({ t: 'projet', p })) return;
    B = null;
    if (estNeuf) return VE.remplacer('projet/' + p.id);
    VE.dire(`${p.nom.trim()}, c’est enregistré`);
    VE.retour();
  };

  /* ---------- choisir un pictogramme, avec une recherche ---------- */
  const plat = s =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/œ/g, 'oe');
  VE.plat = plat;
  VE.recherche = (nom, a) =>
    `<label class="ve-recherche">${P('recherche')}<input type="search" id="ve-cherche" data-i="${a}" placeholder="${esc(nom)}" aria-label="${esc(nom)}" autocomplete="off"></label>`;
  let X = null;
  const grille = q => {
    const l = VE.PICTOS.map(([f, ps, c]) => [f, ps.filter(([, m]) => !q || plat(m).includes(q)), c]).filter(
      x => x[1].length
    );
    return l.length
      ? l
          .map(([f, ps, c]) =>
            VE.section(
              f,
              `<div class="carte"><div class="ve-pictos" role="radiogroup" aria-label="${esc(f)}" ${VE.fond(c)}>${ps.map(([k]) => `<button type="button" role="radio" aria-checked="${k === X.k}" aria-label="${esc(VE.nomPicto(k))}" data-a="prendrePicto" data-v="${k}">${P(k)}</button>`).join('')}</div></div>`
            )
          )
          .join('')
      : '<div class="carte"><p class="t-petit t-second">Aucun pictogramme pour ce mot. Essaie plus court.</p></div>';
  };
  VE.choisirPicto = (k, faire) => {
    X = { k, faire };
    VE.panneau(
      'Pictogramme',
      `${VE.recherche('Chercher : dent, vélo, budget', 'chercherPicto')}<div class="ve-pile" id="ve-trouves">${grille('')}</div>`
    );
  };
  A.chercherPicto = d => (document.getElementById('ve-trouves').innerHTML = grille(plat(d.valeur.trim())));
  A.prendrePicto = d => {
    X.faire(d.v);
    VE.fermer();
  };
})();
