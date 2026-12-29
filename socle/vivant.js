/* Socle /RAM — socle/vivant.js : ce qui rend /Dojo et /Pista vivantes (28/12/2026, les 65 animations choisies par Baptiste).
   Ici, les neuf gestes communs et le guet ; ceux d'une appli sont dans dojo/vivant.js et pista/vivant.js (outils : effets.js).
   Les écrans n'en savent rien : on lit la page avant le dessin, on la relit après, et ce qui a changé s'anime.
     Vivant.suivre(nom, { avant(racine) → note, apres(racine, note, o) })   o : { meme, nouvel, premiere, vue }
     Vivant.tenir(nom, duree, jouer(racine, écoulé))   un dessin qui tombe pendant un mouvement le reprend où il en est
     Vivant.balayer({ sel, droite, gauche })   une ligne qui glisse sous le doigt et montre son action
   Trois règles : le toucher répond tout de suite, rien ne retient jamais ; un petit geste dure moins d'une demi-seconde, une
   réussite une seconde ; « Réduire les animations » coupe tout. Une entrée se joue une seule fois par visite. */
(function () {
  'use strict';
  const S = window.Socle,
    doc = document,
    fx = S.fx,
    T = S.transitions,
    { an, trace, pop, poser, rect, vu, reduit, REBOND, CHUTE } = fx,
    P = S.picto,
    $$ = (sel, el = doc) => [...el.querySelectorAll(sel)];
  const tel = matchMedia('(max-width: 767px)');
  const image = nom => S.adresse(`buvette/ko/${nom}.webp`);
  const essayer = f => {
    try {
      return f();
    } catch (e) {
      console.error(e); // un mouvement raté ne gêne jamais l'écran
    }
  };

  /* ---------- le guet : avant et après chaque dessin ---------- */
  const guets = new Map(),
    encours = new Map(),
    visites = new Set();
  const PAGE = '.dj-page, .pi-page';
  function tenir(nom, duree, jouer) {
    if (reduit()) return;
    encours.set(nom, { t: performance.now(), duree, jouer });
    const r = doc.querySelector(PAGE);
    if (r) jouer(r.closest('.dj, .pi') || r, 0);
  }
  const base = S.avantDessin;
  S.avantDessin = (racine, vue) => {
    const page = racine.querySelector(PAGE),
      attente = !page || !page.childElementCount || !!page.querySelector('.squelette'),
      notes = new Map();
    if (!attente && !reduit())
      guets.forEach(
        (g, nom) =>
          g.avant &&
          notes.set(
            nom,
            essayer(() => g.avant(racine))
          )
      );
    const finir = base(racine, vue);
    return (v, o = {}) => {
      finir(v, o);
      if (!page || page.querySelector('.squelette') || reduit()) return;
      const nouvel = !!o.nouvel || attente,
        meme = !nouvel && v === vue,
        cle = v + location.hash,
        premiere = !visites.has(cle);
      visites.add(cle);
      if (!meme) encours.clear();
      else
        encours.forEach((x, nom) => {
          const dt = performance.now() - x.t;
          if (dt < x.duree) essayer(() => x.jouer(racine, dt));
          else encours.delete(nom);
        });
      // une page balayée au doigt est déjà affichée : elle ne rejoue pas son entrée
      const p = { meme, nouvel, premiere: premiere && !o.glisse, vue: v };
      guets.forEach((g, nom) => essayer(() => g.apres(racine, notes.get(nom), p)));
    };
  };
  /* chacun joue quand il arrive à l'écran : tout de suite, ou en descendant dans la page */
  let guet = null;
  const enHauteur = x => {
    const r = rect(x);
    return r.height > 0 && r.bottom > 0 && r.top < innerHeight;
  };
  function enVue(l, jouer) {
    const ici = l.filter(enHauteur);
    ici.slice(0, 40).forEach(jouer);
    if (!guet) {
      guet = new IntersectionObserver(v =>
        v
          .filter(x => x.isIntersecting)
          .forEach((x, i) => {
            guet.unobserve(x.target);
            const j = guet.jeux.get(x.target);
            if (j) j(x.target, i);
          })
      );
      guet.jeux = new WeakMap();
    }
    l.filter(e => !ici.includes(e)).forEach(e => (guet.jeux.set(e, jouer), guet.observe(e)));
  }

  /* ---------- un moment à fêter : Kō, un mot, et l'on passe d'un toucher ---------- */
  function feter(nom, titre, detail = '', duree = 1700) {
    if (reduit() || doc.hidden) return;
    const el = poser(
      `<div class="fx-fete" data-passe><img src="${image(nom)}" alt="" width="256" height="256"><b></b><span></span></div>`,
      '',
      duree
    );
    el.querySelector('b').textContent = titre;
    el.querySelector('span').textContent = detail;
    an(el, [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.84 }, { opacity: 0 }], duree, {
      e: 'linear',
      f: 'both'
    });
    an(el.firstChild, [{ transform: 'translateY(90px) scale(0.5)' }, { transform: 'none' }], 560, { e: REBOND });
    an(
      el.children[1],
      [
        { transform: 'translateY(30px)', opacity: 0 },
        { transform: 'none', opacity: 1 }
      ],
      380,
      {
        d: 200
      }
    );
    an(el.children[2], [{ opacity: 0 }, { opacity: 1 }], 300, { d: 320 });
    setTimeout(() => el.isConnected && fx.eclats(el.firstChild, 22, 150), 300);
  }
  /* un coup de tampon, posé un instant à l'endroit de ce qui vient de changer */
  function tamponner(mot, ou, { duree = 1000, d = 0, penche = -7 } = {}) {
    if (reduit() || !vu(ou)) return;
    const c = fx.centre(ou),
      el = poser('<b class="fx-tampon"></b>', `left:${c.x}px;top:${c.y}px`, duree + d);
    el.textContent = mot;
    const place = k => `translate(-50%, -50%) rotate(${penche}deg) scale(${k})`;
    an(
      el,
      [
        { transform: place(2.4), opacity: 0, easing: CHUTE },
        { transform: place(0.92), opacity: 1, offset: 0.18, easing: 'ease-out' },
        { transform: place(1), opacity: 1, offset: 0.26 },
        { transform: place(1), opacity: 1, offset: 0.8 },
        { transform: place(1), opacity: 0 }
      ],
      duree,
      { d, e: 'linear', f: 'both' }
    );
  }

  /* ---------- une ligne balayée au doigt ----------
     droite, gauche : l => null ou { mot, picto, sorte (reussi, danger, info), faire() }. Le défilement vertical reste au navigateur
     (touch-action dans vivant.css) ; data-balaye dit les sens où la ligne a une action : dans les autres, c'est la page qui glisse (pages-glissees.js). */
  const lignes = [];
  let b = null,
    avale = 0;
  const SEUIL = 72;
  const morceaux = l => [...l.children].filter(e => !e.matches('.balaye'));
  function montrer(dx) {
    const cote = dx > 0 ? 'droite' : 'gauche',
      a = b.actions[cote];
    if (b.cote !== cote) {
      if (b.sous) b.sous.remove();
      b.cote = cote;
      b.sous = null;
      if (a) {
        b.sous = doc.createElement('span');
        b.sous.className = 'balaye';
        b.sous.dataset.cote = cote;
        b.sous.dataset.sorte = a.sorte || 'info';
        b.sous.innerHTML = `${P(a.picto)}<b></b>`;
        b.sous.lastChild.textContent = a.mot;
        b.l.append(b.sous);
      }
    }
    const x = a ? Math.sign(dx) * Math.min(Math.abs(dx), 132) : dx / 6,
      pret = !!a && Math.abs(dx) >= SEUIL;
    b.x = x;
    morceaux(b.l).forEach(e => (e.style.transform = `translateX(${x}px)`));
    if (!b.sous) return;
    b.sous.style.width = Math.abs(x) + 'px';
    if (pret !== b.pret) {
      b.sous.toggleAttribute('data-pret', pret);
      if (pret) an(b.sous.firstChild, [{ transform: 'scale(0.6)' }, { transform: 'none' }], 260, { e: REBOND });
    }
    b.pret = pret;
  }
  const sens = (l, r) => ['droite', 'gauche'].filter(s => r[s] && r[s](l)).join(' ');
  doc.addEventListener('pointerdown', e => {
    if (!e.isPrimary && b) return lacher(true);
    if (e.pointerType !== 'touch' || !e.isPrimary || e.clientX < 24 || e.clientX > innerWidth - 24) return;
    for (const r of lignes) {
      const l = e.target.closest(r.sel);
      if (!l) continue;
      const actions = { droite: r.droite && r.droite(l), gauche: r.gauche && r.gauche(l) };
      if (actions.droite || actions.gauche) b = { r, id: e.pointerId, l, actions, x0: e.clientX, y0: e.clientY, x: 0 };
      return;
    }
  });
  doc.addEventListener('pointermove', e => {
    if (!b || e.pointerId !== b.id) return;
    const dx = e.clientX - b.x0,
      dy = e.clientY - b.y0;
    if (!b.pris) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) return void (b = null);
      if (Math.abs(dx) < 10 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
      if (!b.actions[dx > 0 ? 'droite' : 'gauche']) return void (b = null);
      b.pris = true;
      b.l.setAttribute('data-balaye', 'glisse');
    }
    montrer(dx);
  });
  function lacher(coupe) {
    if (!b) return;
    const g = b,
      a = g.actions[g.cote];
    b = null;
    if (!g.pris) return;
    avale = performance.now();
    const oui = !coupe && g.pret && a,
      ranger = () => {
        morceaux(g.l).forEach(e => (e.style.transform = ''));
        g.l.setAttribute('data-balaye', sens(g.l, g.r));
        if (!g.sous) return;
        const s = g.sous;
        if (reduit()) return s.remove();
        an(s, [{ width: Math.abs(g.x) + 'px' }, { width: 0 }], 240, { f: 'both' }).finished.then(
          () => s.remove(),
          () => s.remove()
        );
      };
    morceaux(g.l).forEach(e => an(e, [{ transform: `translateX(${g.x}px)` }, { transform: 'none' }], 240));
    ranger();
    if (oui) a.faire();
  }
  doc.addEventListener('pointerup', e => b && e.pointerId === b.id && lacher(false));
  doc.addEventListener('pointercancel', e => b && e.pointerId === b.id && lacher(true));
  doc.addEventListener(
    'click',
    e => {
      if (!e.isTrusted || performance.now() - avale > 400) return;
      avale = 0; // le toucher qui finit un balayage n'ouvre rien
      e.preventDefault();
      e.stopPropagation();
    },
    true
  );
  const balayer = r => lignes.push(r);
  const marquerLignes = racine =>
    lignes.forEach(r =>
      $$(r.sel, racine).forEach(l => l.dataset.balaye === 'glisse' || l.setAttribute('data-balaye', sens(l, r)))
    );

  /* ---------- 57. tirer pour actualiser ---------- */
  let actualiser = null,
    tire = null;
  const LOIN = 72;
  const libre = e =>
    actualiser &&
    tel.matches &&
    scrollY <= 0 &&
    e.touches.length === 1 &&
    !doc.querySelector('dialog[open], .squelette') &&
    (!window.visualViewport || visualViewport.scale < 1.02) &&
    e.target.closest(PAGE + ', .entete') &&
    !e.target.closest(
      '[data-glisse], [data-balaye="glisse"], .repertoire__alphabet, input, textarea, .discussion__fil'
    );
  doc.addEventListener(
    'touchstart',
    e => {
      if (!tire && libre(e)) tire = { x: e.touches[0].clientX, y: e.touches[0].clientY, d: 0 };
      else if (tire && !tire.va) finTirer(false);
    },
    { passive: true }
  );
  doc.addEventListener(
    'touchmove',
    e => {
      if (!tire || tire.va) return;
      const dx = Math.abs(e.touches[0].clientX - tire.x),
        dy = e.touches[0].clientY - tire.y;
      if (!tire.pris) {
        if (dy < 0 || (dx > 10 && dx > dy)) return void (tire = null);
        if (dy < 14) return;
        if (scrollY > 0) return void (tire = null);
        tire.pris = true;
        tire.balle = doc.createElement('span');
        tire.balle.className = 'balle-tiree';
        tire.balle.setAttribute('aria-hidden', 'true');
        tire.balle.innerHTML = BALLE;
        tire.roule = 0.5;
        tire.balle.style.top = `${solDe()}px`;
        doc.body.append(tire.balle);
      }
      tire.d = Math.max(0, Math.min(120, (dy - 14) * 0.55));
      suivreBalle(tire.d);
    },
    { passive: true }
  );
  const pageLibre = () => {
    const p = doc.querySelector(PAGE); // une page qui porte un élément fixe ne se déplace pas : lui sauterait
    return p && !p.querySelector('.dj-flottant, .di-composer') ? p : null;
  };
  /* la balle : sa couture est une seule courbe fermée posée sur une sphère ; elle passe derrière quand la balle roule */
  const BALLE =
      '<i></i><svg viewBox="-54 -54 108 108"><circle class="balle-tiree__feutre" r="48"/><path class="balle-tiree__bord"/><path class="balle-tiree__fil"/><circle class="balle-tiree__tour" r="48"/></svg>',
    COUTURE = Array.from({ length: 97 }, (_, i) => {
      const t = (i / 48) * Math.PI;
      return [
        0.72 * Math.cos(t) + 0.28 * Math.cos(3 * t),
        0.72 * Math.sin(t) - 0.28 * Math.sin(3 * t),
        0.898 * Math.sin(2 * t)
      ];
    });
  function rouler(balle, tour) {
    const cx = Math.cos(tour),
      sx = Math.sin(tour);
    let d = '',
      leve = true;
    for (const [x, y, z] of COUTURE) {
      const X = x * 0.8776 - y * 0.4794, // posée un peu de travers (0,5 radian)
        Y = x * 0.4794 + y * 0.8776;
      if (Y * sx + z * cx < -0.02) {
        leve = true;
        continue;
      }
      d += `${leve ? 'M' : 'L'}${(X * 45).toFixed(1)} ${((Y * cx - z * sx) * 45).toFixed(1)}`;
      leve = false;
    }
    balle.querySelectorAll('path').forEach(p => p.setAttribute('d', d));
  }
  /* le sol : le haut du contenu, sous l'en-tête, qui lui ne bouge pas ; la balle vit dans l'espace qui s'ouvre */
  function solDe() {
    const p = doc.querySelector(PAGE),
      tete = p && p.querySelector('.entete'),
      bas = tete ? tete.getBoundingClientRect().bottom : 0,
      suite = p && [...p.children].map(x => x.getBoundingClientRect()).find(x => x.height && x.top >= bas - 1);
    return Math.max(0, suite ? suite.top - 6 : bas);
  }
  /* d : la page est descendue de d ; h : la balle est à h au-dessus d'elle ; e : elle s'écrase */
  function poserBalle(balle, d, h, e) {
    balle.style.transform = `translate(-50%, ${d}px)`;
    balle.lastChild.style.transform = `translateY(${-h}px) scale(${1 + e}, ${1 - e})`;
    balle.style.opacity = Math.min(1, d / 50);
    balle.firstChild.style.transform = `scale(${1 - h / 60})`;
    balle.firstChild.style.opacity = d < 20 ? 0 : 0.26 * (1 - h / 46);
  }
  function suivreBalle(d) {
    poserBalle(tire.balle, d, 0, 0);
    rouler(tire.balle, (tire.roule = 0.5 + d / 21));
    tire.balle.toggleAttribute('data-pret', d >= LOIN * 0.55 + 12);
    const p = pageLibre();
    if (p && !reduit()) p.style.transform = d ? `translateY(${d}px)` : '';
  }
  async function finTirer(va) {
    const t = tire,
      page = pageLibre();
    if (!t.pris) return void (tire = null);
    t.va = true;
    const pose = 72;
    if (va) {
      // elle rebondit sur la page tant que la réponse n'est pas là, en roulant un tour toutes les 1,6 s
      const debut = performance.now(),
        bond = 540;
      let image = 0;
      const sauter = quand => {
        const dt = Math.max(0, quand - debut),
          u = (Math.max(0, dt - 160) % bond) / bond,
          bord = dt < 160 ? 1 : Math.min(u, 1 - u),
          d = t.d + (pose - t.d) * Math.min(1, dt / 160);
        poserBalle(t.balle, d, 128 * u * (1 - u), bord < 0.09 ? 0.16 * (1 - bord / 0.09) : 0);
        rouler(t.balle, t.roule + dt / 260);
        if (page) page.style.transform = `translateY(${d}px)`;
        image = requestAnimationFrame(sauter);
      };
      if (reduit()) poserBalle(t.balle, pose, 0, 0);
      else image = requestAnimationFrame(sauter);
      const attend = ms => new Promise(ok => setTimeout(ok, ms));
      await Promise.all([
        Promise.race([Promise.resolve().then(actualiser), attend(8000)]).catch(() => {}),
        attend(reduit() ? 0 : 1240)
      ]);
      cancelAnimationFrame(image);
      poserBalle(t.balle, pose, 0, 0);
      t.d = pose;
    }
    const p = pageLibre();
    if (page) page.style.transform = '';
    if (p) {
      p.style.transform = '';
      an(p, [{ transform: `translateY(${t.d}px)` }, { transform: 'none' }], 280);
    }
    const range = () => t.balle.remove(),
      x = an(
        t.balle,
        [{ transform: `translate(-50%, ${t.d}px)` }, { transform: 'translate(-50%, 0)', opacity: 0 }],
        280,
        {
          e: 'ease-in',
          f: 'both'
        }
      );
    if (x) x.finished.then(range, range);
    else range();
    tire = null;
  }
  ['touchend', 'touchcancel'].forEach(n =>
    doc.addEventListener(
      n,
      () => tire && !tire.va && finTirer(n === 'touchend' && !!tire.pris && tire.balle.hasAttribute('data-pret')),
      { passive: true }
    )
  );

  /* ---------- 58. annuler : l'anneau du temps qui reste ---------- */
  doc.addEventListener('message-pose', e => {
    const { el, duree, annuler } = e.detail,
      bouton = el.querySelector('.message__action');
    if (!bouton || !annuler || !duree || reduit()) return;
    bouton.insertAdjacentHTML(
      'beforeend',
      '<svg class="anneau" aria-hidden="true"><rect pathLength="100"></rect></svg>'
    );
    const x = an(
      bouton.lastElementChild.firstChild,
      [
        { strokeDasharray: '100 100', strokeDashoffset: 0 },
        { strokeDasharray: '100 100', strokeDashoffset: 100 }
      ],
      duree,
      { e: 'linear', f: 'both' }
    );
    el.onpointerenter = () => x.pause();
    el.onpointerleave = () => x.playState === 'paused' && x.play();
  });

  /* ---------- 59. la cloche sonne ---------- */
  const cloche = r => r.querySelector('.entete [data-a="notifications"]'),
    nCloche = r => {
      const c = cloche(r),
        n = c && c.querySelector('.nombre');
      return c ? parseInt((n || {}).textContent, 10) || 0 : null;
    };
  guets.set('cloche', {
    avant: nCloche,
    apres: (r, a) => {
      const n = nCloche(r);
      if (a == null || n == null || n <= a) return;
      tenir('cloche', 820, (z, dt) => {
        const c = cloche(z);
        if (!c) return;
        an(
          c.querySelector('.picto'),
          [0, 22, -18, 13, -8, 4, 0].map(x => ({ transform: `rotate(${x}deg)`, transformOrigin: '50% 0' })),
          820,
          { d: -dt, e: 'ease-in-out' }
        );
        pop(c.querySelector('.nombre'), -dt);
      });
    }
  });

  /* ---------- 60. « Nouveau » s'ouvre en éventail ---------- */
  doc.addEventListener('click', e => {
    const bt = e.target.closest('[data-a="nouveau"], [data-a="nouveauTournoi"], [data-a="plusTournoi"]');
    if (!bt || reduit()) return;
    const de = fx.centre(bt),
      plus = bt.querySelector('.picto');
    if (plus) an(plus, [{ transform: 'none' }, { transform: 'rotate(135deg)' }], 320, { e: REBOND });
    requestAnimationFrame(() => {
      const d = doc.querySelector('dialog.panneau[open]');
      if (!d) return;
      $$('.panneau__corps .liste > *, .panneau__corps .pi-modeles > *', d)
        .slice(0, 8)
        .forEach((l, i) => {
          const c = fx.centre(l);
          an(
            l,
            [
              {
                transform: `translate(${(de.x - c.x) * 0.25}px, ${36 + i * 14}px) scale(0.6)`,
                transformOrigin: de.x > c.x ? '100% 100%' : '0 100%',
                opacity: 0
              },
              { transform: 'none', opacity: 1 }
            ],
            360,
            { d: 60 + i * 50, e: REBOND }
          );
        });
    });
  });

  /* ---------- 61. l'en-tête se resserre ---------- */
  let serre = false;
  function resserrer() {
    if (!tel.matches && !serre) return;
    const y = scrollY,
      non = !tel.matches || y < 12,
      haut = doc.documentElement.scrollHeight - innerHeight;
    const v = non ? false : serre || (y > 56 && haut > 140);
    if (v === serre) return;
    serre = v;
    $$('.dj-entete, .pi-entete').forEach(e => e.toggleAttribute('data-serre', v));
  }
  addEventListener('scroll', resserrer, { passive: true });
  tel.addEventListener('change', resserrer);

  /* ---------- 62. le menu se déplie ---------- */
  doc.addEventListener('click', e => {
    if (!e.target.closest('[data-a="replierMenu"]')) return;
    setTimeout(() => {
      const m = doc.querySelector('.laterale');
      if (!m || m.hasAttribute('data-repliee')) return;
      $$('.lien-menu__nom, .laterale__logo > :not([data-logo]), .laterale__nouveau span', m).forEach((n, i) =>
        an(n, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 -10% 0 0)' }], 300, { d: 40 + i * 28 })
      );
      $$('.lien-menu > .picto', m).forEach((p, i) =>
        an(p, [{ transform: 'scale(0.8)' }, { transform: 'none' }], 300, { d: 40 + i * 28, e: REBOND })
      );
    });
  });

  /* ---------- 63. la recherche surligne ---------- */
  const plat = t =>
    [...t]
      .map(c => c.normalize('NFD').replace(/[\u0300-\u036f]/g, '')[0] || c)
      .join('')
      .toLowerCase();
  let surlignes = new Set();
  function surligner() {
    const champ = $$('input[type="search"]').find(x => x.value.trim().length > 0 && x.offsetWidth);
    if (!champ) return void surlignes.clear();
    const q = plat(champ.value.trim()),
      zone = champ.closest('dialog') || doc.querySelector(PAGE);
    if (!zone) return;
    const vus = new Set();
    let i = 0;
    $$('.ligne__titre, .pi-paire__tete > .t-corps-fort, .repertoire__nom', zone)
      .slice(0, 120)
      .forEach(t => {
        if (t.childElementCount) return;
        const texte = t.textContent,
          k = plat(texte).indexOf(q);
        if (k < 0 || !q) return;
        const m = doc.createElement('mark');
        m.className = 'feutre';
        m.textContent = texte.slice(k, k + q.length);
        t.replaceChildren(texte.slice(0, k), m, texte.slice(k + q.length));
        vus.add(texte);
        if (!surlignes.has(texte) && enHauteur(m))
          an(m, [{ backgroundSize: '0% 100%' }, { backgroundSize: '100% 100%' }], 300, { d: Math.min(i++, 8) * 60 });
      });
    surlignes = vus;
  }
  doc.addEventListener('input', e => e.target.matches('input[type="search"]') && setTimeout(surligner));
  guets.set('feutre', { apres: surligner });

  /* ---------- 64. sans réseau, puis de retour ---------- */
  guets.set('reseau', {
    avant: r => {
      const x = r.querySelector('[data-reseau]');
      return { r: x ? rect(x) : null };
    },
    apres: (r, a, o) => {
      if (!a || !o.meme) return;
      const x = r.querySelector('[data-reseau]');
      if (x && !a.r)
        tenir('reseau', 320, (z, dt) =>
          an(
            z.querySelector('[data-reseau]'),
            [
              { transform: 'translateY(-24px)', opacity: 0 },
              { transform: 'none', opacity: 1 }
            ],
            320,
            { d: -dt }
          )
        );
      if (x || !a.r || !vu(a.r)) return;
      const el = poser(
        `<div class="fx-retour">${P('cocher')}<b>De retour</b></div>`,
        `left:${a.r.left}px;top:${Math.max(8, a.r.top)}px;width:${a.r.width}px`,
        1500
      );
      trace(el, 280, 60);
      an(
        el,
        [
          { transform: 'none', opacity: 1 },
          { transform: 'translateY(-60px)', opacity: 0 }
        ],
        260,
        {
          d: 1200,
          e: 'ease-in',
          f: 'both'
        }
      );
    }
  });

  /* ---------- 65. Kō se balance quand la page est vide ---------- */
  const depuis = new Map();
  guets.set('ko', {
    apres: (r, a, o) => {
      const l = $$('.etat .ko', r);
      if (!l.length) return void depuis.delete(o.vue);
      if (!depuis.has(o.vue)) depuis.set(o.vue, performance.now());
      const dt = performance.now() - depuis.get(o.vue);
      if (dt > 9600) return; // quelques balancements, puis il se repose
      l.forEach(k =>
        an(
          k,
          [0, -5, 0, 5, 0].map((x, i) => ({
            transform: `translateY(${i % 2 ? -3 : 0}px) rotate(${x}deg)`,
            transformOrigin: '50% 100%'
          })),
          2400,
          { d: -dt, n: 4, e: 'ease-in-out' }
        )
      );
    }
  });
  guets.set('lignes', { apres: marquerLignes });

  S.vivant = {
    suivre: (nom, g) => guets.set(nom, g),
    actualiser: f => (actualiser = f),
    tenir,
    enVue,
    enHauteur,
    feter,
    tamponner,
    balayer,
    image,
    essayer,
    $$,
    rouler: T.rouler
  };
})();
