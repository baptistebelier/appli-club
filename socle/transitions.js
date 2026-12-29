/* Socle /RAM — socle/transitions.js : les animations retenues le 27/12/2026 (docs/regles-design.md), communes aux applis.
   Le même principe que mouvement.js : on regarde l'écran avant le dessin, puis après, et on relie les deux. Rien n'attend
   le serveur, rien ne bloque le toucher, et un dessin qui tombe pendant un mouvement le reprend où il en était.
   Ce que les écrans déclarent, et rien d'autre :
     data-periode="2026-12-21"  la grille d'une semaine, d'un mois ; data-genre si la vue change (jour, semaine)
     data-pas="-1" / "1"        les flèches de cette période : le balayage au doigt les touche
     voisines(sens => html)     l'appli dessine la période d'à côté : elle attend derrière le bord, le doigt l'amène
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
    doigt = null; // une période balayée : { v, t }
  doc.addEventListener(
    'click',
    e => {
      if (e.target.closest?.('.filtre, .segments:not(.presence)')) filtre = performance.now();
      if (e.target.closest?.('[data-pas]')) pas = performance.now();
    },
    true
  );
  doc.addEventListener('input', () => (filtre = 0), true);

  /* ---------- 1. les périodes forment une bande ---------- */
  /* Baptiste, 29/12/2026 : « le calendrier d'après est déjà là, caché derrière le cadre, et je l'amène en le faisant
     glisser ». La période affichée a donc ses deux voisines posées à sa gauche et à sa droite : tout glisse d'un seul
     bloc, au doigt comme à la flèche, et rien n'apparaît. Au lâcher, l'appli dessine la nouvelle période exactement là
     où sa copie se trouvait, et la bande finit sa course.
     Une appli dit comment dessiner la voisine : voisines(sens => le HTML de l'écran un pas plus loin, ou '').
     C'est la boîte qui coupe, sans bouger : animer une coupe en même temps qu'un glissement ne marche pas dans Safari. */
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
  const laGrille = (zone = doc) => zone.querySelector('[data-periode]');
  const fleche = sens => doc.querySelector(`[data-pas="${sens}"]:not([disabled])`);
  const decale = x => ({ transform: `translateX(${x}px)` });
  /* l'écart d'une période à la suivante : la voisine commence là où la boîte coupe */
  const ecartDe = (el, r) => {
    const b = boiteDe(el),
      q = b && b.getBoundingClientRect();
    return r.width + Math.max(16, q ? q.right - r.right : 0, q ? r.left - q.left : 0);
  };

  /* les voisines, dessinées d'avance dès que l'écran est au calme ; jamais périmées : chaque dessin les refait */
  const dessinent = [];
  let pretes = {},
    calmes = 0;
  function copier(el) {
    [el, ...$$('[id], [name]', el)].forEach(x => ['id', 'name'].forEach(k => x.removeAttribute(k)));
    ['data-periode', 'data-genre', 'data-choisi', 'style'].forEach(k => el.removeAttribute(k));
    el.classList.add('bande-copie');
    el.setAttribute('aria-hidden', 'true');
    el.inert = true;
    return el;
  }
  function voisine(sens) {
    if (sens in pretes) return pretes[sens];
    const ici = laGrille();
    let el = null;
    if (ici && fleche(sens))
      for (const f of dessinent) {
        const h = essayer(() => f(sens));
        if (!h) continue;
        const t = doc.createElement('template');
        t.innerHTML = h;
        el = laGrille(t.content);
        if (
          el &&
          (el.dataset.periode === ici.dataset.periode || (el.dataset.genre || '') !== (ici.dataset.genre || ''))
        )
          el = null;
        break;
      }
    return (pretes[sens] = el && copier(doc.importNode(el, true)));
  }
  function preparer() {
    pretes = {};
    clearTimeout(calmes);
    if (dessinent.length && laGrille() && matchMedia('(any-pointer: coarse)').matches)
      calmes = setTimeout(() => {
        voisine(-1);
        calmes = setTimeout(() => voisine(1), 40);
      }, 160);
  }

  /* la bande en place : el (la vraie), ses copies [{ n, x }] à leur écart, et ce qui la fait glisser */
  let bande = null,
    tour = 0; // une course en remplace une autre
  const xDe = el => new DOMMatrixReadOnly(getComputedStyle(el).transform).m41;
  function poserCopie(el, n, x, r, tenu) {
    Object.assign(n.style, {
      position: 'absolute',
      left: 0,
      top: 0,
      width: r.width + 'px',
      margin: 0,
      boxSizing: 'border-box',
      transform: 'none'
    });
    el.after(n);
    const q = n.getBoundingClientRect();
    n.style.left = r.left - tenu + x - q.left + 'px';
    n.style.top = r.top - q.top + 'px';
  }
  function enlever() {
    if (!bande) return;
    const { el, copies, trains } = bande;
    bande = null;
    trains.forEach(a => a.cancel());
    copies.forEach(c => c.n.remove());
    el.style.transform = el.style.marginBottom = '';
  }
  /* au doigt : la bande se monte autour de la période affichée, là où elle en est de sa course */
  function monter(el) {
    const x = xDe(el);
    enlever();
    arreter('periode');
    tour++;
    couper(el, 60000); // d'abord la boîte : c'est elle qui sert de repère aux copies
    const r = el.getBoundingClientRect(),
      L = ecartDe(el, r);
    bande = {
      el,
      copies: [],
      trains: [],
      L,
      x0: x,
      h: r.height,
      bas: parseFloat(getComputedStyle(el).marginBottom) || 0
    };
    [-1, 1].forEach(sens => {
      const n = voisine(sens);
      if (!n) return;
      poserCopie(el, n, sens * L, r, 0);
      bande.copies.push({ n, x: sens * L, h: n.offsetHeight });
    });
    return bande;
  }
  /* la hauteur suit le doigt : ce qui vient sous le calendrier monte ou descend avec lui, sans saut */
  const hauteurA = (b, x) => {
    const c = b.copies.find(y => Math.sign(y.x) === -Math.sign(x));
    return c ? b.h + (c.h - b.h) * Math.min(1, Math.abs(x) / b.L) : b.h;
  };
  function tirer(x) {
    const b = bande,
      h = hauteurA(b, x);
    Object.assign(b.el.style, decale(x));
    b.copies.forEach(c => Object.assign(c.n.style, decale(x)));
    b.el.style.marginBottom = Math.abs(h - b.h) > 0.5 ? b.bas + h - b.h + 'px' : '';
  }

  /* la fin de course part à la vitesse du doigt (px par ms), jamais plus, puis se pose doucement */
  const GLISSADE = 640;
  const elan = (reste, vitesse) => {
    const pente = Math.min(1.9, Math.max(1, (vitesse * GLISSADE) / Math.max(1, reste)));
    return `cubic-bezier(0.36, ${(0.36 * pente).toFixed(3)}, 0.36, 1)`;
  };
  const periode = {
    avant: (zone, { cloner }) => {
      const el = laGrille(zone);
      if (!el) return null;
      // une bande encore en route : la suivante repart d'où elle est, avec ses copies
      const x = xDe(el),
        haut = el.getBoundingClientRect().height + (parseFloat(getComputedStyle(el).marginBottom) || 0),
        au = doigt && recent(doigt.t, 900) ? doigt : null,
        suite = bande && bande.el === el && !au ? bande.copies.map(c => ({ n: c.n, x: c.x })) : [];
      enlever();
      const r = el.getBoundingClientRect();
      return {
        el: !cloner ? el : recent(pas, 900) ? el.cloneNode(true) : null,
        r,
        L: ecartDe(el, r),
        haut,
        suite,
        v: el.dataset.periode,
        genre: el.dataset.genre || '',
        dx: x,
        vitesse: au ? au.v : 0
      };
    },
    apres: (zone, a, { calme }) => {
      const el = laGrille(zone);
      if (!el || el.dataset.periode === a.v || (el.dataset.genre || '') !== a.genre) return false;
      doigt = null;
      if (calme || !visible(a.r)) return true;
      const sens = el.dataset.periode > a.v ? 1 : -1,
        { L } = a,
        easing = elan(L - Math.abs(a.dx), a.vitesse),
        copies = a.suite
          .concat(a.el && a.el !== el ? { n: copier(a.el), x: 0 } : [])
          .map(c => ({ n: c.n, x: c.x - sens * L }))
          .filter(c => Math.abs(c.x) < 3 * L);
      const moi = ++tour;
      tenir('periode', zone, GLISSADE, (z, dt) => {
        const e = laGrille(z);
        if (!e) return;
        // après les autres mouvements, avant l'image : ils ne comptent pas les copies parmi leurs lignes
        queueMicrotask(() => {
          if (moi !== tour || !e.isConnected || bande) return;
          couper(e, GLISSADE + 460 - dt); // plus long que la course : un appareil lent finit en retard
          const r = e.getBoundingClientRect(),
            bas = parseFloat(getComputedStyle(e).marginBottom) || 0,
            o = { delay: -dt, easing },
            course = [decale(sens * L + a.dx), decale(0)];
          copies.forEach(c => poserCopie(e, c.n, c.x, r, 0));
          const trains = [e, ...copies.map(c => c.n)].map(n => anime(n, course, GLISSADE, o));
          if (Math.abs(a.haut - r.height - bas) > 1)
            trains.push(
              anime(e, [{ marginBottom: a.haut - r.height + 'px' }, { marginBottom: bas + 'px' }], GLISSADE, o)
            );
          const b = (bande = { el: e, copies, trains, L, x0: 0, h: r.height, bas }),
            fin = () => bande === b && enlever();
          trains[0].finished.then(fin, () => 0);
        });
      });
      return true;
    }
  };
  /* au doigt : la bande suit, puis touche la flèche du même côté. Le défilement vertical reste au navigateur
     (touch-action dans composants.css) ; une zone qui défile déjà sur le côté garde son geste. */
  let suivi = null;
  const defileSurCote = (el, fin) => {
    for (let x = el; x; x = x.parentElement) {
      if (x.scrollWidth > x.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(x).overflowX)) return true;
      if (x === fin) return false;
    }
    return false;
  };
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
    if (!defileSurCote(e.target, el))
      suivi = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, dx: 0, traces: [] };
  });
  doc.addEventListener('pointermove', e => {
    if (!suivi || e.pointerId !== suivi.id) return;
    const dx = e.clientX - suivi.x,
      dy = e.clientY - suivi.y,
      el = laGrille();
    if (!suivi.pris) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) return void (suivi = null);
      if (Math.abs(dx) < 10 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
      suivi.pris = true;
      suivi.x += 10 * Math.sign(dx); // la bande part sous le doigt, sans rattraper les premiers pixels
      suivi.base = el && !reduit() ? monter(el).x0 : 0;
    }
    const doux = e.clientX - suivi.x;
    suivi.traces = suivi.traces.filter(p => e.timeStamp - p[0] < 90).concat([[e.timeStamp, doux]]);
    // rien de ce côté : la bande résiste
    const x = suivi.base + doux;
    suivi.dx = !x || fleche(x < 0 ? 1 : -1) ? x : x / 4;
    if (!el || reduit()) return;
    if (!bande || bande.el !== el) monter(el); // l'écran a été redessiné sous le doigt
    suivi.dx = Math.max(-bande.L, Math.min(bande.L, suivi.dx));
    couper(el, 60000); // jusqu'à ce que le doigt se lève
    tirer(suivi.dx);
  });
  function lacher(e, annule) {
    const s = suivi;
    if (!s || e.pointerId !== s.id) return;
    suivi = null;
    if (!s.pris) return;
    const el = laGrille(),
      b = fleche(s.dx < 0 ? 1 : -1),
      [d0, x0] = s.traces[0] || [e.timeStamp, 0],
      // la vitesse au lâcher : celle des 90 dernières millisecondes, dans le sens du geste
      v = ((e.clientX - s.x - x0) * Math.sign(s.dx)) / Math.max(16, e.timeStamp - d0),
      assez = v > -0.2 && (Math.abs(s.dx) > Math.min(90, innerWidth / 4) || (v > 0.3 && Math.abs(s.dx) > 16));
    const revenir = () => {
      const b1 = bande;
      if (!b1 || !b1.el.style.transform) return;
      const h = hauteurA(b1, s.dx) - b1.h;
      couper(b1.el, 780);
      b1.el.style.transform = b1.el.style.marginBottom = '';
      b1.trains = [b1.el, ...b1.copies.map(c => c.n)].map(n => {
        n.style.transform = 'none';
        return anime(n, [decale(s.dx), decale(0)], 320, { easing: 'cubic-bezier(0.36, 0.5, 0.36, 1)' });
      });
      b1.el.style.transform = '';
      if (Math.abs(h) > 1)
        b1.trains.push(anime(b1.el, [{ marginBottom: b1.bas + h + 'px' }, { marginBottom: b1.bas + 'px' }], 320));
      b1.trains[0].finished.then(
        () => {
          if (bande !== b1) return;
          enlever();
          preparer();
        },
        () => 0
      );
    };
    if (el) couper(el, 900);
    if (annule || !b || !assez) return revenir();
    doigt = { v: Math.max(0, v), t: performance.now() };
    const tenue = bande;
    b.click();
    // l'écran n'a pas changé (déjà au bout) : la bande revient
    setTimeout(() => tenue && bande === tenue && revenir(), 500);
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
    const finir = () => ((affichee = (colonnes(zone) || {}).nom || ''), preparer(), fait);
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
    voisines: f => dessinent.push(f),
    preparer,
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
