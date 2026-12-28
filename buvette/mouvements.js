/* Nouvelle /Buvette — buvette/mouvements.js : les animations du club (docs/regles-design.md, 11 à 14), sur socle/transitions.js.
   Tout se lit dans la page, avant et après le dessin :
     data-places="id" data-qui="a|b"  les ronds d'une partie, et ceux qui les prennent, dans l'ordre
     data-poses                       « Tes dates », sous les heures d'un cours
     data-pose="jour@heure"           le rond du pack où cette heure s'est posée
     data-panier                      la barre du bas du bar ; data-compte : un nombre qui défile (socle/mouvement.js) */
(function () {
  const T = window.Socle.transitions,
    { anime, visible, FONDU } = T,
    $$ = (sel, el) => Array.from(el.querySelectorAll(sel));

  /* ---------- 11. « Je joue » : le rond se referme, puis la photo apparaît dedans ---------- */
  const gens = el =>
    el.matches('.bv-trombi')
      ? $$(':scope > a', el).map(a => ({ id: a.getAttribute('href'), el: a.querySelector('.avatar') }))
      : (el.dataset.qui || '')
          .split('|')
          .map((id, i) => ({ id, el: el.children[i] }))
          .filter(x => x.id && x.el);
  const places = zone => {
    const out = new Map();
    $$('.bv-places[data-places], .bv-trombi', zone).forEach(el => {
      let n = 0;
      const nom = el.dataset.places || 'trombi';
      while (out.has(nom + '#' + n)) n++;
      out.set(nom + '#' + n, { el, qui: gens(el), libres: !!el.querySelector('i') });
    });
    return out;
  };
  const SVG = 'http://www.w3.org/2000/svg';
  function refermer(nom, r) {
    const s = document.createElementNS(SVG, 'svg'),
      c = document.createElementNS(SVG, 'circle');
    s.setAttribute('viewBox', '0 0 40 40');
    s.setAttribute('class', 'bv-anneau');
    Object.entries({ cx: 20, cy: 20, r: 18.5, pathLength: 1 }).forEach(([k, v]) => c.setAttribute(k, v));
    s.append(c);
    const h = T.fantome(nom, s, r);
    anime(c, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], 200, { fill: 'both' });
    setTimeout(() => T.effacer(nom, h), 320);
  }
  T.relier('places', {
    avant: zone => {
      const l = places(zone);
      l.forEach(x => x.qui.forEach(q => (q.r = q.el.getBoundingClientRect())));
      return l.size ? l : null;
    },
    apres: (zone, a, { calme }) => {
      places(zone).forEach((x, k) => {
        const v = a.get(k);
        if (!v) return;
        const etaient = v.qui.map(q => q.id),
          sont = x.qui.map(q => q.id),
          neufs = sont.filter(id => !etaient.includes(id)),
          partis = v.qui.filter(q => !sont.includes(q.id));
        // plus de deux changements : une autre liste, pas un geste
        if (!neufs.length === !partis.length || neufs.length + partis.length > 2) return;
        neufs.forEach(id => {
          const nom = 'place ' + k + id,
            photo = z => (((places(z).get(k) || {}).qui || []).find(q => q.id === id) || {}).el,
            e = photo(zone),
            r = e.getBoundingClientRect();
          if (!visible(r)) return;
          const attente = !calme && v.libres ? 200 : 0;
          T.arreter(nom);
          if (attente) refermer(nom, r);
          T.tenir(nom, zone, attente + 120, (z, dt) => {
            const p = photo(z);
            if (p) anime(p, FONDU, 120, { delay: attente - dt });
          });
        });
        partis.forEach(q => {
          if (!visible(q.r)) return;
          const nom = 'part ' + k + q.id,
            h = T.fantome(nom, q.el, q.r);
          anime(h, [{ opacity: 1 }, { opacity: 0 }], 120, { fill: 'both' });
          setTimeout(() => T.effacer(nom, h), 130);
        });
      });
      return false; // les nombres suivent leur propre mouvement
    }
  });

  /* ---------- 12. voter, aimer : les barres grandissent, le cœur se remplit ---------- */
  const COEURS = '[data-a="aimer"][data-id], [data-a="aimerMot"][data-id]',
    cleCoeur = b => b.dataset.a + b.dataset.id;
  const votes = zone =>
    new Map(
      $$('.bv-d__vote[data-id]', zone).map(b => {
        const i = b.querySelector(':scope > i');
        return [b.dataset.id + ' ' + b.dataset.v, { b, i, v: parseFloat(i?.style.width) || 0 }];
      })
    );
  T.relier('voix', {
    avant: zone => {
      const v = votes(zone),
        c = $$(COEURS, zone);
      if (!v.size && !c.length) return null;
      return {
        votes: new Map([...v].map(([k, x]) => [k, x.v])),
        coeurs: new Map(c.map(b => [cleCoeur(b), b.getAttribute('aria-pressed')]))
      };
    },
    apres: (zone, a, { calme }) => {
      if (calme) return false;
      const l = votes(zone),
        change = [...l].filter(([k, x]) => a.votes.has(k) && a.votes.get(k) !== x.v);
      if (change.length) {
        T.tenir('votes', zone, 320, (z, dt) => {
          const la = votes(z);
          change.forEach(([k, x]) => {
            const y = la.get(k);
            if (y && y.i) anime(y.i, [{ width: a.votes.get(k) + '%' }, { width: x.v + '%' }], 320, { delay: -dt });
          });
        });
        change.forEach(([k, x]) => {
          const n = x.b.querySelector(':scope > b');
          if (n && visible(x.b.getBoundingClientRect())) T.rouler(n, a.votes.get(k) + ' %', n.textContent, 320);
        });
      }
      $$(COEURS, zone).forEach(b => {
        const p = b.querySelector('.picto');
        if (!p || b.getAttribute('aria-pressed') !== 'true' || a.coeurs.get(cleCoeur(b)) !== 'false') return;
        const r = p.getBoundingClientRect();
        if (!visible(r)) return;
        const plein = p.cloneNode(true);
        Object.assign(plein.style, { width: '100%', height: '100%', fill: 'currentColor' });
        const h = T.fantome('coeur', plein, r);
        h.style.color = getComputedStyle(p).color;
        anime(h, [{ clipPath: 'inset(100% 0 0)' }, { clipPath: 'inset(0)' }], 180, { fill: 'both' });
        anime(p, [{ fillOpacity: 0 }, { fillOpacity: 0 }], 180);
        setTimeout(() => T.effacer('coeur', h), 190);
      });
      return false;
    }
  });

  /* ---------- 13. l'heure se pose dans le pack ---------- */
  const cleHeure = b => b.dataset.d + '@' + b.dataset.t;
  /* l'heure touchée se marque avant le dessin : ce qui compte, ce sont les dates déjà posées */
  const posees = zone =>
    new Set(
      $$('[data-poses] .ligne[data-d][data-t], [data-pose]', zone).map(x =>
        x.dataset.pose ? x.dataset.pose : x.dataset.d + '@' + x.dataset.t
      )
    );
  const heures = zone => $$('.creneau[data-a="resaCreneau"]', zone);
  T.relier('heure', {
    avant: zone => {
      const l = heures(zone);
      return l.length
        ? {
            bloc: !!zone.querySelector('[data-poses]'),
            posees: posees(zone),
            l: new Map(l.map(el => [cleHeure(el), { el, r: el.getBoundingClientRect() }]))
          }
        : null;
    },
    apres: (zone, a, { calme }) => {
      const neuve = heures(zone).find(
        b => b.getAttribute('aria-pressed') === 'true' && a.l.has(cleHeure(b)) && !a.posees.has(cleHeure(b))
      );
      if (calme || !neuve || !zone.querySelector('[data-poses]')) return false;
      const k = cleHeure(neuve),
        de = a.l.get(k),
        rond = z => z.querySelector(`[data-pose="${CSS.escape(k)}"]`),
        ligne = zone.querySelector(
          `[data-poses] .ligne[data-d="${neuve.dataset.d}"][data-t="${neuve.dataset.t}"] > :first-child`
        ),
        vu = el => el && visible(el.getBoundingClientRect());
      // le pack est plus haut que l'écran : l'heure rejoint sa ligne dans « Tes dates »
      const but = vu(rond(zone)) ? rond(zone) : vu(ligne) ? ligne : null;
      T.arreter('heure');
      if (but && visible(de.r)) {
        const vers = but.getBoundingClientRect();
        T.voler('heure', de.el, de.r, vers, 320);
        if (but !== ligne)
          T.tenir('heure', zone, 440, (z, dt) => rond(z) && anime(rond(z), FONDU, 120, { delay: 320 - dt }));
      }
      if (!a.bloc)
        T.tenir('dates', zone, 200, (z, dt) => {
          const b = z.querySelector('[data-poses]');
          if (b)
            anime(
              b,
              [
                { opacity: 0, clipPath: 'inset(-8px -8px 100%)' },
                { opacity: 1, clipPath: 'inset(-8px)' }
              ],
              200,
              { delay: -dt }
            );
        });
      return false;
    }
  });

  /* ---------- 14. le plat rejoint la commande ---------- */
  const plats = zone =>
    new Map(
      $$('.bv-compte[data-n]', zone).map(c => {
        const b = c.querySelector('[data-a="barPlus"]');
        return [b.dataset.id, { n: +c.dataset.n, b }];
      })
    );
  T.relier('panier', {
    avant: zone => {
      const l = plats(zone);
      if (!l.size) return null;
      return {
        barre: !!zone.querySelector('[data-panier]'),
        l: new Map([...l].map(([id, x]) => [id, { n: x.n, r: x.b.getBoundingClientRect() }]))
      };
    },
    apres: (zone, a, { calme }) => {
      const barre = zone.querySelector('[data-panier]');
      if (calme || !barre) return false;
      const plus = [...plats(zone)].find(([id, x]) => a.l.has(id) && x.n > a.l.get(id).n),
        q = barre.getBoundingClientRect(); // sa place d'arrivée, avant qu'elle ne monte
      if (!a.barre)
        T.tenir('barre', zone, 240, (z, dt) => {
          const b = z.querySelector('[data-panier]');
          if (b) anime(b, [{ transform: 'translateY(calc(100% + 2rem))' }, { transform: 'none' }], 240, { delay: -dt });
        });
      if (!plus) return false;
      const r = a.l.get(plus[0]).r;
      if (!visible(r) || !visible(q)) return false;
      const i = document.createElement('i');
      i.className = 'bv-pastille';
      const autour = (x, y) => ({ left: x - 9, top: y - 9, width: 18, height: 18 });
      T.voler(
        'plat',
        i,
        autour(r.left + r.width / 2, r.top + r.height / 2),
        autour(q.left + 24, q.top + q.height / 2),
        280,
        { garde: true }
      );
      return false;
    }
  });
})();
