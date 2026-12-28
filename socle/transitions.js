/* Socle /RAM — socle/transitions.js : les animations retenues le 27/12/2026 (docs/regles-design.md), communes aux applis.
   Le même principe que mouvement.js : on regarde l'écran avant le dessin, puis après, et on relie les deux. Rien n'attend
   le serveur, rien ne bloque le toucher, et un dessin qui tombe pendant un mouvement le reprend où il en était.
   Ce que les écrans déclarent, et rien d'autre :
     data-periode="2026-12-21"  la grille d'une semaine, d'un mois ; data-genre si la vue change (jour, semaine)
     data-pas="-1" / "1"        les flèches de cette période : le balayage au doigt les touche
     data-titre-periode         le titre qui change avec elle (sinon, celui de l'en-tête)
     data-rang="2026-12-21"     une rangée (jour, semaine) que l'on retrouve d'une vue à l'autre ; data-choisi : la rangée en cours
     data-ligne="nom"           une carte à suivre comme une ligne de liste
     data-fantomes              où poser les doubles, quand le style d'une appli ne vaut que dans sa racine
   Une appli ajoute les siennes : Socle.transitions.relier(nom, { avant(zone) → note, apres(zone, note, { calme }) }).
   « Réduire les animations » : plus rien ne se déplace ; ce qui a changé s'éclaire ou se fond (calme). */
