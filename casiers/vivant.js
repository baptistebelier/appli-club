/* /Vestiaire — casiers/vivant.js : quand et où l'appli bouge (28/12/2026, les 44 animations choisies par Baptiste).
   Les écrans n'en savent rien : on lit la page avant le dessin, on la relit après, et ce qui a changé s'anime (outils : effets.js).
   Trois règles. Le toucher répond tout de suite, une animation ne retient jamais rien. Petit geste : moins d'une demi-seconde ;
   réussite : une seconde ; plein écran : rare, et un toucher la passe. « Réduire les animations » : rien ne bouge.
   Une page qu'on balaye au doigt est déjà affichée : elle ne rejoue pas son entrée (elle clignoterait). */
(function () {
  const VE = window.VE,
    { D, A, V, P, esc, fx } = VE,
    T = window.Socle.transitions,
    { an, plusTard, poser, eclats, pluie, trace, pop, saut, monter, compter, voler, rect, centre, vu, reduit } = fx,
    { VIF, REBOND, CHUTE } = fx,
    $ = id => document.getElementById(id),
    $$ = (sel, el = $('ve-page')) => [...el.querySelectorAll(sel)];
  const nombre = t =>
    +String(t)
      .replace(/[^\d,.-]/g, '')
      .replace(',', '.') || 0;

  /* à l'écran en hauteur : une page qui arrive par le côté compte déjà */
  const enHauteur = x => {
    const r = rect(x);
    return r.height > 0 && r.bottom > 0 && r.top < innerHeight;
  };

  /* ---------- d'où vient le doigt ---------- */
  let doigt = { t: -1e9 };
  document.addEventListener(
    'pointerdown',
    e => {
      doigt = { ...doigt, x: e.clientX, y: e.clientY, t: performance.now() };
    },
    true
  );
  const recent = ms => performance.now() - doigt.t < ms;
  document.addEventListener(
    'click',
    e => {
      const b = e.target.closest?.('[data-a], a[href]');
      if (!b) return;
      const teinte = b.matches('[style*="--k"]') ? b : b.querySelector('[style*="--k"]') || b.closest('[style*="--k"]'),
        r = rect(b.closest('.ve-carte, .ve-porte, .ve-dos') || b),
        picto = b.querySelector('.ve-tuile svg, .ve-carte__picto svg, .ve-porte__dedans svg, :scope > svg');
      doigt = {
        x: e.clientX || r.left + r.width / 2,
        y: e.clientY || r.top + r.height / 2,
        t: performance.now(),
        r,
        vrai: e.isTrusted,
        dos: b.matches('.ve-dos'),
        cle: b.dataset.cle,
        pas: !!b.dataset.pas,
        k: teinte ? teinte.style.getPropertyValue('--k') : '',
        picto: picto ? picto.outerHTML : '',
        avant: champs()
      };
      presser(b);
    },
    true
  );

  /* ---------- 32, 33, 34. ce qu'on touche répond ---------- */
  function presser(b) {
    if (b.disabled) return;
    if (b.matches('.bouton--principal')) {
      const s = getComputedStyle(b).boxShadow,
        plat = { transform: 'translate(4px, 4px)', boxShadow: 'none' };
      return an(
        b,
        [
          { ...plat, offset: 0 },
          { ...plat, offset: 0.3 },
          { transform: 'none', boxShadow: s }
        ],
        320
      );
    }
    // les filtres et les onglets ont déjà une pastille qui glisse : ils ne bougent pas eux-mêmes
    if (b.matches('.bouton, .bouton-picto, .ve-pas, .ve-pastilles button, .ve-plaque, .ve-choix, .ve-moi'))
      an(b, [{ transform: 'scale(0.9)' }, { transform: 'none' }], 320, { e: REBOND });
  }
  document.addEventListener('change', e => {
    const b =
      e.target.matches?.('.interrupteur input') && e.target.parentElement.querySelector('.interrupteur__bouton');
    if (!b) return;
    an(b, [{ width: '1.5rem' }, { width: '2.25rem', offset: 0.45 }, { width: '1.5rem' }], 360);
    if (e.target.checked && !reduit())
      b.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], {
        duration: 260,
        delay: 160,
        easing: 'ease-out',
        fill: 'backwards',
        pseudoElement: '::after'
      });
  });
  /* une quantité change par un bouton : l'ancienne sort, la nouvelle entre du bon côté */
  const champs = () => $$('.plus-moins__valeur, #ve-q', document).map(i => [i, i.value]);
  addEventListener('click', () => {
    (doigt.avant || []).forEach(([i, v]) => {
      const n = i.isConnected ? i : i.id && $(i.id);
      if (!n || n.value === v || n === document.activeElement) return;
      const sens = nombre(n.value) > nombre(v) ? 1 : -1,
        r = rect(n),
        s = getComputedStyle(n);
      an(
        n,
        [
          { transform: `translateY(${sens * 60}%)`, opacity: 0 },
          { transform: 'none', opacity: 1 }
        ],
        240
      );
      if (reduit() || !vu(r)) return;
      const vieux = poser(
        `<span>${esc(v)}</span>`,
        `left:${r.left}px;top:${r.top}px;width:${r.width}px;line-height:${r.height}px;text-align:center;font:${s.font};line-height:${r.height}px;color:${s.color}`,
        220
      );
      an(
        vieux,
        [
          { transform: 'none', opacity: 1 },
          { transform: `translateY(${-sens * 60}%)`, opacity: 0 }
        ],
        200,
        { f: 'both' }
      );
    });
    doigt.avant = null;
  });

  /* ---------- lire la page ---------- */
  const casesDe = () =>
    new Map($$('.ve-carte, .ve-porte').map(el => [el.querySelector('[data-id]').dataset.id, 'fait' in el.dataset]));
  const partDuJour = () => +($$('.ve-sem__jour[data-genre="auj"]')[0]?.dataset.part ?? -1);
  const suiteDite = () => $$('.ve-fonce .ve-puce').map(p => /^(\d+) jours de suite$/.exec(p.textContent)?.[1])[0] || '';
  const badges = () =>
    new Map($$('.ve-badge').map((b, i) => [b.closest('[data-id]')?.dataset.id || 'page' + i, nombre(b.textContent)]));
  const joursDe = () => new Map($$('.ve-jour[aria-checked]').map(b => [b.dataset.cle, b.getAttribute('aria-checked')]));
  const tuiles = () =>
    $$('.ve-tuile:not(.ve-tuile--neutre)').map(t => ({
      dessin: t.innerHTML,
      k: t.style.getPropertyValue('--k')
    }));
  /* où est posé chaque bloc de l'accueil. offsetTop ignore les mouvements en cours : on compare deux mises en page. */
  const places = () => {
    const l = new Map();
    [...$('ve-page').children].forEach((b, i) => {
      l.set('bloc' + i, { el: b, y: b.offsetTop, dans: 0 });
      b.querySelectorAll('.ve-carte, .ve-porte').forEach(c =>
        l.set(c.querySelector('[data-id]').dataset.id, { el: c, y: c.offsetTop, dans: 'bloc' + i })
      );
    });
    return l;
  };
  /* un texte de plus ou de moins change la hauteur d'un bloc : ce qui est dessous glisse à sa place, il ne saute pas */
  function glisser(avant) {
    const la = places(),
      ecart = k => (avant.has(k) && la.has(k) ? avant.get(k).y - la.get(k).y : 0);
    la.forEach((x, k) => {
      const y = ecart(k) - (x.dans ? ecart(x.dans) : 0);
      if (y && Math.abs(y) < 200)
        x.el.animate([{ transform: `translateY(${y}px)` }, { transform: 'translateY(0)' }], {
          duration: 320,
          easing: VIF,
          composite: 'add' // la carte peut déjà bouger pour autre chose
        });
    });
  }
  // l'adresse a déjà changé quand on dessine : on retient l'écran qui est vraiment affiché
  let affiche = { vue: '', id: '' };
  const lire = () => ({
    ...affiche,
    places: affiche.vue === 'aujourdhui' ? places() : null,
    attente: !!$('ve-page').querySelector('.squelette') || !$('ve-page').childElementCount,
    cases: casesDe(),
    part: partDuJour(),
    suite: suiteDite(),
    badges: badges(),
    jours: joursDe(),
    tuiles: tuiles(),
    anneau: nombre($$('.ve-anneau .ve-gros')[0]?.textContent || ''),
    periode: $$('[data-periode]')[0]?.dataset.periode || ''
  });

  /* ---------- 1 à 7. cocher et décocher, sur les cartes et sur les portes ---------- */
  const autour = (carte, coche) => {
    const c = rect(carte),
      p = centre(coche);
    return `${p.x - c.left}px ${p.y - c.top}px`;
  };
  function cochee(el, i) {
    const d = i * 90;
    if (el.matches('.ve-porte')) return ouvrirPorte(el, d, true);
    const rond = el.querySelector('.ve-coche'),
      ou = autour(el, rond),
      plein = { transform: 'none', opacity: 1 };
    an(
      el.querySelector('.ve-carte__niveau'),
      [
        { ...plein, clipPath: `circle(0 at ${ou})` },
        { ...plein, clipPath: `circle(160% at ${ou})` }
      ],
      620,
      { d }
    );
    trace(rond, 260, d + 60);
    an(rond, [{ transform: 'scale(0.75)' }, { transform: 'none' }], 380, { d, e: REBOND });
    saut(el.querySelector('.ve-carte__picto svg'), 7, d + 200);
    plusTard(d + 90, () => eclats(rond, 16, 72));
    jusquAuJour(rond, d + 160);
  }
  function jusquAuJour(de, d) {
    const jour = $$('.ve-sem__jour[data-genre="auj"] > b')[0];
    if (!jour) return;
    const vol = voler(de, jour, { d, duree: 520 });
    if (vol) an(jour, [{ transform: 'scale(1.4)' }, { transform: 'none' }], 420, { d: d + 500, e: REBOND, f: 'none' });
  }
  function decochee(el) {
    if (el.matches('.ve-porte')) return claquerPorte(el);
    const ou = autour(el, el.querySelector('.ve-coche')),
      plein = { transform: 'none', opacity: 1 };
    an(
      el.querySelector('.ve-carte__niveau'),
      [
        { ...plein, clipPath: `circle(160% at ${ou})` },
        { ...plein, clipPath: `circle(0 at ${ou})` }
      ],
      360,
      { e: 'ease-in' }
    );
  }
  /* 8, 9, 10. la porte s'ouvre sur son objet, et claque quand on la referme */
  const angle = (deg, plus = {}) => ({ transform: `rotateY(${deg}deg)`, visibility: 'visible', ...plus });
  function ouvrirPorte(el, d = 0, fete = false) {
    an(el.querySelector('.ve-porte__battant'), [angle(0), angle(-112, { offset: 0.7 }), angle(-100)], 560, { d });
    const objet = el.querySelector('.ve-porte__dedans svg');
    pop(objet, d + 140, 0.3);
    trace(objet, 420, d + 180);
    if (!fete) return;
    plusTard(d + 220, () => eclats(objet, 14, 80));
    jusquAuJour(objet, d + 260);
  }
  function claquerPorte(el) {
    an(el.querySelector('.ve-porte__battant'), [angle(-100), angle(0)], 280, { e: CHUTE });
    an(
      el,
      [0, 5, -4, 2, 0].map(x => ({ transform: `translateX(${x}px)` })),
      240,
      { d: 270, e: 'linear', f: 'none' }
    );
    plusTard(280, () => eclats(el, 10, 90, ['var(--c-text-secondary)', 'var(--c-border)']));
  }
  /* 5. tout est coché : une vague passe, puis les confettis */
  function journee() {
    $$('.ve-carte').forEach((c, i) =>
      an(
        c,
        [{ transform: 'none' }, { transform: 'translateY(-10px) scale(1.03)', offset: 0.4 }, { transform: 'none' }],
        480,
        {
          d: 420 + i * 80,
          e: 'ease-in-out',
          f: 'none'
        }
      )
    );
    $$('.ve-porte[data-fait]').forEach((p, i) => {
      an(p.querySelector('.ve-porte__battant'), [angle(-100), angle(-35, { offset: 0.4 }), angle(-100)], 620, {
        d: 620 + i * 110,
        f: 'none'
      });
      saut(p.querySelector('.ve-porte__dedans svg'), 10, 760 + i * 110);
    });
    plusTard(650, () => pluie(44));
  }
  /* 6. la série s'allonge : une flamme s'allume sur son nombre */
  function flamme() {
    const p = $$('.ve-fonce .ve-puce')[0];
    if (reduit() || !vu(p)) return;
    an(p, [{ transform: 'scale(1.35)' }, { transform: 'none' }], 460, { e: REBOND });
    const c = centre(p),
      f = poser(`<span class="ve-flamme">${P('flamme')}</span>`, `left:${c.x - 20}px;top:${c.y - 34}px`, 1150);
    an(
      f,
      [
        { transform: 'scale(0.2)', opacity: 0 },
        { transform: 'scale(1.25, 1.4)', opacity: 1, offset: 0.25 },
        { transform: 'scale(0.95, 1.05) skewX(-6deg)', opacity: 1, offset: 0.45 },
        { transform: 'scale(1.05, 1) skewX(6deg)', opacity: 1, offset: 0.65 },
        { transform: 'translateY(-14px) scale(0.7)', opacity: 0 }
      ],
      1100,
      { f: 'both' }
    );
  }
  /* 3. Kō change d'humeur : il saute, sa bulle éclot, les mots arrivent un par un */
  let motDit = '';
  VE.animerKo = () => {
    const m = document.querySelector('.ve-mot');
    if (!m) return;
    const img = m.querySelector('.ve-ko'),
      bulle = m.querySelector('.ve-mot__bulle');
    img.style.visibility = '';
    const dit = img.getAttribute('src') + bulle.textContent;
    if (motDit && motDit !== dit && !reduit()) {
      saut(img, 16);
      an(
        bulle,
        [
          { transform: 'scale(0.86)', transformOrigin: 'left' },
          { transform: 'none', transformOrigin: 'left' }
        ],
        380,
        {
          e: REBOND
        }
      );
      [...bulle.children].forEach((ligne, n) => {
        const texte = ligne.textContent;
        ligne.innerHTML = texte
          .split(' ')
          .map(x => `<span style="display:inline-block">${esc(x)}</span>`)
          .join(' ');
        const mots = [...ligne.children];
        let fin = null;
        mots.forEach(
          (x, i) =>
            (fin = an(
              x,
              [
                { opacity: 0, transform: 'translateY(8px)' },
                { opacity: 1, transform: 'none' }
              ],
              200,
              {
                d: 60 + n * 120 + i * 32
              }
            ))
        );
        // le vrai texte revient : un mot long se coupe de nouveau normalement
        const rendre = () => ligne.isConnected && ligne.textContent === texte && (ligne.textContent = texte);
        if (fin) fin.finished.then(rendre, rendre);
      });
    }
    motDit = dit;
  };

  /* ---------- le même écran, redessiné ---------- */
  function meme(a) {
    let i = 0;
    if (a.places) glisser(a.places);
    $$('.ve-carte, .ve-porte').forEach(el => {
      const id = el.querySelector('[data-id]').dataset.id,
        la = 'fait' in el.dataset;
      if (!a.cases.has(id) || a.cases.get(id) === la || !vu(el)) return;
      if (la) cochee(el, i++);
      else decochee(el);
    });
    if (a.part >= 0 && a.part < 4 && partDuJour() === 4) journee();
    const suite = suiteDite();
    if (suite && +suite > +a.suite && a.cases.size) plusTard(520, flamme);
    // 16. un objectif de plus dans la pile
    badges().forEach((n, id) => {
      if (n <= (a.badges.get(id) || 0)) return;
      const b = $$('.ve-badge').find((x, j) => (x.closest('[data-id]')?.dataset.id || 'page' + j) === id);
      an(b, [{ transform: 'scale(1.6)' }, { transform: 'none' }], 460, { e: REBOND });
      eclats(b, 12, 54);
    });
    // 17. l'anneau avance : le nombre compte avec lui, et il éclate à 100 %
    const pc = $$('.ve-anneau .ve-gros')[0];
    if (pc && nombre(pc.textContent) !== a.anneau) anneau(pc, a.anneau);
    // les jours du calendrier qu'on vient de toucher
    let touches = 0;
    $$('.ve-jour[aria-checked]').forEach(b => {
      if (!a.jours.has(b.dataset.cle) || a.jours.get(b.dataset.cle) === b.getAttribute('aria-checked') || touches++ > 3)
        return;
      const on = b.getAttribute('aria-checked') === 'true';
      an(b, [{ transform: on ? 'scale(1.3)' : 'scale(0.8)' }, { transform: 'none' }], 380, { e: REBOND });
      if (on) {
        trace(b, 240);
        eclats(b, 8, 40);
      }
    });
    // 35 et 36. on règle un casier, un projet : la couleur coule, le picto se dessine
    const l = $$('.ve-tuile:not(.ve-tuile--neutre)');
    if (l.length === a.tuiles.length && /regl|neuf|nouveau/.test(a.vue))
      l.slice(0, 6).forEach((t, n) => {
        const v = a.tuiles[n],
          k = t.style.getPropertyValue('--k');
        if (v.k !== k) couler(t, v.k);
        if (v.dessin !== t.innerHTML) dessinerPicto(t);
      });
    $$('.ve-pastilles [aria-checked="true"]').forEach(b => {
      if (b.dataset.cle === doigt.cle && recent(500)) {
        trace(b, 320);
        an(b, [{ transform: 'scale(1.25)' }, { transform: 'none' }], 420, { e: REBOND });
      }
    });
    const p = $$('[data-periode]')[0]?.dataset.periode || '';
    if (p !== a.periode) vie();
  }
  function couler(t, vieux) {
    const c = getComputedStyle(t).backgroundColor,
      etape = y => ({
        backgroundColor: vieux || 'transparent',
        backgroundImage: `linear-gradient(${c}, ${c})`,
        backgroundRepeat: 'no-repeat',
        backgroundSize: `100% ${y}%`
      });
    an(t, [etape(0), etape(100)], 560, { e: 'cubic-bezier(0.5, 0, 0.3, 1)' });
  }
  function dessinerPicto(t) {
    pop(t, 0, 0.7);
    trace(t, 480);
  }
  function anneau(pc, de) {
    const n = nombre(pc.textContent),
      ecrire = x => `${x} %`;
    compter(pc, de, n, 700, ecrire);
    if (n < 100) return;
    an($$('.ve-anneau > svg')[0], [{ transform: 'none' }, { transform: 'scale(1.1)' }, { transform: 'none' }], 420, {
      d: 720,
      f: 'none'
    });
    plusTard(740, () => eclats(pc, 28, 130));
  }

  /* ---------- 22 à 25. ce qui se construit sous les yeux ---------- */
  /* chacun joue une fois, quand il arrive à l'écran : tout de suite, ou en descendant dans la page */
  let guet = null;
  function enVue(l, jouer) {
    const ici = l.filter(enHauteur);
    ici.slice(0, 24).forEach(jouer);
    const g = guet;
    l.filter(e => !ici.includes(e)).forEach(e => g.observe(e) || g.jeux.set(e, jouer));
  }
  function guetter() {
    if (guet) guet.disconnect();
    guet = new IntersectionObserver(l =>
      l
        .filter(x => x.isIntersecting)
        .forEach((x, i) => {
          guet.unobserve(x.target);
          const jouer = guet.jeux.get(x.target);
          if (jouer) jouer(x.target, i);
        })
    );
    guet.jeux = new WeakMap();
  }
  function vie() {
    if (reduit()) return;
    guetter();
    enVue($$('.ve-barres i, .ve-jauge > span, .ve-rail > i'), (e, i) => {
      const barre = !!e.closest('.ve-barres'),
        o = { transformOrigin: barre ? 'bottom' : 'left' };
      an(
        e,
        [
          { transform: barre ? 'scaleY(0)' : 'scaleX(0)', ...o },
          { transform: 'none', ...o }
        ],
        barre ? 560 : 620,
        {
          d: 60 + i * 45,
          e: barre ? REBOND : VIF
        }
      );
    });
    $$('.ve-enorme, .ve-chiffres b').forEach(
      b => /^\d{1,6}$/.test(b.textContent) && compter(b, 0, +b.textContent, 800)
    );
    // le mois s'allume en diagonale
    $$('.ve-mois').forEach(m =>
      [...m.children].slice(7).forEach((e, i) => {
        if (e.getAttribute('aria-checked') === 'true' || e.querySelector('i'))
          an(e, [{ transform: 'scale(0.4)' }, { transform: 'scale(1.18)', offset: 0.55 }, { transform: 'none' }], 420, {
            d: 60 + ((i % 7) + Math.floor(i / 7)) * 45
          });
      })
    );
    $$('.ve-an__mois').forEach((m, i) =>
      an(m, [{ transform: 'scale(0.86)' }, { transform: 'none' }], 380, { d: i * 35, e: REBOND })
    );
    // la chaîne : une ligne relie les jours de suite, maillon par maillon
    $$('.ve-sem').forEach((s, n) => {
      const jours = [...s.querySelectorAll('.ve-jour')];
      if (n > 6 || !jours.length || !enHauteur(s)) return;
      let debut = -1;
      jours.concat(null).forEach((b, i) => {
        const on = b && b.getAttribute('aria-checked') === 'true';
        if (on)
          an(b, [{ transform: 'scale(0.5)' }, { transform: 'none' }], 360, { d: 60 + n * 50 + i * 80, e: REBOND });
        if (on && debut < 0) debut = i;
        if (!on && debut >= 0) {
          if (i - debut > 1) maillons(s, jours[debut], jours[i - 1], 60 + n * 50 + debut * 80, (i - debut) * 80);
          debut = -1;
        }
      });
    });
    // un trophée gagné se retourne
    enVue($$('.ve-plaque[data-gagne] b'), (b, i) =>
      an(
        b,
        [{ transform: 'perspective(30rem) rotateY(-180deg) scale(0.8)' }, { transform: 'perspective(30rem)' }],
        620,
        {
          d: 60 + i * 70
        }
      )
    );
    // 28. Kō court jusqu'où tu en es
    const course = $$('.ve-course > .ve-ko')[0];
    if (course) {
      const x = rect(course).left - rect(course.parentElement).left;
      an(course, [{ transform: `translateX(${-x}px)` }, { transform: 'none' }], 1200, { e: 'ease-in-out' });
    }
    const vide = $$('.ve-vide .ve-ko')[0];
    if (vide) saut(vide, 18, 260);
    const pc = $$('.ve-anneau .ve-gros')[0],
      arc = $$('.ve-anneau__fait')[0];
    if (arc) {
      an(arc, [{ strokeDasharray: '0 100' }, { strokeDasharray: arc.getAttribute('stroke-dasharray') }], 900);
      compter(pc, 0, nombre(pc.textContent), 800, x => `${x} %`);
    }
  }
  function maillons(s, a, b, d, duree) {
    const base = rect(s),
      x = rect(a),
      y = rect(b),
      el = document.createElement('i');
    el.className = 've-chaine';
    el.style.cssText = `left:${x.left + x.width / 2 - base.left}px;width:${y.left - x.left}px;top:${x.top + x.height / 2 - base.top}px`;
    s.append(el);
    an(el, [{ transform: 'scaleX(0)' }, { transform: 'none' }], duree, { d, e: 'linear' });
    const fin = () => el.remove();
    an(el, [{ opacity: 1 }, { opacity: 0 }], 500, { d: d + duree + 700, f: 'forwards' }).finished.then(fin, fin);
  }
  /* 23. la page du mois se tourne (au doigt, elle suit le doigt : c'est le socle qui la fait glisser) */
  T.relier('mois', {
    avant: zone => {
      const el = zone.querySelector('[data-periode][data-genre="mois"]:has(.ve-mois)');
      return el && doigt.pas && doigt.vrai && recent(900) && !el.style.transform
        ? { v: el.dataset.periode, copie: el.cloneNode(true), r: rect(el), hote: el.parentElement }
        : null;
    },
    apres: (zone, a, { calme }) => {
      const el = zone.querySelector('[data-periode][data-genre="mois"]:has(.ve-mois)');
      if (calme || !el || el.dataset.periode === a.v) return false;
      T.arreter('periode');
      el.getAnimations().forEach(x => x.cancel());
      // elle bascule derrière les bords de sa boîte, sans en sortir
      const boite = rect(el.closest('.carte') || el.parentElement);
      T.couper(el, 480);
      const loin = { transform: 'perspective(60rem) rotateX(100deg)', transformOrigin: 'top', opacity: 1 },
        pose = { transform: 'perspective(60rem)', transformOrigin: 'top', opacity: 1 };
      if (el.dataset.periode < a.v) an(el, [loin, pose], 460, { e: 'ease-out' });
      else {
        const h = T.fantome('mois', a.copie, a.r, a.hote);
        Object.assign(h.style, {
          boxShadow: 'none',
          border: 0,
          background: 'none',
          clipPath: `inset(${boite.top - a.r.top}px ${a.r.right - boite.right}px ${a.r.bottom - boite.bottom}px ${boite.left - a.r.left}px)`
        });
        a.copie.style.backfaceVisibility = 'hidden';
        const fin = () => T.effacer('mois', h);
        an(a.copie, [pose, loin], 460, { e: 'ease-in', f: 'both' }).finished.then(fin, fin);
      }
      return true;
    }
  });

  /* ---------- 11 à 14. un nouvel écran ---------- */
  const blocs = () =>
    [...$('ve-page').children].flatMap(e => {
      const g = e.querySelector(':scope > :is(.ve-cartes, .ve-portes, .ve-dossiers)');
      if (e.matches('.ve-cartes, .ve-portes, .ve-dossiers')) return [...e.children];
      return g ? [...e.children].flatMap(x => (x === g ? [...g.children] : [x])) : [e];
    });
  function cascade() {
    blocs()
      .filter(vu)
      .slice(0, 14)
      .forEach((e, i) => monter(e, i));
    const t = $('ve-entete').querySelector('.entete__titres');
    an(
      t,
      [
        { transform: 'translateX(20px)', opacity: 0 },
        { transform: 'none', opacity: 1 }
      ],
      320
    );
    an($('ve-pied').firstElementChild, [{ transform: 'translateY(6rem)' }, { transform: 'none' }], 460, {
      d: 160,
      e: REBOND
    });
  }
  /* la page glisse déjà d'un onglet à l'autre : ses blocs arrivent un peu en retard les uns sur les autres */
  const traine = sens =>
    blocs()
      .filter(enHauteur)
      .slice(0, 12)
      .forEach(
        (e, i) =>
          i && an(e, [{ transform: `translateX(${sens * Math.min(110, i * 22)}px)` }, { transform: 'none' }], 460)
      );
  /* la carte touchée grandit jusqu'à la page ; un dossier laisse sortir ses feuilles */
  function naissance() {
    const { r, k, dos, picto } = doigt;
    if (reduit() || !r || !k || !recent(900) || !vu(r)) return;
    const la = rect($('ve-page')),
      haut = Math.max(0, rect($('ve-entete')).bottom),
      el = poser(
        `<div class="ve-naissance"></div>`,
        `--k:${k};left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`,
        430
      );
    an(
      el,
      [
        { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', opacity: 1 },
        { opacity: 1, offset: 0.45 },
        {
          left: la.left + 'px',
          top: haut + 'px',
          width: la.width + 'px',
          height: innerHeight - haut + 'px',
          opacity: 0
        }
      ],
      400,
      { f: 'both' }
    );
    if (picto) {
      const c = poser(
        `<span class="ve-tuile" style="--k:${k}">${picto}</span>`,
        `left:${r.left + 12}px;top:${r.top + 12}px`,
        430
      );
      an(
        c,
        [
          { transform: 'none', opacity: 1 },
          { opacity: 1, offset: 0.6 },
          { transform: `translate(${la.left + 16 - r.left - 12}px, ${haut - r.top}px) scale(1.3)`, opacity: 0 }
        ],
        400,
        { f: 'both' }
      );
    }
    if (dos)
      [0, 1, 2].forEach(i => {
        const f = poser(
          '<i class="ve-feuille"></i>',
          `left:${r.left + 12}px;top:${r.top + 14}px;width:${r.width - 24}px;height:${r.height - 28}px`,
          640
        );
        an(
          f,
          [
            { transform: 'none', opacity: 1 },
            {
              transform: `translate(${(i - 1) * 62}px, -${64 - Math.abs(i - 1) * 14}px) rotate(${(i - 1) * 10}deg)`,
              opacity: 1,
              offset: 0.6
            },
            {
              transform: `translate(${(i - 1) * 80}px, -${50 - Math.abs(i - 1) * 14}px) rotate(${(i - 1) * 13}deg)`,
              opacity: 0
            }
          ],
          600,
          { d: i * 40, f: 'both' }
        );
      });
  }
  /* chaque picto de la barre a son geste */
  const GESTES = {
    aujourdhui: [
      { transform: 'none' },
      { transform: 'translateY(-7px) scale(0.94, 1.1)', offset: 0.45 },
      { transform: 'scale(1.1, 0.9)', offset: 0.8 },
      { transform: 'none' }
    ],
    calendrier: [{ transform: 'perspective(10rem) rotateX(180deg)' }, { transform: 'perspective(10rem)' }],
    projets: [{ transform: 'skewX(-18deg) scale(1.15)' }, { transform: 'none' }],
    bilan: [
      { transform: 'scaleY(0.1)', transformOrigin: 'bottom' },
      { transform: 'none', transformOrigin: 'bottom' }
    ],
    amis: [-16, 16, -8, 0].map(x => ({ transform: `rotate(${x}deg)` }))
  };
  const rangs = () => [...$('ve-bas').querySelectorAll('.onglet-bas')].map(x => x.getAttribute('href').slice(2));
  function gesteBarre() {
    an($('ve-bas').querySelector('.onglet-bas[aria-current] svg'), GESTES[VE.S.vue] || GESTES.aujourdhui, 480, {
      e: VE.S.vue === 'calendrier' ? VIF : REBOND
    });
  }
  function arrivee(a) {
    const memeEcran = a.vue === VE.S.vue && a.id === (VE.S.id || '');
    if (memeEcran || $('ve-page').querySelector('.squelette')) return;
    const l = rangs(),
      de = l.indexOf(a.vue),
      vers = l.indexOf(VE.S.vue);
    if (vers >= 0) gesteBarre();
    if (a.attente) return; // après un squelette, tout paraît d'un coup
    if ($('ve').classList.contains('a-glisse')) {
      // la barre touchée : la page est en route ; balayée au doigt : elle est déjà là
      const enRoute = $('ve-page')
        .getAnimations()
        .some(x => x.playState === 'running' && x.effect.getTiming().duration === 280);
      if (!enRoute) return;
      traine(vers > de ? 1 : -1);
      return vie();
    }
    cascade();
    if (/^(casier|projet|objectif)$/.test(VE.S.vue)) naissance();
    // au retour, ce qu'on vient de quitter se signale
    const quitte = a.id && $$(`[data-id="${CSS.escape(a.id)}"]`)[0];
    if (quitte && vu(quitte))
      an(quitte.closest('.ve-carte, .ve-porte') || quitte, [{ transform: 'scale(1.05)' }, { transform: 'none' }], 460, {
        d: 200,
        e: REBOND,
        f: 'none'
      });
    vie();
  }

  /* ---------- 38, 39, 21. un casier arrive ou s'en va, un projet naît ---------- */
  let connus = null,
    mode = '';
  const inventaire = () =>
    new Map([
      ...D.etat.casiers.map(c => [c.id, { nom: c.nom, c: c.c, p: c.p }]),
      ...(D.etat.projets || []).map(p => [p.id, { nom: p.nom, c: VE.couleurDe(p), p: p.p, projet: true }])
    ]);
  function arrivesEtPartis() {
    if (!D.etat || ['chargement', 'erreur'].includes(D.mode)) return;
    const la = inventaire(),
      avant = connus;
    connus = la;
    if (!avant || mode !== D.mode) return void (mode = D.mode);
    if (reduit() || !recent(8000)) return; // un autre appareil : rien à fêter ici
    const neufs = [...la.keys()].filter(k => !avant.has(k)),
      partis = [...avant.keys()].filter(k => !la.has(k));
    if (partis.length === 1) chute(avant.get(partis[0]));
    neufs.slice(0, 6).forEach((id, i) => {
      if (la.get(id).projet) return VE.S.vue === 'projet' && VE.S.id === id && !i && naitre(la.get(id));
      const x = $$(`[data-id="${CSS.escape(id)}"]`)[0],
        el = x && (x.closest('.ve-carte, .ve-porte') || x);
      if (el) atterrir(el, i * 130);
    });
  }
  const poussiere = ['var(--c-border)', 'var(--c-text-secondary)'];
  function atterrir(el, d) {
    const bas = { transformOrigin: 'bottom' };
    an(
      el,
      [
        { transform: 'translateY(-60vh)', easing: CHUTE, ...bas },
        { transform: 'translateY(6px) scale(1.06, 0.84)', offset: 0.6, ...bas },
        { transform: 'scale(0.97, 1.05)', offset: 0.8, ...bas },
        { transform: 'none', ...bas }
      ],
      720,
      { d, e: 'ease-out' }
    );
    plusTard(d + 430, () => {
      const r = rect(el);
      eclats(
        { left: r.left, top: r.bottom - 6, width: r.width, height: 4, right: r.right, bottom: r.bottom },
        14,
        110,
        poussiere
      );
    });
  }
  function chute(x) {
    const l = Math.min(innerWidth - 32, 420),
      el = poser(
        `<div class="ve-carte" data-fait style="--k:var(--k-${x.c})"><span class="ve-carte__niveau"></span><span class="ve-carte__corps"><span class="ve-carte__picto">${P(x.p)}</span><span class="ve-carte__textes"><span class="ve-carte__nom">${esc(x.nom)}</span></span></span></div>`,
        `left:${(innerWidth - l) / 2}px;top:${innerHeight * 0.3}px;width:${l}px`,
        900
      );
    an(
      el,
      [
        { transform: 'none', transformOrigin: 'left top' },
        { transform: 'rotate(14deg)', transformOrigin: 'left top', offset: 0.35 },
        { transform: `translateY(${innerHeight}px) rotate(40deg)`, transformOrigin: 'left top' }
      ],
      820,
      { d: 40, e: 'ease-in', f: 'both' }
    );
  }
  function naitre(p) {
    const x = innerWidth / 2 - 90,
      y = innerHeight * 0.38,
      cadre = poser(
        '<svg width="180" height="150" fill="none"><rect x="2" y="2" width="176" height="146" rx="16" stroke="currentColor" stroke-width="3" pathLength="100"/></svg>',
        `left:${x}px;top:${y}px`,
        900
      ),
      dos = poser(
        `<span class="ve-dos" style="--k:var(--k-${p.c})"><span class="ve-dos__onglet"></span>${P(p.p)}<span class="t-fort">${esc(p.nom)}</span></span>`,
        `left:${x}px;top:${y}px;width:180px;height:150px`,
        1400
      );
    an(
      cadre.firstElementChild,
      [
        { strokeDasharray: '100 100', strokeDashoffset: 100 },
        { strokeDasharray: '100 100', strokeDashoffset: 0 }
      ],
      460
    );
    an(cadre, [{ opacity: 1 }, { opacity: 0 }], 160, { d: 560, f: 'forwards' });
    an(
      dos,
      [
        { transform: 'perspective(40rem) rotateY(90deg) scale(0.7)', opacity: 0 },
        { transform: 'perspective(40rem)', opacity: 1, offset: 0.55 },
        { transform: 'perspective(40rem)', opacity: 1, offset: 0.8 },
        { transform: 'perspective(40rem) translateY(-3rem) scale(0.9)', opacity: 0 }
      ],
      880,
      { d: 460, f: 'both' }
    );
    trace(dos.querySelector('.picto'), 380, 700);
  }

  /* ---------- 30. la cloche sonne quand un encouragement arrive ---------- */
  let entendus = 0,
    sonnee = -1e9;
  function cloche() {
    const n = nombre($('ve-entete').querySelector('[data-a="cloche"] .nombre')?.textContent || 0),
      dt = () => performance.now() - sonnee;
    if (n > entendus) sonnee = performance.now();
    entendus = n;
    if (!n || dt() > 900) return;
    an(
      $('ve-entete').querySelector('[data-a="cloche"] svg'),
      [0, 24, -20, 14, -9, 4, 0].map(x => ({ transform: `rotate(${x}deg)`, transformOrigin: 'top' })),
      900,
      { d: -dt(), e: 'ease-in-out' }
    );
    pop($('ve-entete').querySelector('[data-a="cloche"] .nombre'), 300 - dt(), 0);
  }

  /* ---------- le dessin : avant, après ---------- */
  const dessiner = VE.dessiner;
  VE.dessiner = nouvel => {
    const a = reduit() ? null : lire();
    dessiner(nouvel);
    affiche = { vue: VE.S.vue, id: VE.S.id || '' };
    if (!a) return;
    try {
      if (nouvel) arrivee(a);
      else if (a.vue === VE.S.vue && a.id === (VE.S.id || '') && !a.attente) meme(a);
      arrivesEtPartis();
      cloche();
    } catch (e) {
      console.error(e); // un mouvement raté ne gêne jamais l'écran
    }
  };

  /* ---------- 15. le panneau repousse la page ---------- */
  const panneau = $('ve-panneau');
  let recul = null,
    etat = '';
  const suivre = () => {
    const la = !panneau.open ? '' : panneau.dataset.sortie !== undefined ? 'sort' : 'ouvert';
    if (la === etat) return;
    const avant = etat;
    etat = la;
    if (la === 'ouvert') {
      if (!avant)
        [...panneau.querySelector('.panneau__corps').children]
          .slice(0, 10)
          .forEach((e, i) => !e.matches('.panneau__pied') && monter(e, i + 1.5, 24));
      // pas sur l'accueil : on y coche, et la page qui rétrécit puis regrossit donne l'impression de sauter
      if (innerWidth >= 768 || reduit() || VE.S.vue === 'aujourdhui') return;
      const r = rect($('ve-page')),
        o = `50% ${innerHeight / 2 - r.top}px`;
      recul = an(
        $('ve-page'),
        [
          { transform: 'none', transformOrigin: o },
          { transform: 'scale(0.94)', transformOrigin: o }
        ],
        360,
        {
          f: 'both'
        }
      );
    } else if (recul) {
      const x = recul;
      recul = null;
      const fin = () => x.cancel();
      x.reverse();
      x.finished.then(fin, fin);
    }
  };
  new MutationObserver(suivre).observe(panneau, { attributes: true, attributeFilter: ['open', 'data-sortie'] });

  /* ---------- 16, 20, 27. les grands moments, plein écran ---------- */
  const moment = $('ve-moment');
  new MutationObserver(() => {
    if (!moment.open || reduit()) return;
    const n = moment.querySelector('.ve-moment__nombre'),
      ko = moment.querySelector('.ve-ko'),
      carte = moment.querySelector('.carte');
    pop(ko, n ? 520 : 0, 0.2);
    saut(ko, 16, n ? 1000 : 480);
    if (n) {
      const texte = n.textContent;
      n.innerHTML = [...texte].map(x => `<span>${esc(x)}</span>`).join('');
      [...n.children].forEach((e, i) =>
        an(
          e,
          [
            { transform: 'translateY(-70vh) rotate(-14deg)', transformOrigin: 'bottom' },
            { transform: 'scale(1.15, 0.8)', offset: 0.62, transformOrigin: 'bottom' },
            { transform: 'none', transformOrigin: 'bottom' }
          ],
          620,
          { d: 100 + i * 140, e: 'ease-in' }
        )
      );
      plusTard(100 + n.childElementCount * 140 + 700, () => (n.textContent = texte));
      return plusTard(620, () => pluie(56));
    }
    plusTard(220, () => pluie(36));
    if (/^Projet terminé/.test(moment.querySelector('h1').textContent)) tampon(ko, 760);
    // la jauge pleine se resserre et file dans la pile
    const badge = moment.querySelector('.ve-badge');
    if (!badge || !carte) return;
    an(badge, [{ transform: 'scale(0)' }, { transform: 'scale(1.5)', offset: 0.5 }, { transform: 'none' }], 460, {
      d: 1180
    });
    plusTard(340, () => {
      if (!moment.open || !vu(badge)) return;
      const c = rect(carte),
        b = centre(badge),
        l = c.width - 32,
        x = b.x - c.left - 16 - l / 2,
        y = b.y - (c.bottom - 24),
        k = getComputedStyle(badge).backgroundColor,
        j = poser(
          '<i></i>',
          `left:${c.left + 16}px;top:${c.bottom - 28}px;width:${l}px;height:8px;border-radius:4px;background:${k}`,
          860
        );
      an(
        j,
        [
          { transform: 'scaleX(0.6)', opacity: 0 },
          { transform: 'none', opacity: 1, offset: 0.25 },
          { transform: 'scale(0.2, 2)', opacity: 1, offset: 0.5 },
          { transform: `translate(${x}px, ${y}px) scale(0.08, 2.4)`, opacity: 1 }
        ],
        840,
        { e: 'ease-in-out', f: 'both' }
      );
      plusTard(850, () => moment.open && eclats(badge, 14, 60));
    });
  }).observe(moment, { attributes: true, attributeFilter: ['open'] });
  function tampon(sur, d = 0) {
    if (reduit()) return;
    plusTard(d, () => {
      if (!vu(sur)) return;
      const c = centre(sur),
        el = poser('<b class="ve-tampon">Terminé</b>', `left:${c.x}px;top:${c.y}px;translate:-50% -50%`, 1700);
      an(
        el,
        [
          { transform: 'scale(3.4) rotate(14deg)', opacity: 0, easing: CHUTE },
          { transform: 'rotate(-10deg)', opacity: 1, offset: 0.18 },
          { transform: 'rotate(-10deg)', opacity: 1, offset: 0.85 },
          { transform: 'rotate(-10deg) scale(0.96)', opacity: 0 }
        ],
        1650,
        { f: 'both' }
      );
      plusTard(300, () => {
        an(sur, [{ transform: 'scale(0.93)' }, { transform: 'none' }], 300, { e: REBOND });
        eclats(sur, 22, 140);
      });
    });
  }
  const apresGeste = (nom, faire) => {
    const f = A[nom];
    A[nom] = (d, b, e) => {
      const r = f(d, b, e);
      faire(d, b);
      return r;
    };
  };
  apresGeste('terminerProjet', d => {
    const p = V.projet(D.etat, d.id);
    // le tampon attend l'écran redessiné, et seulement si c'est enregistré
    if (p && p.fini) requestAnimationFrame(() => requestAnimationFrame(() => tampon($$('.ve-fonce')[0], 120)));
  });

  /* ---------- 18 et 19. ce qu'on vient de noter se joue, à la façon de son unité ---------- */
  VE.montrerAvance = (o, n) => {
    if (reduit() || !(n > 0)) return;
    const u = `${o.un} ${o.pl}`.toLowerCase(),
      c = VE.couleurDe(V.projetDe(D.etat, o.id)),
      livre = /page|chapitre|livre|recette/.test(u),
      mont = !livre && /kilom|\bkm|m[èe]tre|\bpas\b|sortie|course|marche|sommet/.test(u),
      dessin = livre
        ? `<span class="ve-livre">${'<i></i>'.repeat(5)}</span>`
        : mont
          ? '<svg width="232" height="132" viewBox="0 0 280 160" fill="none"><path d="M0 160L70 96 104 114 176 24 212 62 280 160Z" fill="var(--k)"/><path d="M176 24L158 47 172 43 182 53 192 42Z" fill="#fff"/><path data-chemin d="M8 154C50 134 60 108 92 116S128 86 176 24" stroke="var(--k-encre)" stroke-width="4" stroke-linecap="round" pathLength="100"/></svg>'
          : `<span class="ve-tuile">${P(o.p)}</span>`,
      el = poser(
        `<div class="ve-jeu" data-passe style="--k:var(--k-${c})">${dessin}<b>${esc(VE.ajout(n, o))}</b></div>`,
        '',
        1500
      );
    an(
      el,
      [
        { transform: 'scale(0.6)', opacity: 0 },
        { transform: 'none', opacity: 1, offset: 0.2, easing: 'linear' },
        { transform: 'none', opacity: 1, offset: 0.86 },
        { transform: 'scale(0.9)', opacity: 0 }
      ],
      1450,
      { e: VIF, f: 'both' }
    );
    if (livre)
      el.querySelectorAll('.ve-livre i').forEach((p, i) =>
        an(p, [{ transform: 'none' }, { transform: 'rotateY(-178deg)' }], 420, {
          d: 180 + i * 130,
          e: 'ease-in-out',
          f: 'both'
        })
      );
    else if (mont) {
      an(
        el.querySelector('[data-chemin]'),
        [
          { strokeDasharray: '100 100', strokeDashoffset: 100 },
          { strokeDasharray: '100 100', strokeDashoffset: 0 }
        ],
        900,
        { d: 160, e: 'linear' }
      );
      plusTard(1040, () => el.isConnected && eclats(el.querySelector('svg'), 16, 90));
    } else {
      saut(el.querySelector('.ve-tuile'), 18, 160);
      trace(el.querySelector('.ve-tuile'), 520, 160);
    }
    const b = el.querySelector('b'),
      m = /^(\D*)(\d{1,6})(\D*)$/.exec(b.textContent);
    if (m) compter(b, 0, +m[2], 850, x => m[1] + x + m[3]);
  };

  /* ---------- 26. la plaque se retourne, un reflet passe ---------- */
  apresGeste('trophee', () => {
    const p = panneau.querySelector('.ve-plaque--grande');
    if (!p) return;
    an(p, [{ transform: 'perspective(40rem) rotateY(-540deg) scale(0.6)' }, { transform: 'perspective(40rem)' }], 900, {
      d: 120
    });
    an(
      p.querySelector('i'),
      [{ transform: 'translateX(-6rem) rotate(20deg)' }, { transform: 'translateX(12rem) rotate(20deg)' }],
      560,
      { d: 960, e: 'ease-in-out' }
    );
    plusTard(960, () => panneau.open && eclats(p, 18, 120));
  });
  /* un petit trophée : le message s'annonce avec quelques confettis */
  const feter = VE.feter;
  VE.feter = () => {
    const n = Object.keys(D.etat.troph || {}).length;
    feter();
    if (Object.keys(D.etat.troph || {}).length > n && !moment.open) pluie(24);
  };

  /* ---------- 29 et 31. les amis ---------- */
  const encourager = A.encourager;
  A.encourager = async (d, b) => {
    const de = rect(b),
      ligne = b && b.closest('.ligne'),
      ami = ligne && rect(ligne.querySelector('.avatar'));
    await encourager(d, b);
    const a = (D.amis || []).find(x => x.id === d.id);
    if (!a || !a.encourage || !ami) return;
    [0, 1, 2, 3].forEach(i =>
      voler(de, ami, { html: `<span class="ve-coeur">${P('coeur')}</span>`, duree: 700, d: i * 90, haut: 40 + i * 14 })
    );
    plusTard(620, () => {
      const l = $$('[data-a="ami"]').find(x => x.dataset.id === d.id);
      saut(l && l.querySelector('.avatar'), 14);
    });
  };
  /* un ami vient d'arriver (amis.js) */
  VE.tope = () => {
    if (reduit()) return;
    const el = poser(`<div class="ve-jeu" data-passe>${VE.ko('high-five', 144)}<b>Tope là !</b></div>`, '', 1700);
    an(
      el,
      [
        { transform: 'translateY(40vh)', opacity: 0 },
        { transform: 'none', opacity: 1, offset: 0.25 },
        { transform: 'none', opacity: 1, offset: 0.85 },
        { transform: 'scale(0.9)', opacity: 0 }
      ],
      1650,
      { f: 'both' }
    );
    an(el.firstElementChild, [{ transform: 'translateX(-80vw) rotate(-20deg)' }, { transform: 'none' }], 520, {
      d: 160,
      e: REBOND
    });
    plusTard(600, () => el.isConnected && eclats(el.firstElementChild, 18, 100));
  };

  /* ---------- 37. le thème se répand depuis le doigt ---------- */
  const repandre = nom => {
    const f = A[nom];
    A[nom] = d => {
      if (reduit() || !document.startViewTransition || !recent(900)) return f(d);
      const { x, y } = doigt,
        t = document.startViewTransition(() => {
          f(d);
          VE.dessiner(false);
        }),
        loin = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      t.ready.then(
        () =>
          document.documentElement.animate(
            { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${loin}px at ${x}px ${y}px)`] },
            { duration: 520, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' }
          ),
        () => {}
      );
      // toucher ailleurs n'attend pas la fin
      const passer = () => t.skipTransition();
      document.addEventListener('pointerdown', passer, { once: true, capture: true });
      t.finished.then(() => document.removeEventListener('pointerdown', passer, true));
    };
  };
  repandre('theme');
  repandre('apparence');

  /* ---------- 40. l'humeur choisie grandit, les autres reculent ---------- */
  ['humeur', 'humeurNote'].forEach(
    nom =>
      A[nom] &&
      apresGeste(nom, d =>
        panneau.querySelectorAll('.ve-humeurs button').forEach(b => {
          const img = b.querySelector('.ve-ko');
          if (b.dataset.v !== d.v)
            an(
              img,
              [
                { transform: 'scale(0.78)', opacity: 0.5 },
                { transform: 'none', opacity: 1 }
              ],
              520
            );
          else if (b.getAttribute('aria-checked') === 'true')
            an(
              img,
              [{ transform: 'none' }, { transform: 'scale(1.4) rotate(-14deg)', offset: 0.4 }, { transform: 'none' }],
              620,
              {
                e: REBOND
              }
            );
        })
      )
  );

  /* ---------- 42 et 44. quand on ne touche à rien : un picto vit, l'écran vide fait signe ---------- */
  const VIVRE = {
    eau: [{ transform: 'translateY(-7px)' }, { transform: 'translateY(5px) scale(1.1, 0.88)' }, { transform: 'none' }],
    livre: [{ transform: 'none' }, { transform: 'scaleX(0.25)' }, { transform: 'none' }],
    sport: [{ transform: 'rotate(-32deg)' }, { transform: 'rotate(26deg)' }, { transform: 'none' }],
    lune: [{ transform: 'rotate(-18deg)' }, { transform: 'rotate(14deg)' }, { transform: 'none' }],
    '': [
      { transform: 'none' },
      { transform: 'rotate(-10deg) scale(1.1)' },
      { transform: 'rotate(8deg) scale(1.1)' },
      { transform: 'none' }
    ]
  };
  const quel = svg => {
    const d = svg.querySelector('path')?.getAttribute('d');
    return Object.keys(VIVRE).find(k => k && window.SoclePictos[k]?.[0] === d) || '';
  };
  setInterval(() => {
    if (document.hidden || reduit() || document.querySelector('dialog[open]') || recent(2500)) return;
    const vide = $$('.ve-vide .ve-ko')[0];
    if (vide && vu(vide)) {
      an(
        vide,
        [0, -4, 4, -4, 4, 0].map(x => ({ transform: `rotate(${x}deg)` })),
        900,
        { e: 'ease-in-out' }
      );
      return an(
        $$('.ve-vide .bouton--principal')[0],
        [
          { transform: 'none' },
          { transform: 'scale(1.05)' },
          { transform: 'none' },
          { transform: 'scale(1.05)' },
          { transform: 'none' }
        ],
        760,
        { d: 700 }
      );
    }
    const l = $$(
      '.ve-carte__picto svg, .ve-porte[data-fait] .ve-porte__dedans svg, .ve-tuile svg, .ve-dos > svg'
    ).filter(vu);
    if (!l.length) return;
    const x = l[Math.floor(Math.random() * l.length)];
    an(x, VIVRE[quel(x)], 800, { e: 'ease-in-out', f: 'none' });
  }, 5200);
})();
