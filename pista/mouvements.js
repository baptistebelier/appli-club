/* Nouvelle /Pista — pista/mouvements.js : les animations du jour J (docs/regles-design.md, 6 à 8), sur socle/transitions.js.
   Tout se lit dans la page, avant et après le dessin : la page publique du tournoi (suivre/) s'en sert aussi.
     data-match  un match affiché ; data-cote et data-paire : ses deux lignes, et la paire qui y est
     data-court  la carte d'un terrain
     data-carte  une carte du tirage ; data-place : une place du tableau à remplir */
(function () {
  const T = window.Socle.transitions,
    { anime, visible } = T,
    $$ = (sel, el) => Array.from(el.querySelectorAll(sel));

  /* ---------- 6. le vainqueur avance dans le tableau ---------- */
  const cotes = zone =>
    $$('.pi-boite[data-match] [data-cote], .sv-tableau [data-match] [data-cote]', zone).map(el => ({
      el,
      m: el.closest('[data-match]').dataset.match,
      c: el.dataset.cote,
      p: el.dataset.paire || '',
      g: el.hasAttribute('data-gagne')
    }));
  const trouver = (zone, m, c) =>
    zone.querySelector(
      `.pi-boite[data-match="${CSS.escape(m)}"] [data-cote="${c}"], .sv-tableau [data-match="${CSS.escape(m)}"] [data-cote="${c}"]`
    );
  /* visible, et pas caché par le tableau qui défile sur le côté */
  const aLEcran = el => {
    const r = el.getBoundingClientRect(),
      a = el.closest('.pi-arbre'),
      b = a ? a.getBoundingClientRect() : { left: 0, right: innerWidth };
    return visible(r) && r.bottom <= innerHeight && r.top >= 0 && r.left >= b.left - 1 && r.right <= b.right + 1;
  };
  const nomDans = el => el.firstElementChild || el;
  const SVG = 'http://www.w3.org/2000/svg';
  /* le trait d'une case à l'autre : en coude, ou droit vers le bas quand les tours sont l'un sous l'autre */
  function tracer(nom, a, b) {
    const s = document.createElementNS(SVG, 'svg'),
      p = document.createElementNS(SVG, 'path'),
      cote = b.left >= a.right,
      ya = a.top + a.height / 2,
      yb = b.top + b.height / 2,
      xm = (a.right + b.left) / 2,
      ym = (a.bottom + b.top) / 2;
    p.setAttribute('pathLength', '1');
    p.setAttribute(
      'd',
      cote
        ? `M${a.right} ${ya}H${xm}V${yb}H${b.left}`
        : `M${a.left + 16} ${a.bottom}V${ym}H${b.left + 16}V${b.top > a.top ? b.top : b.bottom}`
    );
    s.append(p);
    s.setAttribute('class', 'pi-trait');
    const h = T.fantome(nom, s, { left: 0, top: 0, width: innerWidth, height: innerHeight });
    h.classList.add('fantome--vol');
    anime(p, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], 240, { fill: 'both' });
    anime(h, [{ opacity: 1 }, { opacity: 0 }], 200, { delay: 620 });
    setTimeout(() => T.effacer(nom, h), 830);
  }
  T.relier('vainqueur', {
    avant: zone => {
      const l = cotes(zone);
      return l.length ? new Map(l.map(x => [x.m + x.c, { p: x.p, g: x.g }])) : null;
    },
    apres: (zone, a, { calme }) => {
      const l = cotes(zone),
        neufs = l.filter(x => x.g && x.p && a.has(x.m + x.c) && !a.get(x.m + x.c).g);
      let fait = false;
      neufs.slice(0, 4).forEach(x => {
        // la même paire vient d'apparaître dans un autre match
        const but = l.find(y => y.m !== x.m && y.p === x.p && a.has(y.m + y.c) && a.get(y.m + y.c).p !== x.p),
          nom = 'vainqueur' + x.m;
        fait = true;
        if (calme) {
          if (but)
            T.tenir(nom, zone, 1000, (z, dt) => {
              const e = trouver(z, but.m, but.c);
              if (e) T.allumer(e, dt);
            });
          return;
        }
        if (!visible(x.el.getBoundingClientRect())) return;
        T.arreter(nom);
        const ici = x.el.closest('[data-match]').getBoundingClientRect();
        if (!but) return;
        const de = nomDans(x.el),
          vers = nomDans(but.el);
        tracer(nom, ici, but.el.closest('[data-match]').getBoundingClientRect());
        if (!aLEcran(but.el)) return; // au téléphone, la case est plus loin : seul le trait s'allume
        const copie = de.cloneNode(true),
          r = de.getBoundingClientRect();
        copie.classList.add('pi-nom-vole');
        T.voler(nom, copie, r, { ...rect(vers), width: r.width }, 360, { garde: true, delai: 240 });
        T.tenir(nom, zone, 600, (z, dt) => {
          const e = trouver(z, but.m, but.c);
          if (e) anime(nomDans(e), [{ opacity: 0 }, { opacity: 0 }], 600, { delay: -dt });
        });
      });
      return fait;
    }
  });
  const rect = el => {
    const { left, top, right, bottom, width, height } = el.getBoundingClientRect();
    return { left, top, right, bottom, width, height };
  };

  /* ---------- 7. le terrain se libère, le suivant entre ---------- */
  const terrains = zone =>
    $$('.pi-terrain[data-court]', zone).map(el => ({
      c: el.dataset.court,
      m: el.dataset.match || '',
      direct: el.hasAttribute('data-direct'),
      el,
      corps: el.querySelector('.pi-terrain__corps')
    }));
  const enFile = zone => new Map($$('.pi-file > .ligne[data-id]', zone).map(el => [el.dataset.id, el]));
  T.relier('terrain', {
    avant: zone => {
      const l = terrains(zone);
      if (!l.length) return null;
      const file = new Map([...enFile(zone)].map(([id, el]) => [id, { el, r: rect(el), hote: el.parentElement }]));
      return { file, l: new Map(l.map(x => [x.c, { ...x, r: x.corps.getBoundingClientRect() }])) };
    },
    apres: (zone, a, { calme }) => {
      const file = enFile(zone),
        change = terrains(zone).filter(x => {
          const v = a.l.get(x.c);
          return v && v.direct && v.m !== x.m;
        }),
        pris = new Set();
      if (!change.length) return false;
      change.forEach(x => {
        const v = a.l.get(x.c),
          nom = 'terrain' + x.c,
          corps = z => z.querySelector(`.pi-terrain[data-court="${CSS.escape(x.c)}"] .pi-terrain__corps`);
        if (!visible(v.r)) return;
        if (calme) return T.tenir(nom, zone, 100, z => corps(z) && anime(corps(z), T.FONDU, 100));
        T.arreter(nom);
        const h = T.fantome(nom, v.corps, v.r, v.el);
        Object.assign(h.style, { background: 'none', boxShadow: 'none', border: 0 });
        anime(
          h,
          [
            { opacity: 1, transform: 'none' },
            { opacity: 0, transform: 'translateY(-24px)' }
          ],
          160,
          { fill: 'both' }
        );
        setTimeout(() => T.effacer(nom, h), 170);
        const q = a.file.get(x.m);
        if (q && !file.has(x.m) && visible(q.r)) {
          pris.add(x.m);
          const w = document.createElement('div');
          w.className = 'liste';
          w.append(q.el);
          T.voler(nom, w, q.r, rect(corps(zone)), 280, { delai: 160 });
        }
        T.tenir(nom, zone, 400, (z, dt) => {
          const e = corps(z);
          if (e)
            anime(
              e,
              [
                { opacity: 0, transform: 'translateY(24px)' },
                { opacity: 1, transform: 'none' }
              ],
              240,
              { delay: 160 - dt }
            );
        });
      });
      return { pris }; // ces lignes sont parties vers un terrain : elles ne glissent pas dehors
    }
  });

  /* ---------- 8. la paire tirée rejoint sa place ---------- */
  const cartes = zone => $$('[data-carte]', zone);
  const cle = el => el.dataset.carte;
  T.relier('tirage', {
    avant: zone => {
      const l = cartes(zone);
      return l.length ? new Map(l.map(el => [cle(el), { el, r: rect(el), vue: el.hasAttribute('data-vue') }])) : null;
    },
    apres: (zone, a, { calme }) => {
      const der = zone.querySelector('[data-derniere]'),
        k = der && der.dataset.derniere,
        v = a.get(k);
      if (!v || v.vue) return false; // rien de nouveau, ou une carte d'un autre chapeau
      const nom = 'carte' + k,
        face = z => z.querySelector(`[data-carte="${CSS.escape(k)}"][data-vue]`),
        place = z => z.querySelector(`[data-place="${CSS.escape(der.dataset.va)}"]`);
      if (calme) {
        if (face(zone)) anime(face(zone), T.FONDU, 200);
        T.tenir(nom, zone, 1000, (z, dt) => place(z) && T.allumer(place(z), dt));
        return true;
      }
      // l'ancienne face tourne et disparaît, la nouvelle finit le tour
      const h = T.fantome(nom, v.el, v.r);
      anime(h, [{ transform: 'none' }, { transform: 'rotateY(90deg)' }], 125, { easing: 'ease-in', fill: 'both' });
      setTimeout(() => T.effacer(nom, h), 125);
      const tourne = [{ transform: 'rotateY(-90deg)' }, { transform: 'none' }],
        o = dt => ({ easing: 'ease-out', delay: 125 - dt });
      let reste = null; // dernière carte d'un chapeau : l'écran montre déjà le suivant, elle se lit par-dessus
      if (!face(zone)) {
        const c = document.createElement('div');
        c.className = 'pi-carte pi-carte--vue';
        c.append(Object.assign(document.createElement('b'), { textContent: der.dataset.nom }));
        c.style.height = '100%';
        reste = T.fantome(nom, c, v.r);
        anime(reste, tourne, 125, { ...o(0), fill: 'both' });
      }
      const depart = 250 + 700;
      T.tenir(nom, zone, depart + 420, (z, dt) => {
        if (face(z) && dt < 250) anime(face(z), tourne, 125, o(dt));
        const p = place(z);
        if (p) anime(p, [{ opacity: 0 }, { opacity: 0 }], depart + 420, { delay: -dt });
      });
      setTimeout(() => {
        const z = document.querySelector('.pi-page') || zone,
          f = face(z),
          p = place(z),
          src = f || (reste && reste.isConnected ? reste.firstElementChild : null);
        const fin = () => reste && T.effacer(nom, reste);
        if (!src || !visible(rect(src))) return fin();
        const r = rect(src),
          copie = src.cloneNode(true);
        copie.removeAttribute('data-carte');
        copie.style.height = '100%';
        if (p && visible(rect(p))) T.voler(nom, copie, r, rect(p), 420);
        else if (reste) anime(T.fantome(nom, copie, r), [{ opacity: 1 }, { opacity: 0 }], 160, { fill: 'both' });
        fin();
        // sa place est hors de l'écran, ou n'existe pas : rien ne vole, rien ne reste
        if (!(p && visible(rect(p)))) setTimeout(() => T.arreter(nom), 170);
      }, depart);
      return true;
    }
  });
})();