(function () {
  'use strict';
  const S = window.Socle,
    doc = document,
    VIF = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const reduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $$ = (sel, el) => Array.from(el.querySelectorAll(sel));
  const anime = (el, etapes, duree, o = {}) =>
    el.animate(etapes, { duration: duree, easing: VIF, fill: 'backwards', ...o });
  const visible = r => r.width > 0 && r.bottom > 0 && r.top < innerHeight;
  const recent = (t, ms) => t && performance.now() - t < ms;
  const FONDU = [{ opacity: 0 }, { opacity: 1 }];

  /* ---------- reconnaître la même ligne avant et après ---------- */
  const LIGNES =
    '.liste > .ligne, .liste > .ligne-glisse, .pi-paires > .pi-paire, .pi-terrains > .pi-terrain, .dj-seance, tbody > tr, [data-ligne]';
  function nomDe(el) {
    if (el.dataset.ligne) return el.dataset.ligne;
    if (el.tagName === 'TR') return 'tr ' + (el.cells[1] || el).textContent;
    const x = el.matches('[data-id], a[href]') ? el : el.querySelector('a[href^="#/"], [data-id]');
    if (x) return (x.dataset.id || x.getAttribute('href')) + (x.dataset.club || '');
    const t = el.querySelector('.ligne__titre');
    return t ? t.textContent : '';
  }
  function lignesVues(zone) {
    const vues = new Map(),
      out = new Map();
    $$(LIGNES, zone).forEach(el => {
      const nom = nomDe(el);
      if (!nom) return;
      const n = vues.get(nom) || 0;
      vues.set(nom, n + 1);
      const r = el.getBoundingClientRect();
      if (r.width) out.set(nom + '#' + n, { el, hote: el.parentElement, r });
    });
    return out;
  }

  /* ---------- les outils ---------- */
  /* un double posé par-dessus la page, dans une enveloppe qui garde les classes de son parent */
  const fantomes = new Map(); // nom du mouvement → ses doubles
  function fantome(nom, el, r, hote) {
    const h = hote ? hote.cloneNode(false) : doc.createElement('div');
    h.removeAttribute('id');
    h.classList.add('fantome');
    h.setAttribute('aria-hidden', 'true');
    h.inert = true;
    h.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;min-height:0;padding:0;display:block;overflow:visible`;
    el.removeAttribute('id');
    h.append(el);
    (doc.querySelector('[data-fantomes]') || doc.body).append(h); // là où le style de l'appli s'applique
    if (!fantomes.has(nom)) fantomes.set(nom, new Set());
    fantomes.get(nom).add(h);
    return h;
  }
  const effacer = (nom, h) => {
    const s = fantomes.get(nom);
    if (!s) return;
    if (h) {
      s.delete(h);
      return h.remove();
    }
    s.forEach(x => x.remove());
    fantomes.delete(nom);
  };
  /* un mouvement en cours : jouer(zone, écoulé) est rappelé si l'écran est redessiné avant la fin */
  const encours = new Map();
  function tenir(nom, zone, duree, jouer) {
    encours.set(nom, { t: performance.now(), duree, jouer });
    jouer(zone, 0);
  }
  function reprendre(zone) {
    encours.forEach((x, nom) => {
      const dt = performance.now() - x.t;
      if (dt < x.duree) x.jouer(zone, dt);
      else encours.delete(nom);
    });
  }
  const arreter = nom => {
    encours.delete(nom);
    effacer(nom);
  };
  /* une copie va d'un endroit à un autre ; garde : elle reste pleine à l'arrivée, sinon elle s'y fond */
  function voler(nom, el, de, vers, duree, { garde = false, delai = 0 } = {}) {
    const h = fantome(nom, el, de);
    h.classList.add('fantome--vol');
    const x = vers.left + vers.width / 2 - de.left - de.width / 2,
      y = vers.top + vers.height / 2 - de.top - de.height / 2;
    const fin = () => effacer(nom, h);
    return anime(
      h,
      [
        { transform: 'none', opacity: 1 },
        { opacity: 1, offset: 0.7 },
        { transform: `translate(${x}px, ${y}px) scale(${garde ? 1 : 0.8})`, opacity: garde ? 1 : 0 }
      ],
      duree,
      { delay: delai, fill: 'both' }
    ).finished.then(fin, fin);
  }
  /* sans mouvement : la case reste éclairée une seconde */
  function allumer(el, dt = 0) {
    if (dt >= 1000) return;
    el.classList.add('allumee');
    setTimeout(() => el.classList.remove('allumee'), 1000 - dt);
  }

  /* ---------- les chiffres roulent ---------- */
  /* le vrai texte reste en place (lecteurs d'écran, copie) ; les chiffres qui défilent sont dessinés par-dessus */
  function rouler(el, avant, apres, duree = 420) {
    if (!/\d/.test(avant) || !/\d/.test(apres) || avant === apres || apres.length > 40) return;
    const a = avant.match(/\d+/g),
      b = apres.match(/\d+/g);
    if (a.length !== b.length || avant.replace(/\d+/g, '#') !== apres.replace(/\d+/g, '#')) return;
    const encre = getComputedStyle(el).color,
      cols = [];
    let i = 0;
    const frag = doc.createDocumentFragment();
    apres.split(/(\d+)/).forEach(bout => {
      if (!/^\d+$/.test(bout)) return bout && frag.append(bout);
      const vieux = a[i++].padStart(bout.length, '0').slice(-bout.length),
        monte = +bout >= +a[i - 1];
      [...bout].forEach((c, j) => {
        if (c === vieux[j]) return frag.append(c);
        const suite = [];
        for (let x = +vieux[j]; ; x = (x + (monte ? 1 : 9)) % 10) {
          suite.push(x);
          if (x === +c) break;
        }
        if (!monte) suite.reverse();
        const s = doc.createElement('span');
        s.className = 'chiffre-roule';
        s.textContent = c;
        s.dataset.suite = suite.join('\n');
        s.style.setProperty('--encre', encre);
        cols.push([s, `translateY(${(-100 * (suite.length - 1)) / suite.length}%)`, monte]);
        frag.append(s);
      });
    });
    el.replaceChildren(frag);
    const fin = () => el.querySelector('.chiffre-roule') && (el.textContent = apres);
    cols.forEach(([s, bas, monte], k) => {
      const l = [{ transform: 'none' }, { transform: bas }];
      const x = anime(s, monte ? l : l.reverse(), duree, { pseudoElement: '::after', fill: 'both' });
      if (!k) x.finished.then(fin, fin);
    });
  }

  /* ---------- ce que la personne vient de faire ---------- */
  let pas = 0, // une flèche de période touchée
    filtre = 0, // un filtre touché : la liste se range (jamais pendant la frappe d'une recherche)
    doigt = null; // une période balayée : { dx, t }
  doc.addEventListener(
    'click',
    e => {
      if (e.target.closest?.('.filtre, .segments:not(.presence)')) filtre = performance.now();
      if (e.target.closest?.('[data-pas]')) pas = performance.now();
    },
    true
  );
  doc.addEventListener('input', () => (filtre = 0), true);

  /* ---------- 1. la semaine glisse dans le bon sens ---------- */
  /* La grille passe derrière les bords de sa boîte (Baptiste, 28/12/2026). C'est la boîte qui coupe, sans bouger : animer
     une coupe en même temps qu'un glissement ne marche pas dans Safari, qui joue le glissement à part et oublie la coupe. */
  function boiteDe(el) {
    let b = el.parentElement;
    while (b && !b.hasAttribute('data-ecran') && b !== doc.body) {
      const c = getComputedStyle(b);
      if (c.backgroundImage !== 'none' || !/^(transparent|rgba\(.*, 0\))$/.test(c.backgroundColor)) return b;
      b = b.parentElement;
    }
    return null;
  }
  /* coupe la boîte de el pendant ms ; sans boîte, la grille va jusqu'au bord de la page */
  const coupes = new WeakMap();
  function couper(el, ms) {
    const b = boiteDe(el),
      c = b || el.parentElement;
    c.classList.add(b ? 'coupe-boite' : 'coupe-page');
    clearTimeout(coupes.get(c));
    coupes.set(
      c,
      setTimeout(() => c.classList.remove('coupe-boite', 'coupe-page'), ms)
    );
  }
  const decale = x => ({ transform: `translateX(${x}px)` });
  /* le double de l'ancien mois glisse dans une fenêtre fixe, aux dimensions de la boîte */
  function fenetre(h, copie, r, el) {
    const b = boiteDe(el),
      q = b
        ? b.getBoundingClientRect()
        : { left: r.left - 16, top: r.top - 16, width: r.width + 32, height: r.height + 32 };
    Object.assign(h.style, {
      left: q.left + 'px',
      top: q.top + 'px',
      width: q.width + 'px',
      height: q.height + 'px',
      borderRadius: b ? getComputedStyle(b).borderRadius : 0,
      overflow: 'hidden',
      isolation: 'isolate',
      background: 'none', // la carte autour ne bouge pas
      boxShadow: 'none',
      border: 0
    });
    Object.assign(copie.style, {
      position: 'absolute',
      left: r.left - q.left + 'px',
      top: r.top - q.top + 'px',
      width: r.width + 'px',
      height: r.height + 'px',
      margin: 0
    });
  }
  const periode = {
    avant: (zone, { cloner }) => {
      const el = zone.querySelector('[data-periode]');
      if (!el) return null;
      const tenu = el.style.transform;
      if (tenu) el.style.transform = '';
      const r = el.getBoundingClientRect(),
        dx = doigt && recent(doigt.t, 900) ? doigt.dx : 0;
      if (tenu) el.style.transform = tenu;
      return {
        el: !cloner ? el : recent(pas, 900) ? el.cloneNode(true) : null,
        hote: el.parentElement,
        r,
        v: el.dataset.periode,
        genre: el.dataset.genre || '',
        dx
      };
    },
    apres: (zone, a, { calme }) => {
      const el = zone.querySelector('[data-periode]');
      if (!el || el.dataset.periode === a.v || (el.dataset.genre || '') !== a.genre) return false;
      doigt = null;
      if (calme || !visible(a.r)) return true;
      const sens = el.dataset.periode > a.v ? 1 : -1,
        L = a.r.width + 16;
      arreter('periode');
      if (a.el) {
        a.el.style.transform = '';
        const h = fantome('periode', a.el, a.r, a.hote);
        fenetre(h, a.el, a.r, el);
        anime(a.el, [decale(a.dx), decale(-sens * L)], 280, { fill: 'both' });
        setTimeout(() => effacer('periode', h), 290);
      }
      tenir('periode', zone, 280, (z, dt) => {
        const e = z.querySelector('[data-periode]'),
          t = z.querySelector('[data-titre-periode]') || z.parentElement.querySelector('.entete__titre');
        if (!e) return;
        couper(e, 300 - dt);
        anime(e, [decale(sens * L + a.dx), decale(0)], 280, { delay: -dt });
        if (t)
          anime(
            t,
            [
              { opacity: 0, transform: `translateX(${sens * 20}px)` },
              { opacity: 1, transform: 'none' }
            ],
            200,
            { delay: -dt }
          );
      });
      return true;
    }
  };
  /* au doigt : la grille suit, puis touche la flèche du même côté. Le défilement vertical reste au navigateur
     (touch-action dans composants.css) ; une zone qui défile déjà sur le côté garde son geste. */
  let suivi = null;
  const defileSurCote = (el, fin) => {
    for (let x = el; x; x = x.parentElement) {
      if (x.scrollWidth > x.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(x).overflowX)) return true;
      if (x === fin) return false;
    }
    return false;
  };
  const fleche = sens => doc.querySelector(`[data-pas="${sens}"]:not([disabled])`);
  doc.addEventListener('pointerdown', e => {
    if (suivi?.pris && !e.isPrimary) return; // un second doigt n'interrompt pas la glissade
    suivi = null;
    const el = e.pointerType === 'touch' && e.isPrimary && e.target.closest?.('[data-periode]');
    if (
      !el ||
      !doc.querySelector('[data-pas]') ||
      e.clientX < 24 ||
      e.target.closest('[data-glisse], .ligne-glisse, input, select, textarea')
    )
      return;
    if (!defileSurCote(e.target, el)) suivi = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, dx: 0 };
  });
  const laGrille = () => doc.querySelector('[data-periode]');
  doc.addEventListener('pointermove', e => {
    if (!suivi || e.pointerId !== suivi.id) return;
    const dx = e.clientX - suivi.x,
      dy = e.clientY - suivi.y;
    if (!suivi.pris) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) return void (suivi = null);
      if (Math.abs(dx) < 10 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
      suivi.pris = true;
    }
    // rien de ce côté : la grille résiste
    suivi.dx = fleche(dx < 0 ? 1 : -1) ? dx : dx / 4;
    const el = laGrille();
    if (!el || reduit()) return;
    couper(el, 60000); // jusqu'à ce que le doigt se lève
    Object.assign(el.style, decale(suivi.dx));
  });
  function lacher(e, annule) {
    const s = suivi;
    if (!s || e.pointerId !== s.id) return;
    suivi = null;
    if (!s.pris) return;
    const el = laGrille(),
      b = fleche(s.dx < 0 ? 1 : -1),
      vite = Math.abs(s.dx) / Math.max(1, e.timeStamp - s.t) > 0.5,
      assez = Math.abs(s.dx) > Math.min(90, innerWidth / 4) || (vite && Math.abs(s.dx) > 24);
    const revenir = () => {
      const g = laGrille();
      if (!g || !g.style.transform) return;
      g.style.transform = '';
      couper(g, 220);
      anime(g, [decale(s.dx), decale(0)], 200);
    };
    if (el) couper(el, 800);
    if (annule || !b || !assez) return revenir();
    doigt = { dx: reduit() ? 0 : s.dx, t: performance.now() };
    b.click();
    // l'écran n'a pas changé (déjà au bout) : la grille revient
    setTimeout(() => el && el.isConnected && revenir(), 500);
  }
  doc.addEventListener('pointerup', e => lacher(e, false));
  doc.addEventListener('pointercancel', e => lacher(e, true));

  /* ---------- 2. le filtre range la liste ---------- */
  const filtrer = {
    avant: (zone, { cloner }) => {
      if (!recent(filtre, 700) || zone.querySelector('[data-periode]')) return null;
      const l = lignesVues(zone);
      if (cloner)
        [...l.values()]
          .filter(x => visible(x.r))
          .slice(0, 20)
          .forEach(x => (x.copie = x.el.cloneNode(true)));
      return l;
    },
    apres: (zone, a, { calme, cloner }) => {
      const b = lignesVues(zone),
        partis = [...a].filter(([k, x]) => !b.has(k) && visible(x.r)).slice(0, 20),
        venus = [...b].filter(([k]) => !a.has(k)),
        ecarts = new Map();
      b.forEach((x, k) => {
        const v = a.get(k);
        if (!v || ecarts.size >= 20 || !(visible(x.r) || visible(v.r))) return;
        const dx = v.r.left - x.r.left,
          dy = v.r.top - x.r.top;
        if (Math.abs(dx) + Math.abs(dy) > 1) ecarts.set(k, [dx, Math.max(-innerHeight, Math.min(innerHeight, dy))]);
      });
      if (!partis.length && !venus.length && !ecarts.size) return false;
      filtre = 0;
      if (calme) return true;
      arreter('filtre');
      partis.forEach(([, x]) => {
        const el = cloner ? x.copie : x.el;
        if (!el || el.tagName === 'TR') return; // hors de son tableau, une rangée perd ses colonnes
        const h = fantome('filtre', el, x.r, x.hote);
        anime(h, [{ opacity: 1 }, { opacity: 0 }], 100, { fill: 'both' });
        setTimeout(() => effacer('filtre', h), 110);
      });
      const attente = partis.length ? 100 : 0,
        neuves = new Set(
          venus
            .filter(([, x]) => visible(x.r))
            .slice(0, 20)
            .map(([k]) => k)
        );
      tenir('filtre', zone, 260 + attente, (z, dt) => {
        lignesVues(z).forEach((x, k) => {
          const d = ecarts.get(k);
          if (d)
            anime(x.el, [{ transform: `translate(${d[0]}px, ${d[1]}px)` }, { transform: 'none' }], 260, {
              delay: attente - dt
            });
          else if (neuves.has(k)) anime(x.el, FONDU, 200, { delay: 80 - dt });
        });
        const vide = !b.size && z.querySelector('.etat');
        if (vide) anime(vide, FONDU, 200, { delay: 80 - dt });
      });
      return true;
    }
  };

  /* ---------- 3. le message quitte le champ ---------- */
  const message = {
    avant: zone => {
      const d = zone.querySelector('.discussion[data-fil]');
      if (!d) return null;
      const champ = d.querySelector('.di-champ, .di-composer');
      return {
        fil: d.dataset.fil,
        champ: champ && champ.getBoundingClientRect(),
        ids: new Map($$('.di-message[data-m]', d).map(m => [m.dataset.m, m.getBoundingClientRect().top]))
      };
    },
    apres: (zone, a, { calme }) => {
      const d = zone.querySelector('.discussion[data-fil]');
      if (!d || d.dataset.fil !== a.fil || !a.champ) return false;
      const l = $$('.di-message[data-m]', d),
        neufs = l.filter(m => !a.ids.has(m.dataset.m));
      // une page de messages plus anciens, ou un envoi que le serveur a renommé, n'est pas un nouveau message
      if (!neufs.length || neufs.length > 2 || l.length <= a.ids.size || !neufs.includes(l[l.length - 1])) return false;
      if (calme) return true;
      const cles = neufs.map(m => m.dataset.m);
      // la discussion se cale en bas juste après le dessin : on mesure à ce moment-là, avant que l'image change
      requestAnimationFrame(() =>
        tenir('message', zone, 260, (z, dt) => {
          const f = z.querySelector('.discussion[data-fil]');
          if (!f || f.dataset.fil !== a.fil) return;
          let monte = null;
          $$('.di-message[data-m]', f).forEach(m => {
            const r = m.getBoundingClientRect();
            if (!visible(r)) return;
            if (!cles.includes(m.dataset.m)) {
              if (monte === null) monte = (a.ids.get(m.dataset.m) ?? r.top) - r.top;
              if (Math.abs(monte) > 1 && Math.abs(monte) < innerHeight)
                anime(m, [{ transform: `translateY(${monte}px)` }, { transform: 'none' }], 260, { delay: -dt });
            } else if (m.matches('.di-message--moi'))
              anime(
                m,
                [
                  { opacity: 0.4, transform: `translate(${a.champ.left - r.left}px, ${a.champ.top - r.top}px)` },
                  { opacity: 1, transform: 'none' }
                ],
                260,
                { delay: -dt }
              );
            else
              anime(
                m,
                [
                  { opacity: 0, transform: 'translateX(-16px)' },
                  { opacity: 1, transform: 'none' }
                ],
                200,
                { delay: -dt }
              );
          });
        })
      );
      return true;
    }
  };

  /* ---------- 4. la fiche suit la ligne choisie ---------- */
  const colonnes = zone => {
    const c = zone.querySelector('.colonnes');
    if (!c || c.childElementCount < 2) return null;
    const g = c.firstElementChild,
      d = c.lastElementChild;
    if (d.getBoundingClientRect().left < g.getBoundingClientRect().right - 1) return null; // une seule colonne
    const l = $$('.ligne', g),
      i = l.findIndex(x => x.matches('[aria-selected="true"], [aria-current="page"]'));
    return i < 0 ? null : { i, nom: nomDe(l[i]), noms: l.map(nomDe), d, classe: c.className };
  };
  /* la ligne touchée se marque avant le dessin : on compare à la dernière fiche affichée, pas à ce que dit la liste */
  let affichee = '';
  const fiche = {
    avant: zone => {
      const c = colonnes(zone),
        i = c ? c.noms.indexOf(affichee) : -1;
      return i < 0 ? c : { ...c, i, nom: affichee };
    },
    apres: (zone, a, { calme }) => {
      const b = colonnes(zone);
      // la même liste, une autre ligne
      if (!b || b.classe !== a.classe || b.nom === a.nom || b.i === a.i || !b.noms.includes(a.nom)) return false;
      if (calme) {
        anime(b.d, FONDU, 100);
        return true;
      }
      const y = b.i > a.i ? 16 : -16;
      tenir('fiche', zone, 180, (z, dt) => {
        const c = colonnes(z);
        if (c)
          anime(
            c.d,
            [
              { opacity: 0, transform: `translateY(${y}px)` },
              { opacity: 1, transform: 'none' }
            ],
            180,
            { delay: -dt }
          );
      });
      return true;
    }
  };

  /* ---------- 10. les barres passent d'une période à l'autre ---------- */
  const jauge = (el, nom) => parseFloat(el.style.getPropertyValue(nom)) || 0;
  const barres = {
    avant: zone => ({
      histos: $$('.histo', zone).map(h => $$('.histo__une > i', h).map(i => jauge(i, '--h'))),
      lignes: new Map(
        $$('.graphe .progression', zone).map((p, n) => [
          p.querySelector('.progression__tete > span').textContent + n,
          jauge(p.querySelector('.progression__piste > span'), '--v')
        ])
      )
    }),
    apres: (zone, a, { calme }) => {
      if (calme) return false;
      const b = barres.avant(zone),
        change = b.histos.length === a.histos.length && b.histos.some((h, n) => h.join() !== a.histos[n].join()),
        glisse = [...b.lignes].some(([k, v]) => a.lignes.has(k) && a.lignes.get(k) !== v);
      if (!change && !glisse) return false;
      tenir('barres', zone, 320, (z, dt) => {
        const o = { delay: -dt };
        if (change)
          $$('.histo', z).forEach((h, n) => {
            const de = a.histos[n],
              l = $$('.histo__une > i', h);
            if (!de || l.map(i => jauge(i, '--h')).join() === de.join()) return;
            if (de.length !== l.length) return anime(h, FONDU, 160, o);
            l.forEach((i, k) =>
              anime(i, [{ flexBasis: `max(${de[k]}%, 2px)` }, { flexBasis: `max(${jauge(i, '--h')}%, 2px)` }], 320, o)
            );
          });
        $$('.graphe .progression', z).forEach((p, n) => {
          const de = a.lignes.get(p.querySelector('.progression__tete > span').textContent + n),
            s = p.querySelector('.progression__piste > span'),
            v = jauge(s, '--v');
          if (de != null && de !== v) anime(s, [{ width: de + '%' }, { width: v + '%' }], 320, o);
        });
      });
      return false; // les lignes et les chiffres suivent leur propre mouvement
    }
  };

  /* ---------- 16. semaine, mois : la même ligne reste, les autres se déplient ---------- */
  const rangees = zone => {
    const e = zone.querySelector('[data-periode]');
    return { e, l: e ? $$('[data-rang]', e) : [] };
  };
  const deplier = {
    avant: zone => {
      const { e, l } = rangees(zone);
      if (!e) return null;
      const rangs = new Map();
      l.forEach(x => rangs.has(x.dataset.rang) || rangs.set(x.dataset.rang, x.getBoundingClientRect()));
      return { genre: e.dataset.genre || '', rangs };
    },
    apres: (zone, a, { calme }) => {
      const { e, l } = rangees(zone);
      if (!e || (e.dataset.genre || '') === a.genre) return false;
      if (calme) return true;
      const communs = l.filter(x => a.rangs.has(x.dataset.rang)),
        pivot = communs.find(x => x.matches('[data-choisi]')) || communs[0];
      // aucune rangée commune (l'année) : l'ensemble avance d'un fondu
      if (!pivot || !visible(a.rangs.get(pivot.dataset.rang))) {
        tenir('deplier', zone, 200, (z, dt) => {
          const x = z.querySelector('[data-periode]');
          if (x)
            anime(
              x,
              [
                { opacity: 0, transform: 'scale(0.96)' },
                { opacity: 1, transform: 'none' }
              ],
              200,
              { delay: -dt }
            );
        });
        return true;
      }
      const nom = pivot.dataset.rang,
        de = a.rangs.get(nom),
        vers = pivot.getBoundingClientRect(),
        x = de.left - vers.left,
        y = de.top - vers.top;
      tenir('deplier', zone, 460, (z, dt) => {
        const rs = rangees(z).l,
          noms = [...new Set(rs.map(q => q.dataset.rang))],
          ici = noms.indexOf(nom);
        rs.forEach(q => {
          const k = Math.abs(noms.indexOf(q.dataset.rang) - ici);
          if (!k)
            return anime(q, [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], 300, { delay: -dt });
          anime(
            q,
            [
              { opacity: 0, transform: 'translateY(-10px)' },
              { opacity: 1, transform: 'none' }
            ],
            200,
            { delay: 60 + Math.min(k, 5) * 40 - dt }
          );
        });
      });
      return true;
    }
  };

  /* ---------- 9. ce qu'on vient de déposer rejoint sa case ----------
     deplacer([{ sel, r, de }]) : juste avant de changer les données. r, l'endroit où la souris l'a lâché ; sans r,
     l'endroit où il était (« Annuler », ou l'autre match d'un échange) ; de, son ancien sélecteur s'il change de nom. */
  let attendus = null;
  const deplacer = l => (attendus = { l, t: performance.now() });
  const pose = {
    avant: zone => {
      if (!attendus || !recent(attendus.t, 1500)) return null;
      return attendus.l.map(x => {
        const el = zone.querySelector(x.de || x.sel);
        return { sel: x.sel, lache: !!x.r, r: x.r || (el && el.getBoundingClientRect()) };
      });
    },
    apres: (zone, a, { calme }) => {
      const l = a
        .map(x => {
          const el = x.r && zone.querySelector(x.sel);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { sel: x.sel, lache: x.lache, el, x: x.r.left - r.left, y: x.r.top - r.top };
        })
        .filter(x => x && (x.lache || Math.abs(x.x) + Math.abs(x.y) > 1));
      if (!l.length) return false; // pas encore déplacé : au prochain dessin
      attendus = null;
      if (calme) {
        tenir('pose', zone, 1000, (z, dt) =>
          l.forEach(x => {
            const el = z.querySelector(x.sel);
            if (el) allumer(el, dt);
          })
        );
        return true;
      }
      tenir('pose', zone, 180, (z, dt) =>
        l.forEach(x => {
          const el = z.querySelector(x.sel);
          if (el)
            anime(
              el,
              [
                { transform: `translate(${x.x}px, ${x.y}px)`, zIndex: 5 },
                { transform: 'none', zIndex: 5 }
              ],
              180,
              { delay: -dt }
            );
        })
      );
      return true;
    }
  };

  /* ---------- branchement ---------- */
  const liens = new Map([
    ['periode', periode],
    ['deplier', deplier],
    ['pose', pose],
    ['filtre', filtrer],
    ['message', message],
    ['fiche', fiche],
    ['barres', barres]
  ]);
  const essayer = f => {
    try {
      return f();
    } catch (e) {
      console.error(e); // un mouvement raté ne gêne jamais l'écran
      return null;
    }
  };
  /* o.cloner : l'écran est retouché sur place (Socle.accorder), ses anciens éléments ne survivent pas au dessin */
  function avant(zone, vue, o = {}) {
    if (zone.querySelector('.squelette')) return null;
    const notes = new Map();
    liens.forEach((x, nom) => {
      const n = essayer(() => x.avant(zone, o));
      if (n) notes.set(nom, n);
    });
    return { vue, notes, o };
  }
  /* rend ce qui a été animé : { periode, filtre, fiche… } */
  function apres(zone, a, vue, { nouvel = false } = {}) {
    const fait = {};
    const finir = () => ((affichee = (colonnes(zone) || {}).nom || ''), fait);
    if (!a || zone.querySelector('.squelette')) return finir();
    const o = { ...a.o, calme: reduit() },
      meme = a.vue === vue && !nouvel;
    if (meme) reprendre(zone);
    else encours.clear();
    liens.forEach((x, nom) => {
      // d'une fiche à l'autre, l'écran peut porter un autre nom : seule la colonne de droite change
      if ((meme || nom === 'fiche') && a.notes.has(nom)) fait[nom] = essayer(() => x.apres(zone, a.notes.get(nom), o));
    });
    return finir();
  }
  S.transitions = {
    avant,
    apres,
    relier: (nom, x) => liens.set(nom, x),
    tenir,
    arreter,
    fantome,
    couper,
    effacer,
    voler,
    deplacer,
    allumer,
    rouler,
    anime,
    visible,
    reduit,
    LIGNES,
    nomDe,
    FONDU
  };
})();
