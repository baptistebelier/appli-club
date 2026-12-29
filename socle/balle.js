/* Socle /RAM — socle/balle.js : tirer la page vers le bas pour la relire ; une balle descend avec le doigt et rebondit tant que
   la réponse n'est pas là. Sorti de socle/vivant.js le 29/12/2026 pour servir aussi /Buvette et les pages publiques.
     Socle.balle({ page, faire, zone, exclure, fixe })
       page     ce qui descend, un ou plusieurs blocs (sélecteur) ;   faire  relit les données, rend une promesse ;
       zone     là où le geste peut commencer (sinon la page et l'en-tête) ;
       exclure  là où le doigt fait déjà autre chose ;               fixe   un élément fixe dans la page : il reste, le reste descend.
   Au téléphone seulement, tout en haut de la page, jamais derrière un panneau ni pendant un squelette. */
(function () {
  'use strict';
  const doc = document,
    tel = matchMedia('(max-width: 767px)'),
    reduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches,
    installee = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const an = (el, etapes, duree, { e = 'cubic-bezier(0.22, 1, 0.36, 1)', f = 'none' } = {}) =>
    reduit() ? null : el.animate(etapes, { duration: duree, easing: e, fill: f });
  // dans un navigateur, le geste recharge toute la page : la balle prend sa place
  const retenir = e => !installee && e.cancelable && e.preventDefault();
  let o = null,
    tire = null;
  const LOIN = 72;
  const libre = e =>
    o &&
    tel.matches &&
    scrollY <= 0 &&
    e.touches.length === 1 &&
    !doc.querySelector('dialog[open], .squelette') &&
    (!window.visualViewport || visualViewport.scale < 1.02) &&
    e.target.closest(o.zone || o.page + ', .entete') &&
    !e.target.closest('.repertoire__alphabet, input, textarea, .discussion__fil' + (o.exclure ? ', ' + o.exclure : ''));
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
        if (dy > dx && dy > 2) retenir(e);
        if (dy < 14) return;
        if (scrollY > 0) return void (tire = null);
        tire.pris = true;
        tire.balle = doc.createElement('span');
        tire.balle.className = 'balle-tiree';
        tire.balle.setAttribute('aria-hidden', 'true');
        tire.balle.innerHTML = BALLE;
        tire.roule = 0.5;
        tire.blocs = blocs();
        tire.balle.style.top = `${solDe()}px`;
        doc.body.append(tire.balle);
      }
      retenir(e);
      tire.d = Math.max(0, Math.min(120, (dy - 14) * 0.55));
      suivreBalle(tire.d);
    },
    { passive: installee }
  );
  /* ce qui descend : un bloc qui porte un élément fixe ne bouge pas (lui sauterait), ses voisins descendent à sa place */
  const blocs = () => {
    const fixe = '.repertoire__alphabet' + (o.fixe ? ', ' + o.fixe : ''),
      libres = el => (el.matches(fixe) ? [] : !el.querySelector(fixe) ? [el] : [...el.children].flatMap(libres));
    return [...doc.querySelectorAll(o.page)].filter(x => x.offsetHeight).flatMap(libres);
  };
  const descendre = (l, d) => l.forEach(x => (x.style.transform = d ? `translateY(${d}px)` : ''));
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
    const p = [...doc.querySelectorAll(o.page)].find(x => x.offsetHeight),
      tete = p && p.querySelector('.entete'),
      bas = tete ? tete.getBoundingClientRect().bottom : 0,
      suite =
        p &&
        [...(o.zone ? [p] : p.children)].map(x => x.getBoundingClientRect()).find(x => x.height && x.top >= bas - 1);
    return Math.max(0, suite ? suite.top - 6 : bas || (p ? p.getBoundingClientRect().top - 6 : 0));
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
    if (!reduit()) descendre(tire.blocs, d);
  }
  async function finTirer(va) {
    const t = tire;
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
        descendre(t.blocs, d);
        image = requestAnimationFrame(sauter);
      };
      if (reduit()) poserBalle(t.balle, pose, 0, 0);
      else image = requestAnimationFrame(sauter);
      const attend = ms => new Promise(ok => setTimeout(ok, ms));
      await Promise.all([
        Promise.race([Promise.resolve().then(o.faire), attend(8000)]).catch(() => {}),
        attend(reduit() ? 0 : 1240)
      ]);
      cancelAnimationFrame(image);
      poserBalle(t.balle, pose, 0, 0);
      t.d = pose;
    }
    // la relecture a pu redessiner la page : on relève ce qui est là maintenant
    descendre(t.blocs, 0);
    blocs().forEach(x => {
      x.style.transform = '';
      an(x, [{ transform: `translateY(${t.d}px)` }, { transform: 'none' }], 280);
    });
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

  window.Socle.balle = x => {
    if (!o) doc.documentElement.setAttribute('data-balle', '');
    o = x;
  };
})();
