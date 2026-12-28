/* /Vestiaire — casiers/jour.js : Aujourd'hui, la case qu'on touche, et le panneau pour noter une quantité ou un détail. */
(function () {
  const VE = window.VE,
    { D, A, V, P, esc } = VE;

  /* ce qui est noté pour un casier un jour donné, en une ligne */
  VE.resume = (c, d) => {
    const v = V.valeur(D.etat, c, d) || {},
      l = [];
    if (c.obj && c.obj.par === 's')
      l.push(`${VE.nombre(V.total(D.etat, c, V.semaine(d)))} ${c.obj.u} sur ${VE.nombre(c.obj.n)} cette semaine`);
    else if (c.obj && v.n) l.push(`${VE.nombre(v.n)} ${c.obj.u} sur ${VE.nombre(c.obj.n)}`);
    else if (v.n) l.push(VE.nombre(v.n) + ' notés');
    if (v.s) l.push(v.s);
    if (v.m) l.push(VE.duree(v.m));
    V.ressentis(v).forEach(i => l.push(VE.RESSENTIS[i - 1]));
    (v.h || []).forEach(k => l.push(VE.HUMEURS[k][0]));
    VE.notesDuJour(c, d).forEach(([o, n]) => l.push(`${o.nom} : ${VE.ajout(n, o)}`));
    return l.join(', ');
  };
  function etatDuJour(c, d) {
    if (D.horsLigne && D.attend(c.id, d)) return 'En attente du réseau';
    const v = V.valeur(D.etat, c, d) || {},
      r = VE.resume(c, d);
    if (r) return r;
    if (v.f) return v.a ? 'Coché à ' + VE.heure(v.a) : 'Coché';
    if (!V.prevu(c, d)) return 'Pas prévu aujourd’hui';
    return VE.enCours(c) || (c.obj ? VE.objectif(c) : 'Pas encore coché');
  }
  /* la carte d'un casier : la couleur y monte avec la quantité du jour, et la remplit quand la case est cochée.
     Le rond coche, le reste ouvre le détail. */
  function carte(c, d) {
    const on = V.fait(D.etat, c, d),
      n = !c.obj ? 0 : c.obj.par === 's' ? V.total(D.etat, c, V.semaine(d)) : V.quantite(D.etat, c, d),
      part = on ? 1 : c.obj ? Math.min(1, n / c.obj.n) : 0,
      ids = `data-id="${c.id}" data-d="${d}"`;
    return `<div class="ve-carte" ${VE.fond(c.c)}${on ? ' data-fait' : ''}${on || V.prevu(c, d) ? '' : ' data-repos'}><span class="ve-carte__niveau" style="transform:scaleX(${Math.round(part * 100) / 100})"></span><button class="ve-carte__corps" type="button" data-a="noter" ${ids} data-cle="carte-${c.id}"><span class="ve-carte__picto">${P(c.p)}</span><span class="ve-carte__textes"><span class="ve-carte__nom">${esc(c.nom)}</span><span class="ve-carte__detail">${esc(etatDuJour(c, d))}</span></span></button><button class="ve-coche ve-coche--ronde" type="button" role="checkbox" aria-checked="${on}" aria-label="${esc(c.nom)}" data-a="cocher" ${ids} data-cle="coche-${c.id}">${on ? P('cocher') : ''}</button></div>`;
  }

  function semaine(auj) {
    const e = D.etat,
      l = V.servis(e).filter(c => V.attendu(e, c, auj)),
      n = l.filter(c => V.fait(e, c, auj)).length,
      s = V.serieGenerale(e, auj),
      debut = e.casiers.length ? e.casiers.map(c => V.cochesDe(e, c)[0] || c.cree).sort()[0] : auj;
    return `<section class="ve-fonce"><div class="ve-entre"><p class="t-petit-fort t-second">Semaine du ${esc(VE.date.court(V.lundi(auj)))}</p>${s.n > 1 ? VE.puce(`${s.n} jours de suite`) : ''}</div><p class="ve-grand">${l.length ? `<span data-nb>${n}</span> ${n > 1 ? 'casiers' : 'casier'} sur ${l.length}` : 'Jour de repos'}</p><div class="ve-sem">${V.semaine(
      auj
    )
      .map((d, i) => {
        const { k, n: sur, part } = V.nuance(e, d),
          futur = d > auj,
          genre = d === auj ? 'auj' : futur ? 'futur' : 'passe',
          dit = futur
            ? 'à venir'
            : k
              ? `${k} ${k > 1 ? 'casiers cochés' : 'casier coché'} sur ${sur}`
              : 'rien de coché';
        return `<button class="ve-sem__jour" type="button" data-a="jour" data-d="${d}" data-genre="${genre}" data-part="${part}"${futur ? ' disabled' : ''} aria-label="${esc(VE.date.long(d))}, ${dit}"><span>${VE.JOURS[i]}</span><b>${part === 4 ? P('cocher') : k || d === auj || futur || d < debut ? +d.slice(8) : P('pause')}</b></button>`;
      })
      .join('')}</div></section>`;
  }
  /* la case qu'on coche remplit la journée (animation 15) : la nouvelle teinte monte dans la case du jour, le nombre roule,
     et la coche se trace quand tout est fait. Les paliers de couleur restent ceux de V.nuance. */
  const T = window.Socle.transitions;
  const jourDit = zone => {
    const j = zone.querySelector('.ve-sem__jour[data-genre="auj"]'),
      nb = zone.querySelector('.ve-grand [data-nb]');
    return (
      j && { j, d: j.dataset.d, part: +j.dataset.part, fond: getComputedStyle(j.lastElementChild).backgroundColor, nb }
    );
  };
  T.relier('journee', {
    avant: zone => {
      const x = jourDit(zone);
      return x && { ...x, nb: x.nb ? x.nb.textContent : '' };
    },
    apres: (zone, a, { calme }) => {
      const b = jourDit(zone);
      if (!b || b.d !== a.d || calme) return false;
      if (b.nb && a.nb) T.rouler(b.nb, a.nb, b.nb.textContent, 280);
      if (b.part === a.part) return false;
      const monte = b.part > a.part,
        plein = b.part === 4,
        [dessous, dessus] = monte ? [a.fond, b.fond] : [b.fond, a.fond],
        etape = h => ({
          backgroundColor: dessous,
          backgroundImage: `linear-gradient(${dessus}, ${dessus})`,
          backgroundRepeat: 'no-repeat',
          backgroundPosition: '50% 100%',
          backgroundSize: `100% ${h}%`
        });
      T.tenir('journee', zone, 280 + (plein ? 180 : 0), (z, dt) => {
        const x = jourDit(z);
        if (!x) return;
        const o = { delay: -dt };
        T.anime(x.j.lastElementChild, [etape(monte ? 0 : 100), etape(monte ? 100 : 0)], 280, o);
        if (plein)
          x.j.querySelectorAll('.picto path').forEach(p => {
            const l = p.getTotalLength();
            T.anime(
              p,
              [
                { strokeDasharray: `${l} ${l}`, strokeDashoffset: l },
                { strokeDasharray: `${l} ${l}`, strokeDashoffset: 0 }
              ],
              180,
              { delay: 280 - dt }
            );
          });
      });
      return false; // les autres mouvements de l'écran suivent le leur
    }
  });
  const IDEES = [
    { nom: 'Sport', c: 'bleu', p: 'sport' },
    { nom: 'Nourriture', c: 'peche', p: 'repas' },
    { nom: 'Lecture', c: 'lilas', p: 'livre' },
    { nom: 'Boire de l’eau', c: 'lagon', p: 'eau' },
    { nom: 'Sommeil', c: 'indigo', p: 'lune' },
    { nom: 'Étirements', c: 'vert', p: 'etirement' }
  ];
  VE.IDEES = IDEES;
  VE.neuf = o => ({
    id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    nom: '',
    c: 'bleu',
    p: 'sport',
    obj: null,
    jours: [0, 1, 2, 3, 4, 5, 6],
    pauses: [],
    cree: D.auj(),
    partage: false,
    ...o
  });
  const idees = () => IDEES.filter(i => !D.etat.casiers.some(c => V.memeNom(c.nom, i.nom)));
  VE.ideesListe = () =>
    VE.liste(
      idees()
        .slice(0, 4)
        .map(i =>
          VE.ligne({
            avant: VE.tuile(i),
            titre: i.nom,
            a: 'idee',
            data: `data-nom="${esc(i.nom)}"`,
            fin: `<button class="bouton-picto bouton-picto--creux" type="button" data-a="idee" data-nom="${esc(i.nom)}" aria-label="Ajouter ${esc(i.nom)}">${P('plus')}</button>`
          })
        )
    );
  A.idee = d => {
    const i = IDEES.find(x => x.nom === d.nom);
    if (!i || !VE.tenter({ t: 'casier', c: VE.neuf(i) })) return;
    VE.dire(`Casier ${i.nom} ajouté`, 'Règle-le quand tu veux.');
    VE.redessiner();
  };
  /* un changement que les règles peuvent refuser : la raison s'affiche, rien n'est perdu */
  VE.tenter = ops => {
    try {
      D.faire(ops);
      return true;
    } catch (x) {
      VE.dire('Pas enregistré', x.message, 'erreur');
      return false;
    }
  };

  /* ---------- le mot de Kō : ce qu'il dit suit ce qui est coché ; le toucher donne une astuce ---------- */
  let astuce = -1,
    dit = '';
  function motDeKo(auj) {
    const t = new Date(),
      prenom = D.mode === 'live' ? D.moi.nom.trim().split(/\s+/)[0] : '',
      m = window.VKo.dire(D.etat, auj, t.getHours(), prenom);
    // une case vient de changer : il répond, l'astuce s'efface
    if (dit !== m.titre + m.texte) astuce = -1;
    dit = m.titre + m.texte;
    if (astuce >= 0)
      Object.assign(m, { ko: 'emoji-clin-doeil', titre: 'Le savais-tu ?', texte: window.VKo.ASTUCES[astuce] });
    return `<button class="ve-mot" type="button" data-a="astuce" data-cle="ko" aria-label="${esc(`Kō : ${m.titre} ${m.texte} Toucher pour une astuce.`)}">${VE.ko(m.ko, 80)}<span class="ve-mot__bulle"><span class="t-fort">${esc(m.titre)}</span><span class="t-petit t-second">${esc(m.texte)}</span></span></button>`;
  }
  A.astuce = () => {
    astuce = (astuce + 1) % window.VKo.ASTUCES.length;
    VE.redessiner();
  };
  /* il saute quand son humeur change, pas à chaque affichage */
  let vu = '';
  VE.animerKo = () => {
    const i = document.querySelector('.ve-mot .ve-ko');
    if (!i) return;
    i.style.visibility = '';
    const cle = i.getAttribute('src') + astuce;
    if (vu && vu !== cle && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      i.animate(
        [
          { transform: 'none' },
          { transform: 'translateY(-10px) rotate(-6deg)', offset: 0.35 },
          { transform: 'scale(1.06, 0.94)', offset: 0.7 },
          { transform: 'none' }
        ],
        { duration: 420, easing: 'ease-out' }
      );
    vu = cle;
  };

  VE.ECRANS.aujourdhui = {
    titre: () => ['Aujourd’hui', VE.date.long(D.auj())],
    corps() {
      const auj = D.auj(),
        l = V.servis(D.etat);
      if (!D.etat.casiers.length)
        return `${VE.vide('je-me-prepare', 'Ton vestiaire est vide', 'Crée un casier pour chaque habitude à suivre, puis coche-le quand c’est fait.', VE.bouton('Créer un casier', 'nouveau', { genre: 'principal', picto: 'plus' }))}${VE.section('Ou pars d’une idée', VE.ideesListe())}`;
      return (
        semaine(auj) +
        (l.length ? motDeKo(auj) : '') +
        VE.section(
          'Mes casiers',
          l.length
            ? `<div class="ve-cartes">${l.map(c => carte(c, auj)).join('')}</div>`
            : VE.vide('dodo', 'Tout est en pause', 'Rouvre un casier quand tu veux reprendre.'),
          '<a class="ve-lien" href="#/casiers">Ranger</a>'
        ) +
        VE.bouton('Ajouter un casier', 'nouveau', { picto: 'plus' })
      );
    }
  };
  A.nouveau = () => VE.aller('nouveau');

  /* ---------- toucher une case ---------- */
  const vibre = (VE.vibre = () =>
    navigator.vibrate && !matchMedia('(prefers-reduced-motion: reduce)').matches && navigator.vibrate(10));
  VE.changerCase = (id, d, dire) => {
    const c = V.casier(D.etat, id);
    if (!c || d > D.auj()) return;
    const avant = V.valeur(D.etat, c, d),
      maintenant = new Date(),
      ici = d === D.auj(),
      v = V.cocher(c, avant, ici ? maintenant.getHours() + maintenant.getMinutes() / 60 : null);
    if (v && v.f && ici) v.a = maintenant.getTime();
    // vider la case retire aussi ce qu'elle avait fait avancer ce jour-là ; « Annuler » remet tout
    const retirees = v && v.f ? [] : VE.notesDuJour(c, d);
    if (!VE.tenter([{ t: 'jour', id, d, v }, ...retirees.map(([o]) => ({ t: 'av', id: o.id, d, n: 0 }))])) return;
    vibre();
    if (dire || retirees.length)
      VE.annulable(
        v && v.f ? `${c.nom}, c’est coché` : `${c.nom}, case vidée`,
        retirees.length ? 'Ce que tu avais noté dans tes projets est retiré.' : VE.date.long(d),
        () => {
          VE.tenter([
            { t: 'jour', id, d, v: avant || null },
            ...retirees.map(([o, n]) => ({ t: 'av', id: o.id, d, n }))
          ]);
          VE.redessiner();
        }
      );
    VE.redessiner();
    if (v && v.f) VE.feter();
  };
  A.cocher = d => {
    const c = V.casier(D.etat, d.id);
    // un projet attend ce casier : on demande d'abord ce qui a avancé
    if (c && !V.fait(D.etat, c, d.d) && V.proposes(D.etat, c.id).length) return VE.avancer({ cid: c.id, d: d.d });
    VE.changerCase(d.id, d.d, d.d !== D.auj());
    VE.demanderHumeur(d.id, d.d);
  };

  /* ---------- un jour entier : tous les casiers, dans un panneau ---------- */
  VE.ouvrirJour = d => {
    const l = D.etat.casiers.filter(c => !V.enPause(c) || V.fait(D.etat, c, d)),
      n = V.compte(D.etat, [d]);
    VE.panneau(
      VE.date.long(d),
      l.length
        ? VE.liste(
            l.map(c =>
              VE.ligne({
                avant: VE.tuile(c),
                titre: c.nom,
                detail: VE.resume(c, d) || (V.prevu(c, d) ? '' : 'Pas prévu ce jour-là'),
                a: 'noter',
                data: `data-id="${c.id}" data-d="${d}"`,
                fin: VE.coche(c, V.fait(D.etat, c, d), 'cocherJour', `data-id="${c.id}" data-d="${d}"`)
              })
            )
          )
        : '<div class="carte"><p class="t-petit t-second">Aucun casier en service.</p></div>',
      { sous: n ? VE.pluriel(n, 'casier coché', 'casiers cochés') : 'Rien de coché ce jour-là' }
    );
  };
  A.jour = d => VE.ouvrirJour(d.d);
  A.cocherJour = d => {
    VE.changerCase(d.id, d.d);
    VE.ouvrirJour(d.d);
    VE.demanderHumeur(d.id, d.d);
  };

  /* ---------- noter : repas, quantité ou détail ---------- */
  const SPORTS = ['Padel', 'Tennis', 'Course', 'Vélo', 'Muscu', 'Autre'],
    DUREES = [10, 30, 60, 90, 120],
    GLISSE = 180; // le curseur va jusqu'à 3 h ; au-delà, les boutons ou le clavier
  let N = null; // ce qu'on est en train de noter : { id, d, v, autre }
  VE.noter = (id, d) => {
    const c = V.casier(D.etat, id);
    if (!c || d > D.auj()) return;
    const v = { ...V.valeur(D.etat, c, d) };
    N = { id, d, v, autre: !!v.s && !SPORTS.includes(v.s) };
    peindre();
  };
  A.noter = d => VE.noter(d.id, d.d);
  const bloc = (titre, corps) => `<div class="ve-pile ve-pile--serree"><p class="t-fort">${titre}</p>${corps}</div>`;
  /* la durée : à la minute avec les boutons, de cinq en cinq au curseur, ou tapée (« 45 », « 1h10 ») */
  const partGlisse = m => `${Math.min(100, (m / GLISSE) * 100)}%`;
  const choixDuree = (c, m) =>
    `<div class="ve-pile ve-pile--serree" ${VE.fond(c.c)}><div class="ve-grandpas ve-grandpas--duree"><button class="bouton-picto" type="button" data-a="pasDuree" data-n="-1" aria-label="Une minute de moins">${P('moins')}</button><label><input id="ve-duree" inputmode="numeric" autocomplete="off" maxlength="8" value="${VE.duree(m)}" data-i="saisirDuree" aria-label="Durée, en minutes"></label><button class="bouton-picto" type="button" data-a="pasDuree" data-n="1" aria-label="Une minute de plus">${P('plus')}</button></div><input class="ve-curseur" id="ve-duree-glisse" type="range" min="0" max="${GLISSE}" step="5" value="${m}" style="--v:${partGlisse(m)}" data-i="glisserDuree" aria-label="Durée" aria-valuetext="${VE.duree(m)}"><div class="ve-durees" role="group" aria-label="Durées courantes">${DUREES.map(x => `<button class="ve-pas" type="button" aria-pressed="${x === m}" data-a="duree" data-v="${x}">${VE.duree(x)}</button>`).join('')}</div></div>`;
  /* on ne redessine que la durée : le clavier et le doigt restent en place */
  function poserDuree(n, sauf) {
    const m = Math.min(1440, Math.max(0, Math.round(n) || 0)),
      glisse = document.getElementById('ve-duree-glisse');
    N.v.m = m;
    if (sauf !== 'champ') document.getElementById('ve-duree').value = VE.duree(m);
    if (sauf !== 'curseur') glisse.value = m;
    glisse.style.setProperty('--v', partGlisse(m));
    glisse.setAttribute('aria-valuetext', VE.duree(m));
    document
      .querySelectorAll('[data-a="duree"]')
      .forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.v === m)));
  }
  /* « 45 », « 45 min », « 1h », « 1 h 10 », « 1:10 » */
  const lireDuree = texte => {
    const [, h, m] = /^\s*(\d+)\s*[h:]\s*(\d*)/i.exec(texte) || [];
    return h ? +h * 60 + (+m || 0) : parseInt(texte, 10) || 0;
  };
  function peindre() {
    const c = V.casier(D.etat, N.id),
      { v } = N,
      parRepas = V.parRepas(c),
      sport = c.p === 'sport',
      cartes = [];
    if (parRepas)
      cartes.push(
        VE.liste(
          V.lesRepas(c).map(([b, nom]) =>
            VE.ligne({
              titre: nom,
              a: 'repas',
              data: `data-b="${b}"`,
              fin: VE.coche({ nom, c: c.c }, !!((v.r || 0) & b), 'repas', `data-b="${b}"`)
            })
          )
        )
      );
    else if (c.obj) {
      const u = V.UNITES[c.obj.u],
        reste = c.obj.par === 'j' ? [`jusqu:${c.obj.n}`, `Jusqu’à ${VE.nombre(c.obj.n)}`] : null;
      cartes.push(
        `<div class="carte ve-pile"><div class="ve-entre"><label class="t-fort" for="ve-n">${u.nom}</label>${VE.compteur('ve-n', v.n || 0, 'quantite', c.obj.u === 'km' || c.obj.u === 'heures' ? 0.5 : 1)}</div><div class="filtres ve-filtres">${[
          ...u.pas.map(p => [`plus:${p}`, `+ ${p}`]),
          reste
        ]
          .filter(Boolean)
          .map(([k, t]) => `<button class="ve-pas" type="button" data-a="ajouter" data-v="${k}">${t}</button>`)
          .join('')}</div></div>`
      );
    }
    if (!c.obj || sport) {
      cartes.push(
        `<div class="carte ve-pile">${
          sport
            ? bloc(
                'Quel sport ?',
                VE.filtres(
                  'Sport',
                  SPORTS.map(s => [s, s]),
                  N.autre ? 'Autre' : v.s || '',
                  'sport'
                ) +
                  (N.autre
                    ? `<label class="champ"><span class="champ__boite"><span class="champ__contenu"><input class="champ__saisie" id="ve-autre" maxlength="24" placeholder=" " autocomplete="off" value="${esc(v.s || '')}"><span class="champ__nom">Lequel ?</span></span></span></label>`
                    : '')
              )
            : ''
        }${c.obj && c.obj.u !== 'fois' ? '' : bloc('Combien de temps ?', choixDuree(c, v.m || 0))}${bloc(
          'C’était comment ?',
          `<div class="ve-ressentis" role="group" aria-label="C’était comment ? Une ou plusieurs réponses">${VE.RESSENTIS.map((t, i) => `<button type="button" role="checkbox" aria-checked="${V.ressentis(v).includes(i + 1)}" data-a="ressenti" data-v="${i + 1}">${t}</button>`).join('')}</div>`
        )}</div>`
      );
    }
    if (c.hum || (v.h || []).length)
      cartes.push(
        `<div class="carte ve-pile">${bloc(!c.obj || sport ? 'Tes émotions' : 'C’était comment ?', VE.choixHumeurs(v.h, 'humeurNote'))}</div>`
      );
    const sous = `${VE.date.long(N.d)}${c.obj ? ', ' + VE.objectif(c).toLowerCase() : v.f ? ', c’est coché' : ''}`;
    VE.panneau(
      c.nom,
      cartes.join('') +
        VE.projetsANoter(c, N.d) +
        `<div class="ve-deux">${VE.bouton('Voir le casier', 'voirCasier', { data: `data-id="${c.id}"` })}${VE.bouton(c.obj ? 'Modifier le rythme' : 'Régler', 'regler', { data: `data-id="${c.id}"` })}</div>`,
      { sous, pied: parRepas && !sport ? '' : VE.bouton('Enregistrer', 'garderNote', { genre: 'principal' }) }
    );
  }
  VE.compteur = (id, n, a, pas) =>
    `<span class="plus-moins ve-compteur"><button class="bouton-picto" type="button" data-a="${a}" data-n="${-pas}" aria-label="Moins">${P('moins')}</button><input id="${id}" class="plus-moins__valeur" inputmode="decimal" autocomplete="off" maxlength="6" value="${String(n).replace('.', ',')}"><button class="bouton-picto" type="button" data-a="${a}" data-n="${pas}" aria-label="Plus">${P('plus')}</button></span>`;
  VE.lireNombre = (id, max = 9999) => {
    const i = document.getElementById(id);
    return i
      ? Math.min(
          max,
          Math.max(0, Math.round((parseFloat(i.value.replace(/\s/g, '').replace(',', '.')) || 0) * 10) / 10)
        )
      : 0;
  };
  VE.poserNombre = (id, n) =>
    (document.getElementById(id).value = String(Math.max(0, Math.round(n * 10) / 10)).replace('.', ','));
  A.quantite = d => VE.poserNombre('ve-n', VE.lireNombre('ve-n') + +d.n);
  A.ajouter = d => {
    const [k, n] = d.v.split(':'),
      la = VE.lireNombre('ve-n');
    VE.poserNombre('ve-n', k === 'plus' ? la + +n : Math.max(la, +n));
  };
  function garder(change) {
    const c = V.casier(D.etat, N.id),
      avant = V.valeur(D.etat, c, N.d),
      v = V.noter(c, { ...avant, ...N.v }, change);
    if (v && v.f && !(avant && avant.f) && N.d === D.auj()) v.a = Date.now();
    if (!VE.tenter({ t: 'jour', id: N.id, d: N.d, v })) return false;
    N.v = { ...v };
    VE.redessiner();
    if (v && v.f) VE.feter();
    return true;
  }
  A.repas = d => garder({ r: (N.v.r || 0) ^ +d.b }) && peindre();
  const lireAutre = () => {
    const i = document.getElementById('ve-autre');
    if (i) N.v.s = i.value.trim();
  };
  /* garde ce qui est tapé quand un autre choix redessine le panneau */
  const avantPeindre = () => {
    lireAutre();
    if (document.getElementById('ve-n')) N.v.n = VE.lireNombre('ve-n');
  };
  A.sport = d => {
    avantPeindre();
    const retire = !N.autre && N.v.s === d.v;
    N.autre = d.v === 'Autre' && !N.autre;
    N.v.s = N.autre || retire || d.v === 'Autre' ? '' : d.v;
    peindre();
    if (N.autre) document.getElementById('ve-autre').focus();
  };
  A.duree = d => poserDuree(N.v.m === +d.v ? 0 : +d.v);
  A.pasDuree = d => poserDuree((N.v.m || 0) + +d.n);
  A.glisserDuree = d => poserDuree(+d.valeur, 'curseur');
  A.saisirDuree = d => poserDuree(lireDuree(d.valeur), 'champ');
  // en touchant la durée, on la remplace ; en la quittant, elle se remet en forme
  document.addEventListener('focusin', e => e.target.id === 've-duree' && e.target.select());
  document.addEventListener(
    'focusout',
    e => N && e.target.id === 've-duree' && (e.target.value = VE.duree(N.v.m || 0))
  );
  A.ressenti = d => {
    avantPeindre();
    const l = V.ressentis(N.v);
    N.v.x = l.includes(+d.v) ? l.filter(i => i !== +d.v) : [...l, +d.v];
    peindre();
  };
  A.humeurNote = d => {
    avantPeindre();
    N.v.h = VE.basculer(N.v.h, d.v);
    // sans bouton Enregistrer (les repas), chaque geste se garde aussitôt
    const c = V.casier(D.etat, N.id);
    if (V.parRepas(c) && c.p !== 'sport') garder({});
    peindre();
  };
  A.garderNote = () => {
    const c = V.casier(D.etat, N.id);
    avantPeindre();
    const { n } = N.v;
    delete N.v.n;
    // sans objectif, donner un détail dit que c'est fait
    if (!c.obj) N.v.f = 1;
    if (garder(c.obj && !V.parRepas(c) ? { n } : {})) VE.fermer();
  };
  A.voirCasier = d => {
    VE.fermer();
    VE.aller('casier', d.id);
  };
  A.regler = d => {
    VE.fermer();
    VE.aller('regler', d.id);
  };
})();
