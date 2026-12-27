/* /Vestiaire — casiers/objectifs.js : un objectif ouvert (l'anneau), le créer, le régler, choisir son unité. */
(function () {
  const VE = window.VE,
    { D, A, V, P, esc } = VE;
  const objectif = id => V.objectif(D.etat, id),
    projetDe = id => V.projetDe(D.etat, id),
    existe = id => !!objectif(id);

  /* ---------- un objectif ouvert ---------- */
  let tout = false;
  /* « 5 janv. », et l'année si c'est plus tard */
  const bref = d => {
    const j = V.ecart(D.auj(), d);
    return new Intl.DateTimeFormat('fr-FR', {
      timeZone: 'UTC',
      ...(j > 300 ? { month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' })
    }).format(new Date(d + 'T12:00:00Z'));
  };
  function anneau(o, c) {
    const n = VE.pct(o);
    return `<div class="carte" ${VE.fond(c)}><div class="ve-anneau"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/>${n ? `<circle class="ve-anneau__fait" cx="60" cy="60" r="52" pathLength="100" stroke-dasharray="${n} 100" transform="rotate(-90 60 60)"/>` : ''}</svg><div>${P(o.p)}<span class="ve-gros">${n} %</span>${VE.pourcent(o) ? '' : `<span class="t-petit t-second">${esc(`${VE.nombre(V.ouEnEst(D.etat, o))} sur ${VE.qte(o.total, o)}`)}</span>`}</div></div></div>`;
  }
  function suite(o) {
    const f = V.prevision(D.etat, o, D.auj()),
      l = [];
    if (V.acheve(D.etat, o)) {
      const jours = V.notes(D.etat, o),
        fin = V.finLe(D.etat, o);
      if (fin) l.push([bref(fin), 'atteint le']);
      if (jours.length) l.push([VE.nombre(jours.length), jours.length > 1 ? 'jours notés' : 'jour noté']);
      return l.length ? `<section class="ve-fonce">${VE.chiffres(l)}</section>` : '';
    }
    l.push([
      VE.pourcent(o) ? `${VE.nombre(f.reste)} %` : VE.nombre(f.reste),
      VE.pourcent(o) ? 'à faire' : `${f.reste >= 2 ? o.pl : o.un} à faire`
    ]);
    if (f.rythme >= 0.05)
      l.push([VE.nombre(f.rythme >= 10 ? Math.round(f.rythme) : f.rythme) + (VE.pourcent(o) ? ' %' : ''), 'par jour']);
    if (f.fin) l.push([bref(f.fin), 'fin prévue']);
    const p = projetDe(o.id),
      dans = p.vise ? V.ecart(D.auj(), p.vise) : 0;
    return `<section class="ve-fonce">${VE.chiffres(l)}${dans > 0 ? `<p class="t-petit t-second">${esc(`Pour finir le ${VE.date.court(p.vise)}, il faut ${VE.nombre(Math.ceil((f.reste / dans) * 10) / 10)}${VE.pourcent(o) ? ' %' : ''} par jour.`)}</p>` : f.rythme ? '<p class="t-petit t-second">D’après tes quatorze derniers jours.</p>' : ''}</section>`;
  }
  VE.ECRANS.objectif = {
    parent: id => 'projet/' + (projetDe(id) || {}).id,
    existe,
    ouvrir: () => (tout = false),
    titre: id => (existe(id) ? [objectif(id).nom, projetDe(id).nom] : ['Objectif', '']),
    outils: id =>
      `<a class="bouton-picto" href="#/objregler/${id}" aria-label="Régler cet objectif">${P('reglages')}</a>`,
    corps(id) {
      const o = objectif(id),
        l = V.notes(D.etat, o).reverse(),
        vus = tout ? l : l.slice(0, 7),
        lignes = vus.map(d =>
          VE.ligne({
            avant: VE.case('horloge'),
            titre: VE.date.proche(d),
            detail: VE.ajout(V.note(D.etat, o, d), o),
            a: 'corriger',
            data: `data-id="${id}" data-d="${d}"`
          })
        );
      if (o.deja && vus.length === l.length)
        lignes.push(
          VE.ligne({ avant: VE.case('drapeau'), titre: 'Avant de commencer ici', detail: VE.qte(o.deja, o) })
        );
      return (
        anneau(o, VE.couleurDe(projetDe(id))) +
        suite(o) +
        (lignes.length
          ? VE.section(
              'Ce que j’ai noté',
              VE.liste(lignes),
              vus.length < l.length ? '<button class="ve-lien" type="button" data-a="toutNote">Tout voir</button>' : ''
            )
          : `<div class="carte"><p class="t-petit t-second">${V.casierDe(D.etat, projetDe(id)) ? `Coche ${esc(V.casierDe(D.etat, projetDe(id)).nom)} ou note ici : chaque jour s’ajoute à la liste.` : 'Note ce que tu fais : chaque jour s’ajoute à la liste.'}</p></div>`)
      );
    },
    pied: id =>
      existe(id) && !V.acheve(D.etat, objectif(id))
        ? VE.bouton(
            VE.pourcent(objectif(id)) ? 'Noter où j’en suis' : `Noter mes ${objectif(id).pl}`,
            'noterObjectif',
            {
              genre: 'principal',
              picto: 'plus',
              data: `data-id="${id}"`
            }
          )
        : ''
  };
  A.toutNote = () => {
    tout = true;
    VE.redessiner();
  };
  A.noterObjectif = d => VE.avancer({ oid: d.id, d: D.auj() });

  /* ---------- créer, régler ---------- */
  let B = null; // { …objectif, pid, neuf }
  const couleur = () => VE.couleurDe(V.projet(D.etat, B.pid));
  const nombre = (id, titre, detail, n, champ) =>
    `<div class="ligne"><label class="ligne__textes" for="${id}"><span class="ligne__titre">${titre}</span>${detail ? `<span class="ligne__detail">${detail}</span>` : ''}</label>${VE.compteur(
      id,
      n,
      'nombreObj',
      1
    )
      .replace('<input', `<input data-i="saisirObj" data-v="${champ}" data-cle="${id}"`)
      .replaceAll('data-n=', `data-v="${champ}" data-n=`)
      .replace('maxlength="6"', 'maxlength="9"')}</div>`;
  const formulaire = () => {
    const cent = VE.pourcent(B);
    return (
      VE.champ('ve-onom', 'Nom de l’objectif', B.nom, 'nomObj') +
      VE.liste([
        VE.ligne({
          titre: 'Pictogramme',
          a: 'pictoObj',
          fin: VE.choix(VE.tuile({ c: couleur(), p: B.p }), 'pictoObj', `Changer le pictogramme : ${VE.nomPicto(B.p)}`)
        })
      ]) +
      VE.section(
        'Quel total ?',
        VE.liste([
          VE.ligne({
            titre: 'Je compte en',
            a: 'uniteObj',
            fin: VE.choix(
              esc(cent ? 'pourcentage' : B.pl),
              'uniteObj',
              `Changer l’unité : ${cent ? 'pourcentage' : B.pl}`
            )
          }),
          cent ? '' : nombre('ve-ototal', 'Total à atteindre', '', B.total, 'total'),
          nombre('ve-odeja', 'Déjà fait', 'Si tu as commencé avant', B.deja, 'deja')
        ])
      ) +
      (cent
        ? ''
        : VE.section(
            'Quand je note',
            `<div class="carte ve-pile">${VE.segments(
              'Quand je note',
              [
                ['a', 'Ce que j’ai fait'],
                ['b', 'Où j’en suis']
              ],
              B.mode,
              'modeObj'
            )}<p class="t-petit t-second">${B.mode === 'a' ? 'Tu donnes la quantité du jour, elle s’ajoute au total.' : 'Tu donnes ton nouveau total, comme un numéro de page.'}</p></div>`
          )) +
      (B.neuf ? '' : reglages())
    );
  };
  function reglages() {
    const o = objectif(B.id),
      autres = D.etat.projets.length > 1,
      parTotal = !o.fini && V.acheve(D.etat, o);
    return (
      (autres
        ? VE.liste([
            VE.ligne({
              titre: 'Projet',
              a: 'changerProjet',
              fin: VE.choix(esc(V.projet(D.etat, B.pid).nom), 'changerProjet', 'Changer de projet')
            })
          ])
        : '') +
      VE.section(
        'Cet objectif',
        VE.liste([
          parTotal
            ? ''
            : VE.ligne({
                avant: VE.case(o.fini ? 'jouer' : 'drapeau'),
                titre: o.fini ? 'Remettre en cours' : 'Marquer comme atteint',
                detail: o.fini ? '' : 'Même si le total n’y est pas',
                a: 'finirObj',
                data: `data-id="${o.id}"`,
                chevron: false
              }),
          VE.ligne({
            avant: VE.case('corbeille'),
            titre: 'Supprimer cet objectif',
            a: 'supprimerObj',
            data: `data-id="${o.id}"`,
            danger: true,
            chevron: false
          })
        ])
      )
    );
  }
  const DEPART = {
    livre: ['page', 'pages', 0, 300, 'livre'],
    sport: ['séance', 'séances', 0, 20, 'sport'],
    repas: ['recette', 'recettes', 0, 10, 'casserole'],
    eau: ['litre', 'litres', 1, 50, 'eau'],
    lune: ['heure', 'heures', 1, 100, 'lune'],
    etirement: ['séance', 'séances', 0, 20, 'etirement']
  };
  const neuf = pid => {
    const p = V.projet(D.etat, pid),
      c = V.casierDe(D.etat, p),
      [un, pl, v, total, pic] = DEPART[c && c.p] || ['fois', 'fois', 0, 10, 'cible'];
    B = { id: VE.idNeuf('o'), pid, nom: '', p: pic, un, pl, v, total, deja: 0, mode: 'a', fini: null, neuf: true };
  };
  const pied = () => VE.bouton(B.neuf ? 'Ajouter cet objectif' : 'Enregistrer', 'garderObj', { genre: 'principal' });
  VE.ECRANS.objneuf = {
    parent: id => 'projet/' + id,
    existe: id => !!V.projet(D.etat, id),
    ouvrir: neuf,
    titre: id => ['Nouvel objectif', (V.projet(D.etat, id) || {}).nom],
    corps: id => (B && B.neuf && B.pid === id ? '' : neuf(id), formulaire()),
    pied: id => (B && B.neuf && B.pid === id ? '' : neuf(id), pied())
  };
  const charger = id => {
    if (!B || B.id !== id) B = { ...objectif(id), pid: projetDe(id).id };
  };
  VE.ECRANS.objregler = {
    parent: id => 'objectif/' + id,
    existe,
    ouvrir: id => {
      B = null;
      charger(id);
    },
    titre: id => [(objectif(id) || {}).nom || 'Objectif', 'Régler cet objectif'],
    corps: id => (charger(id), formulaire()),
    pied: id => (charger(id), pied())
  };
  const lire = id => VE.lireNombre(id, 9999999);
  A.nomObj = d => (B.nom = d.valeur);
  A.pictoObj = () =>
    VE.choisirPicto(B.p, couleur(), k => {
      B.p = k;
      VE.redessiner();
    });
  A.modeObj = d => {
    B.mode = d.v;
    VE.redessiner();
  };
  A.saisirObj = d => (B[d.v] = lire('ve-o' + d.v));
  A.nombreObj = d => {
    const id = 've-o' + d.v,
      la = lire(id),
      pas = la >= 1000 ? 100 : la >= 100 ? 10 : 1;
    B[d.v] = Math.max(d.v === 'total' ? 1 : 0, la + pas * +d.n);
    VE.poserNombre(id, B[d.v]);
    VE.redessiner();
  };
  A.garderObj = () => {
    const { neuf: estNeuf, pid, ...o } = B;
    if (!o.nom.trim()) {
      document.getElementById('ve-onom').focus();
      return VE.dire('Donne un nom à cet objectif', '', 'attention');
    }
    const avant = !estNeuf && V.acheve(D.etat, objectif(o.id));
    if (!VE.tenter({ t: 'objectif', pid, o })) return;
    B = null;
    if (estNeuf) {
      VE.dire(`${o.nom.trim()} ajouté`);
      return VE.remplacer('projet/' + pid);
    }
    VE.dire(`${o.nom.trim()}, c’est enregistré`);
    VE.retour();
    if (!avant && V.acheve(D.etat, objectif(o.id))) VE.feterObjectif(o.id);
  };
  A.finirObj = d => {
    const o = objectif(d.id),
      fini = o.fini ? null : D.auj();
    if (!VE.tenter({ t: 'objectif', pid: projetDe(o.id).id, o: { ...o, fini } })) return;
    B = null;
    VE.retour();
    if (fini) VE.feterObjectif(o.id);
    else VE.dire(`${o.nom} est de nouveau en cours`);
  };
  A.supprimerObj = d => {
    const o = objectif(d.id),
      n = V.notes(D.etat, o).length;
    VE.panneau(
      `Supprimer ${o.nom} ?`,
      `<p>${n ? `${n > 1 ? `Ses ${VE.nombre(n)} jours notés seront effacés` : 'Son jour noté sera effacé'} pour de bon. ` : ''}Tes cases cochées restent.</p><button class="bouton maintenir bouton--plein" type="button" data-supprobjectif="${o.id}">Maintiens pour supprimer</button>`
    );
  };
  document.addEventListener('maintenu', e => {
    const o = objectif(e.target.dataset.supprobjectif);
    if (!o) return;
    const p = projetDe(o.id);
    if (!VE.tenter({ t: 'supprobj', id: o.id })) return;
    B = null;
    VE.fermer();
    VE.dire(`${o.nom} supprimé`);
    VE.remplacer('projet/' + p.id);
  });
  A.changerProjet = () =>
    VE.panneau(
      'Projet',
      `<div class="liste" role="radiogroup" aria-label="Projet">${D.etat.projets
        .map(p =>
          VE.radio({
            avant: VE.tuile({ c: VE.couleurDe(p), p: p.p }),
            titre: p.nom,
            on: p.id === B.pid,
            a: 'prendreProjet',
            data: `data-id="${p.id}"`
          })
        )
        .join('')}</div>`
    );
  A.prendreProjet = d => {
    B.pid = d.id;
    VE.fermer();
    VE.redessiner();
  };

  /* ---------- l'unité : une liste, une recherche, ou la sienne ---------- */
  const miennes = () => {
    const connues = new Set(VE.UNITES.flatMap(([, l]) => l.map(u => u[1])).concat('%'));
    return Object.values(
      Object.fromEntries(
        D.etat.projets.flatMap(p => p.objs.filter(o => !connues.has(o.pl)).map(o => [o.pl, [o.un, o.pl, o.v]]))
      )
    );
  };
  const listeUnites = q => {
    const l = [['Les miennes', miennes()], ...VE.UNITES]
      .map(([f, us]) => [f, us.filter(u => !q || VE.plat(u.slice(0, 2).join(' ')).includes(q))])
      .filter(x => x[1].length);
    return l.length
      ? `<div class="carte ve-pile">${l.map(([f, us]) => `<div class="ve-pile ve-pile--serree"><p class="t-petit-fort t-second">${esc(f)}</p><div class="ve-puces" role="radiogroup" aria-label="${esc(f)}">${us.map(([un, pl, v]) => `<button type="button" role="radio" aria-checked="${pl === B.pl}" data-a="prendreUnite" data-un="${esc(un)}" data-pl="${esc(pl)}" data-v="${v ? 1 : ''}">${esc(pl)}</button>`).join('')}</div></div>`).join('')}</div>`
      : '<div class="carte"><p class="t-petit t-second">Cette unité n’existe pas encore. Crée-la juste en dessous.</p></div>';
  };
  A.uniteObj = () =>
    VE.panneau(
      'Je compte en',
      `${VE.recherche('Chercher une unité', 'chercherUnite')}<div id="ve-trouves">${listeUnites('')}</div>${VE.liste([
        VE.ligne({
          avant: VE.case('statistiques'),
          titre: 'Un pourcentage',
          detail: 'De 0 à 100 %',
          a: 'prendreUnite',
          data: 'data-un="%" data-pl="%"'
        }),
        VE.ligne({
          avant: VE.case('plus'),
          titre: 'Créer mon unité',
          detail: 'Longueurs, tableaux, cafés…',
          a: 'monUnite'
        })
      ])}`
    );
  let cherche = '';
  A.chercherUnite = d => {
    cherche = d.valeur.trim();
    document.getElementById('ve-trouves').innerHTML = listeUnites(VE.plat(cherche));
  };
  A.prendreUnite = d => {
    const cent = d.pl === '%';
    if (cent) Object.assign(B, { total: 100, deja: Math.min(100, B.deja) });
    Object.assign(B, { un: d.un, pl: d.pl, v: d.v ? 1 : 0 });
    if (cent) B.mode = 'b';
    cherche = '';
    VE.fermer();
    VE.redessiner();
  };
  let U = null;
  const apercu = () => `3 ${U.pl.trim() || 'tableaux'} sur 10`;
  A.monUnite = () => {
    U = { un: '', pl: cherche, v: 0 };
    VE.panneau(
      'Mon unité',
      VE.champ('ve-uun', 'Pour un seul', '', 'saisirUnite', {
        max: 24,
        data: 'data-v="un"',
        aide: 'Par exemple : tableau'
      }) +
        VE.champ('ve-upl', 'Pour plusieurs', U.pl, 'saisirUnite', {
          max: 24,
          data: 'data-v="pl"',
          aide: 'Par exemple : tableaux'
        }) +
        VE.liste([
          VE.ligne({
            titre: 'Nombres à virgule',
            detail: 'Par exemple 2,5',
            fin: VE.interrupteur('Nombres à virgule', false, 'virguleUnite')
          })
        ]) +
        `<div class="carte ve-pile ve-pile--serree"><p class="t-petit t-second">Ce que tu liras</p><p class="t-fort" id="ve-apercu">${esc(apercu())}</p></div>`,
      { pied: VE.bouton('Utiliser cette unité', 'garderUnite', { genre: 'principal' }) }
    );
  };
  A.saisirUnite = d => {
    U[d.v] = d.valeur;
    document.getElementById('ve-apercu').textContent = apercu();
  };
  A.virguleUnite = d => (U.v = d.on ? 1 : 0);
  A.garderUnite = () => {
    const un = U.un.trim(),
      pl = U.pl.trim();
    if (!un && !pl) {
      document.getElementById('ve-uun').focus();
      return VE.dire('Donne un nom à cette unité', '', 'attention');
    }
    A.prendreUnite({ un: un || pl, pl: pl || un, v: U.v });
  };
})();
