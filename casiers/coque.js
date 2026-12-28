/* /Vestiaire — casiers/coque.js : la coque (navigation, en-tête, panneaux) et les briques communes des écrans.
   Un écran = VE.ECRANS[nom] = { titre(id) → [titre, sous-titre], corps(id), parent : écran d'où l'on vient (ou parent(id)), pied?(id), outils?(id) }.
   L'adresse garde l'écran ouvert (#/casier/cxyz). Les gestes passent par data-a="action" (VE.A). */
(function () {
  const VE = window.VE,
    { D, A, V, P, esc } = VE,
    $ = id => document.getElementById(id);
  VE.ECRANS = {};
  VE.S = { vue: 'aujourdhui', id: '' };
  const MENU = [
    ['aujourdhui', 'accueil', 'Aujourd’hui'],
    ['calendrier', 'agenda', 'Calendrier'],
    ['projets', 'dossier', 'Projets'],
    ['bilan', 'statistiques', 'Bilan'],
    ['amis', 'groupe', 'Amis']
  ];

  /* ---------- couleurs et apparence : lues avant le premier affichage par socle/lancement.js et la page ---------- */
  const lire = cle => {
    try {
      return localStorage.getItem(cle) || '';
    } catch (e) {
      return '';
    }
  };
  VE.mode = () => (/^(jour|nuit)$/.test(lire('vestiaire-mode')) ? lire('vestiaire-mode') : 'auto');
  VE.theme = () => lire('vestiaire-theme') || 'peche';
  VE.appliquerCouleurs = () => {
    const r = document.documentElement;
    if (VE.mode() === 'auto') delete r.dataset.mode;
    else r.dataset.mode = VE.mode();
    r.dataset.theme = VE.theme();
    const m = document.querySelector('meta[name="theme-color"]');
    if (m) m.content = getComputedStyle(r).getPropertyValue('--c-background').trim();
  };
  VE.choisirCouleur = (cle, v) => {
    try {
      localStorage.setItem('vestiaire-' + cle, v);
    } catch (e) {
      /* stockage interdit : le choix ne tient pas d'une visite à l'autre */
    }
    VE.appliquerCouleurs();
  };
  VE.appliquerCouleurs();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => VE.appliquerCouleurs());

  /* ---------- adresse ↔ écran ---------- */
  function lireAdresse() {
    const [vue, id = ''] = location.hash.replace(/^#\/?/, '').split('/');
    VE.S.vue = Object.hasOwn(VE.ECRANS, vue) ? vue : 'aujourdhui';
    VE.S.id = /^[\w-]*$/.test(id) ? id : '';
  }
  VE.aller = (vue, id) => {
    const h = '#/' + vue + (id ? '/' + id : '');
    if (location.hash === h) VE.dessiner(true);
    else location.hash = h;
  };
  /* rang de l'écran dans cette visite : le retour revient sur ses pas, et du tout premier il mène à l'écran parent */
  let rang = 0;
  const remplacer = (VE.remplacer = vue => {
    history.replaceState({ ve: rang }, '', '#/' + vue);
    lireAdresse();
    VE.dessiner(true);
  });
  VE.retour = () => {
    const p = (VE.ECRANS[VE.S.vue] || {}).parent;
    if (rang > 0) history.back();
    else remplacer((typeof p === 'function' ? p(VE.S.id) : p) || 'aujourdhui');
  };
  addEventListener('hashchange', () => {
    if (history.state && history.state.ve != null) rang = history.state.ve;
    else history.replaceState({ ve: ++rang }, '');
    lireAdresse();
    VE.dessiner(true);
  });

  /* ---------- briques ---------- */
  VE.fond = c => `style="--k:var(--k-${c})"`;
  VE.tuile = c => `<span class="ve-tuile" ${VE.fond(c.c)}>${P(c.p)}</span>`;
  VE.case = n => `<span class="ve-tuile ve-tuile--neutre">${P(n)}</span>`;
  VE.coche = (c, on, a, data = '') =>
    `<button class="ve-coche" type="button" role="checkbox" aria-checked="${on}" aria-label="${esc(c.nom)}" data-a="${a}" ${data} ${VE.fond(c.c)}>${on ? P('cocher') : ''}</button>`;
  VE.section = (titre, corps, fin = '') =>
    `<section class="ve-section"><div class="ve-section__tete"><h2 class="t-section">${esc(titre)}</h2>${fin}</div>${corps}</section>`;
  VE.liste = l => `<div class="liste ve-liste">${l.filter(Boolean).join('')}</div>`;
  /* { avant, titre, detail, plus, coin (en haut à droite), fin (HTML sûr), a | href, data, danger } */
  VE.ligne = o => {
    const dedans = `${o.avant || ''}<span class="ligne__textes"><span class="ligne__titre">${esc(o.titre)}</span>${o.detail ? `<span class="ligne__detail">${esc(o.detail)}</span>` : ''}${o.plus || ''}</span>${o.coin || ''}`,
      chevron = (o.a || o.href) && !o.fin && o.chevron !== false ? P('droite', 'picto ligne__chevron') : '',
      c = 'ligne' + (o.danger ? ' ve-danger' : '');
    if (o.href) return `<a class="${c}" href="${esc(o.href)}">${dedans}${chevron}${o.fin || ''}</a>`;
    if (o.a && o.fin)
      return `<div class="ligne ve-double" ${o.attr || ''}><button class="ve-double__corps" type="button" data-a="${o.a}" ${o.data || ''}>${dedans}</button>${o.fin}</div>`;
    if (o.a) return `<button class="${c}" type="button" data-a="${o.a}" ${o.data || ''}>${dedans}${chevron}</button>`;
    return `<div class="${c}" ${o.attr || ''}>${dedans}${o.fin || ''}</div>`;
  };
  VE.bouton = (nom, a, { genre = 'discret', picto = '', data = '', type = 'button', petit } = {}) =>
    `<button class="bouton bouton--${genre} ${petit ? 'bouton--petit' : 'bouton--plein'}" type="${type}" data-a="${a}" ${data}>${picto ? P(picto) : ''}<span class="bouton__nom">${esc(nom)}</span></button>`;
  VE.segments = (nom, options, valeur, a) =>
    `<div class="segments" role="radiogroup" aria-label="${esc(nom)}">${options.map(([v, t]) => `<button class="segment" type="button" role="radio" aria-checked="${v === valeur}" data-a="${a}" data-v="${esc(v)}">${esc(t)}</button>`).join('')}</div>`;
  VE.filtres = (nom, options, valeur, a) =>
    `<div class="filtres ve-filtres" data-un-seul role="group" aria-label="${esc(nom)}">${options.map(([v, t]) => `<button class="filtre" type="button" aria-pressed="${v === valeur}" data-a="${a}" data-v="${esc(v)}">${P('cocher')}${esc(t)}</button>`).join('')}</div>`;
  VE.interrupteur = (nom, on, a, data = '') =>
    `<label class="interrupteur"><input type="checkbox" aria-label="${esc(nom)}"${on ? ' checked' : ''} data-c="${a}" ${data}><span class="interrupteur__piste"><span class="interrupteur__bouton"></span></span></label>`;
  VE.nav = (titre, a, { avant = true, apres = true } = {}) =>
    `<div class="ve-nav"><button class="bouton-picto" type="button" data-a="${a}" data-n="-1" data-pas="-1" aria-label="Avant"${avant ? '' : ' disabled'}>${P('gauche')}</button><h2 class="t-section" aria-live="polite" data-titre-periode>${esc(titre)}</h2><button class="bouton-picto" type="button" data-a="${a}" data-n="1" data-pas="1" aria-label="Après"${apres ? '' : ' disabled'}>${P('droite')}</button></div>`;
  VE.jauge = (part, c) =>
    `<span class="ve-jauge" ${c ? VE.fond(c) : ''}><span style="width:${Math.round(Math.min(1, Math.max(0, part)) * 100)}%"></span></span>`;
  VE.chiffres = l =>
    `<div class="ve-chiffres">${l.map(([n, t]) => `<div><b>${esc(n)}</b><span>${esc(t)}</span></div>`).join('')}</div>`;
  /* Kō : un autocollant de Baptiste (buvette/ko) ; décoratif, donc sans texte lu */
  VE.ko = (nom, t) =>
    `<img class="ve-ko" src="buvette/ko/${nom}.webp" width="${t}" height="${t}" alt="" decoding="async" draggable="false">`;
  VE.vide = (ko, titre, texte, fin = '') =>
    `<div class="carte ve-pile ve-vide">${VE.ko(ko, 128)}<h2 class="t-section">${esc(titre)}</h2><p class="t-petit t-second">${esc(texte)}</p>${fin}</div>`;
  VE.puce = t => `<span class="ve-puce">${esc(t)}</span>`;
  const initiales = nom =>
    String(nom || '?')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(m => m[0])
      .join('')
      .toUpperCase();
  /* photo : celle du compte ; si elle ne se charge pas, les initiales reviennent */
  const illisibles = new Set();
  const image = u => (u && !illisibles.has(u) ? u : '');
  document.addEventListener(
    'error',
    ev => {
      if (!ev.target.matches) return;
      if (ev.target.matches('.ve-ko')) ev.target.style.visibility = 'hidden'; // hors ligne, jamais vue : sa place reste
      if (!ev.target.matches('.avatar img')) return;
      illisibles.add(ev.target.getAttribute('src'));
      VE.redessiner();
    },
    true
  );
  addEventListener('online', () => illisibles.clear());
  VE.visage = (nom, c, photo) =>
    `<span class="avatar" aria-hidden="true" ${c ? `style="background:var(--k-${c});color:var(--k-encre)"` : ''}>${image(photo) ? `<img src="${esc(photo)}" alt="">` : esc(initiales(nom))}</span>`;
  VE.monVisage = () => VE.visage(D.moi ? D.moi.nom : '', '', D.moi && D.moi.photo);
  VE.dire = (titre, detail, etat = 'reussi') => window.Socle.message({ etat, titre, detail });
  VE.annulable = (titre, detail, faire) =>
    window.Socle.message({
      etat: 'reussi',
      titre,
      detail,
      action: { nom: 'Annuler', faire: h => (h.fermer(), faire()) }
    });
  /* ce qui demande un compte : dit, jamais simulé */
  VE.connecte = pour => {
    if (D.mode === 'live') return true;
    VE.dire('Vestiaire d’exemple', `Connecte-toi pour ${pour}.`, 'info');
    return false;
  };

  /* ---------- dessiner ---------- */
  const nonLus = () => (D.etat.recus || []).filter(r => r.at > (D.etat.lu || 0)).length;
  function entete(e) {
    const [titre, sous] = e.titre(VE.S.id),
      n = D.mode === 'chargement' ? 0 : nonLus();
    return (
      (e.parent
        ? `<button class="bouton-picto" type="button" data-a="retour" aria-label="Retour">${P('gauche')}</button>`
        : '') +
      `<div class="entete__titres"><h1 class="entete__titre">${esc(titre)}</h1>${sous ? `<span class="entete__sous">${esc(sous)}</span>` : ''}</div>` +
      (e.parent
        ? (e.outils && D.mode !== 'chargement' && e.outils(VE.S.id)) || ''
        : `<button class="bouton-picto" type="button" data-a="cloche" aria-label="Encouragements${n ? `, ${n} à lire` : ''}">${P('cloche')}${n ? `<span class="nombre">${Math.min(n, 99)}</span>` : ''}</button><a class="ve-moi" href="#/moi" aria-label="Moi">${VE.monVisage()}</a>`)
    );
  }
  const barre = v =>
    '<span class="barre-bas__curseur"></span>' +
    MENU.map(
      ([m, p, n]) =>
        `<a class="onglet-bas" href="#/${m}" aria-label="${n}"${m === v ? ' aria-current="page"' : ''}>${P(p)}</a>`
    ).join('');
  function bandeau(e) {
    if (D.mode === 'demo' && !e.parent && /^https?:$/.test(location.protocol))
      return `<div class="bandeau ve-bandeau">${P('info')}<span class="bandeau__textes"><span class="bandeau__titre">Vestiaire d’exemple</span><span class="bandeau__detail">Connecte-toi pour ouvrir le tien, avec le même compte que tes autres applis.</span></span><a class="bouton bouton--petit" href="${esc(D.adresseConnexion())}">Se connecter</a></div>`;
    if (D.mode === 'live' && D.horsLigne)
      return `<div class="carte ve-hors"><div class="ve-hors__tete">${VE.case('horsligne')}<span class="ligne__textes"><span class="t-fort">Tu es hors ligne</span><span class="ligne__detail">Coche quand même : tout partira au retour du réseau.</span></span></div>${VE.bouton('Réessayer', 'reessayer')}</div>`;
    return '';
  }
  function corps(e) {
    if (D.mode === 'chargement') return window.Socle.squelette('jour');
    if (D.mode === 'erreur')
      return `<div class="carte ve-pile"><h2 class="t-section">Ton vestiaire ne s’ouvre pas</h2><p class="t-petit t-second">${esc(D.erreur)}</p>${VE.bouton('Réessayer', 'recharger', { genre: 'principal' })}</div>`;
    try {
      return bandeau(e) + e.corps(VE.S.id);
    } catch (x) {
      console.error(x);
      return `<div class="carte ve-pile"><h2 class="t-section">Cet écran ne s’affiche pas</h2><p class="t-petit t-second">Une erreur est survenue. Tes jours cochés sont bien gardés.</p></div>`;
    }
  }
  let prevu = false;
  VE.redessiner = () => {
    if (prevu) return;
    prevu = true;
    requestAnimationFrame(() => {
      prevu = false;
      VE.dessiner(false);
    });
  };
  /* les animations du socle : la page est retouchée sur place, l'ancienne se copie quand il le faut */
  const vueLa = () => VE.S.vue + '/' + (VE.S.id || '');
  let vueAvant = '';
  VE.dessiner = nouvel => {
    const T = window.Socle.transitions,
      note = T.avant($('ve-page'), vueAvant, { cloner: true });
    peindre(nouvel);
    vueAvant = vueLa();
    T.apres($('ve-page'), note, vueAvant);
  };
  const peindre = nouvel => {
    let e = VE.ECRANS[VE.S.vue];
    // un casier supprimé, un lien ancien : retour à l'accueil plutôt qu'une page vide
    if (e.existe && !['chargement', 'erreur'].includes(D.mode) && !e.existe(VE.S.id)) {
      history.replaceState({ ve: rang }, '', '#/aujourdhui');
      lireAdresse();
      e = VE.ECRANS.aujourdhui;
      nouvel = true;
    }
    if (nouvel && e.ouvrir && D.mode !== 'chargement') e.ouvrir(VE.S.id);
    const premier = VE.S.vue === 'aujourdhui' && D.mode === 'live' && VE.premierLancement(),
      racine = $('ve'),
      page = $('ve-page'),
      haut = nouvel ? 0 : scrollY,
      cle = page.contains(document.activeElement) && document.activeElement.dataset.cle,
      pied = premier
        ? VE.PREMIER.pied()
        : e.pied && D.mode !== 'chargement' && D.mode !== 'erreur'
          ? e.pied(VE.S.id)
          : '';
    const passer = window.Socle.pages.quitter(racine.dataset.vue || '', VE.S.vue, nouvel),
      finir = window.Socle.avantDessin(racine, vueAvant); // un curseur en route continue sa course
    racine.dataset.vue = VE.S.vue;
    page.dataset.ecran = premier
      ? 'premier'
      : VE.S.vue +
        (VE.S.vue === 'calendrier' ? VE.F.vue : VE.affichage && VE.affichage(VE.S.vue) === 'b' ? 'portes' : '');
    racine.classList.toggle('ve--sous-page', !!e.parent || premier);
    racine.classList.toggle('ve--pied', !!pied);
    $('ve-entete').hidden = !!premier;
    $('ve-entete').classList.toggle('entete--sous-page', !!e.parent);
    $('ve-entete').innerHTML = premier ? '' : entete(e);
    const html = premier ? VE.PREMIER.corps() : corps(e);
    if (nouvel) {
      page.innerHTML = html;
      $('ve-pied').innerHTML = pied;
    } else {
      // sur place : la saisie, le défilement et les petits mouvements continuent
      window.Socle.accorder(
        page,
        '<main class="ve-page" id="ve-page" tabindex="-1" data-ecran="' + page.dataset.ecran + '">' + html + '</main>'
      );
      window.Socle.accorder($('ve-pied'), '<div class="ve-pied" id="ve-pied">' + pied + '</div>');
      page.querySelectorAll('input[type="checkbox"]').forEach(i => (i.checked = i.hasAttribute('checked')));
    }
    if (!e.parent) window.Socle.poserBarre($('ve-bas'), barre(VE.S.vue));
    document.title = `${e.titre(VE.S.id)[0]} · /Vestiaire`;
    window.Socle.init(racine);
    finir(vueLa());
    VE.animerKo();
    if (!nouvel) page.querySelectorAll('.filtres').forEach(montrerChoisi);
    if (scrollY !== haut) scrollTo(0, haut); // le redemander coupe l'élan du doigt sur iPhone
    if (cle && !nouvel) {
      // l'élément touché a pu changer de place (casiers rangés) : le clavier le suit
      const i = page.querySelector(`[data-cle="${CSS.escape(cle)}"]`);
      if (i && i !== document.activeElement) i.focus({ preventScroll: true });
    } else if (nouvel) page.focus({ preventScroll: true });
    passer();
  };
  /* au téléphone, les pages de la barre se balayent (socle/pages-glissees.js) */
  window.Socle.pages.brancher({
    racine: 've',
    page: 've-page',
    entete: 've-entete',
    barre: 've-bas',
    ecrans: () => MENU.map(m => m[0]),
    vue: () => VE.S.vue,
    apercu: v => {
      const { vue, id, aCote } = VE.S,
        e = VE.ECRANS[v];
      Object.assign(VE.S, { vue: v, id: '', aCote: '' });
      try {
        return { html: corps(e), entete: entete(e) };
      } finally {
        Object.assign(VE.S, { vue, id, aCote });
      }
    },
    aller: v => {
      history.pushState({ ve: ++rang }, '', '#/' + v);
      lireAdresse();
      VE.dessiner(true);
    }
  });

  const montrerChoisi = f => {
    const o = f.querySelector('[aria-pressed="true"]');
    if (o && f.scrollWidth > f.clientWidth) f.scrollLeft = o.offsetLeft - (f.clientWidth - o.offsetWidth) / 2;
  };

  /* ---------- panneau du bas ---------- */
  VE.panneau = (titre, corps, { sous = '', pied = '' } = {}) => {
    const d = $('ve-panneau'),
      haut = d.open ? d.querySelector('.panneau__corps').scrollTop : 0;
    d.innerHTML = `<div class="panneau__poignee" aria-hidden="true"></div><div class="panneau__corps"><div class="panneau__tete"><div class="panneau__titres"><h2 class="panneau__titre" id="ve-panneau-titre">${esc(titre)}</h2>${sous ? `<p class="t-petit t-second">${esc(sous)}</p>` : ''}</div><button class="bouton-picto" type="button" data-fermer aria-label="Fermer">${P('fermer')}</button></div>${corps}${pied ? `<div class="panneau__pied">${pied}</div>` : ''}</div>`;
    window.Socle.init(d);
    if (!d.open) window.Socle.ouvrir(d);
    else d.querySelector('.panneau__corps').scrollTop = haut;
    return d;
  };
  VE.fermer = () => window.Socle.fermer($('ve-panneau'));

  /* ---------- gestes ---------- */
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-a]');
    if (!b || !A[b.dataset.a] || b.disabled) return;
    if (VE.appuiLong && performance.now() - VE.appuiLong < 700) return; // le doigt vient d'ouvrir le détail d'un jour
    ev.preventDefault();
    window.Socle.geste(b, () => A[b.dataset.a](b.dataset, b, ev));
  });
  document.addEventListener('change', ev => {
    const i = ev.target.closest('[data-c]');
    if (i && A[i.dataset.c]) A[i.dataset.c]({ ...i.dataset, on: i.checked }, i, ev);
  });
  document.addEventListener('input', ev => {
    const i = ev.target.closest('[data-i]');
    if (i && A[i.dataset.i]) A[i.dataset.i]({ ...i.dataset, valeur: i.value });
  });
  A.retour = () => VE.retour();
  A.recharger = () => location.reload();
  A.reessayer = (d, b) =>
    window.Socle.occupe(b, () => D.reessayer()).catch(() =>
      VE.dire('Toujours hors ligne', 'Tes cases restent gardées ici.', 'info')
    );
  A.cloche = () => {
    const l = D.etat.recus || [],
      lu = D.etat.lu || 0;
    VE.panneau(
      'Encouragements',
      l.length
        ? `<div class="avis__bloc">${l
            .slice(0, 30)
            .map(r => {
              const t = new Date(r.at),
                d = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
              return `<div class="avis__ligne"${r.at > lu ? ' data-neuve' : ''}><span class="avis__case">${P('coeur')}</span><span class="avis__textes"><span class="avis__titre">${esc(r.nom)} t’encourage</span><span class="avis__detail">${esc(VE.date.proche(d))} à ${VE.heure(r.at)}</span></span></div>`;
            })
            .join('')}</div>`
        : VE.vide('gros-coeur', 'Rien pour l’instant', 'Les encouragements de tes amis arriveront ici.')
    );
    if (l.some(r => r.at > lu)) {
      D.faire({ t: 'lu', at: Math.max(...l.map(r => r.at)) });
      VE.redessiner();
    }
  };
  /* l'en-tête n'estompe la page que si elle a défilé dessous */
  addEventListener('scroll', () => $('ve').toggleAttribute('data-defile', scrollY > 4), { passive: true });
  VE.lireAdresse = lireAdresse;
})();
