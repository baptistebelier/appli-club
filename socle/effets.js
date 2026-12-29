/* Socle /RAM — socle/effets.js : la boîte à outils des animations (28/12/2026), commune à /Vestiaire, /Dojo et /Pista.
   Ce qui bouge, sans savoir pourquoi : le fichier « vivant.js » de chaque appli décide.
   Tout passe par « an » : avec « réduire les animations », rien ne bouge. Ce qui vole est posé sur une scène à part, au-dessus de tout,
   qui laisse passer les touchers et disparaît quand elle est vide. Rien n'attend la fin d'un mouvement. */
(function () {
  const S = window.Socle,
    T = S.transitions,
    racine = () => document.querySelector('#ve, [data-fantomes]') || document.body;
  const VIF = 'cubic-bezier(0.22, 1, 0.36, 1)',
    REBOND = 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    CHUTE = 'cubic-bezier(0.4, 0, 1, 1)',
    couleurs = ['--c-primary', '--c-structure', '--c-structure-accent', '--c-success', '--c-info'].map(
      k => `var(${k})`
    );
  const reduit = T.reduit;
  /* o : d (délai), e (courbe), n (fois), a (aller-retour), f (fill) */
  const an = (el, etapes, duree, o = {}) =>
    el && !reduit()
      ? el.animate(etapes, {
          duration: duree,
          delay: o.d || 0,
          easing: o.e || VIF,
          fill: o.f || 'backwards',
          iterations: o.n || 1,
          direction: o.a ? 'alternate' : 'normal'
        })
      : null;
  const plusTard = (ms, faire) => !reduit() && setTimeout(faire, ms);

  /* ---------- la scène ---------- */
  let scene = null;
  function ouvrir() {
    if (!scene) {
      scene = document.createElement('div');
      scene.className = 'fx-scene';
      scene.setAttribute('aria-hidden', 'true');
      scene.popover = 'manual'; // la couche du haut : visible même devant un panneau
      racine().append(scene);
    }
    if (scene.showPopover) {
      if (scene.matches(':popover-open')) scene.hidePopover(); // un panneau ouvert depuis passerait devant
      scene.showPopover();
    }
    return scene;
  }
  const ranger = el => {
    el.remove();
    if (scene && !scene.childElementCount && scene.hidePopover && scene.matches(':popover-open')) scene.hidePopover();
  };
  /* pose un élément sur la scène ; il s'en va seul après « duree » */
  function poser(html, style, duree) {
    const m = document.createElement('template');
    m.innerHTML = html;
    const el = m.content.firstElementChild;
    el.style.cssText += style;
    ouvrir().append(el);
    setTimeout(() => ranger(el), duree);
    return el;
  }
  /* ce qui couvre l'écran se passe d'un toucher */
  document.addEventListener('pointerdown', () => scene && scene.querySelectorAll('[data-passe]').forEach(ranger), true);

  /* ---------- les gestes ---------- */
  const rect = x => (x && x.getBoundingClientRect ? x.getBoundingClientRect() : x);
  const centre = x => {
    const r = rect(x);
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  const vu = x => {
    const r = rect(x);
    return !!r && r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  };
  const lancer = (morceaux, duree) => {
    if (!morceaux.length) return;
    const f = document.createDocumentFragment();
    morceaux.forEach(m => f.append(m.el));
    ouvrir().append(f);
    morceaux.forEach(m => m.jouer());
    setTimeout(() => morceaux.forEach(m => ranger(m.el)), duree);
  };
  const bout = (x, y, i, couleurs, taille) => {
    const el = document.createElement('i'),
      k = taille * (0.6 + Math.random() * 0.8);
    el.className = 'fx-eclat';
    el.style.cssText = `left:${x - k / 2}px;top:${y - k / 2}px;width:${k}px;height:${i % 2 ? k : k * 0.5}px;background:${couleurs[i % couleurs.length]};${i % 3 ? '' : 'border-radius:50%'}`;
    return el;
  };
  /* une gerbe de morceaux depuis le centre d'un élément */
  function eclats(de, n = 16, rayon = 80, teintes = fx.couleurs) {
    if (reduit() || document.hidden || !vu(de)) return;
    const c = centre(de);
    lancer(
      Array.from({ length: n }, (_, i) => {
        const el = bout(c.x, c.y, i, teintes, 9),
          a = (i / n) * 6.283 + Math.random() * 0.5,
          r = rayon * (0.5 + Math.random() * 0.6),
          x = Math.cos(a) * r,
          y = Math.sin(a) * r;
        return {
          el,
          jouer: () =>
            an(
              el,
              [
                { transform: 'scale(0.3)', opacity: 1 },
                { transform: `translate(${x}px, ${y}px) rotate(${a * 90}deg)`, opacity: 1, offset: 0.6 },
                { transform: `translate(${x * 1.15}px, ${y + 34}px) rotate(${a * 160}deg) scale(0.5)`, opacity: 0 }
              ],
              760,
              { f: 'both' }
            )
        };
      }),
      800
    );
  }
  /* des confettis tombent sur tout l'écran */
  function pluie(n = 40) {
    if (reduit() || document.hidden) return;
    lancer(
      Array.from({ length: n }, (_, i) => {
        const el = bout(Math.random() * innerWidth, -16, i, fx.couleurs, 11),
          derive = (Math.random() - 0.5) * 160;
        return {
          el,
          jouer: () =>
            an(
              el,
              [
                { transform: 'none', opacity: 1 },
                { opacity: 1, offset: 0.8 },
                {
                  transform: `translate(${derive}px, ${innerHeight * (0.75 + Math.random() * 0.35)}px) rotate(${(Math.random() - 0.5) * 1100}deg)`,
                  opacity: 0
                }
              ],
              1500 + Math.random() * 900,
              { d: Math.random() * 450, e: 'cubic-bezier(0.3, 0.2, 0.7, 1)', f: 'both' }
            )
        };
      }),
      2900
    );
  }
  /* un picto se dessine trait par trait */
  const trace = (el, duree = 260, d = 0) =>
    !reduit() &&
    el &&
    el.querySelectorAll('path').forEach((p, i) => {
      const l = p.getTotalLength() + 1;
      an(
        p,
        [
          { strokeDasharray: `${l} ${l}`, strokeDashoffset: l },
          { strokeDasharray: `${l} ${l}`, strokeDashoffset: 0 }
        ],
        duree,
        { d: d + i * 60, e: 'ease-out' }
      );
    });
  const pop = (el, d = 0, de = 0.4) =>
    an(el, [{ transform: `scale(${de})` }, { transform: 'none' }], 420, { d, e: REBOND });
  const saut = (el, h = 18, d = 0) =>
    an(
      el,
      [
        { transform: 'none' },
        { transform: 'scale(1.12, 0.85)', offset: 0.18 },
        { transform: `translateY(-${h}px) scale(0.94, 1.08) rotate(-6deg)`, offset: 0.5 },
        { transform: 'scale(1.08, 0.92)', offset: 0.8 },
        { transform: 'none' }
      ],
      560,
      { d, e: 'ease-out' }
    );
  const monter = (el, i = 0, de = 28) =>
    an(
      el,
      [
        { transform: `translateY(${de}px)`, opacity: 0 },
        { transform: 'none', opacity: 1 }
      ],
      420,
      { d: i * 45 }
    );
  /* un nombre compte jusqu'à sa valeur ; si l'écran change entre-temps, on n'y touche plus */
  function compter(el, de, vers, duree = 800, ecrire = String) {
    if (!el || reduit() || de === vers) return;
    const fin = el.textContent,
      t0 = performance.now();
    let mis = (el.textContent = ecrire(de));
    const pas = t => {
      if (!el.isConnected || el.textContent !== mis) return;
      const p = Math.min(1, (t - t0) / duree);
      mis = el.textContent = p === 1 ? fin : ecrire(Math.round(de + (vers - de) * (1 - (1 - p) ** 3)));
      if (p < 1) requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  }
  /* une pastille part d'un élément et rejoint un autre, en cloche */
  function voler(de, vers, { html = '<i class="fx-vol"></i>', duree = 560, d = 0, haut = 40, style = '' } = {}) {
    if (reduit() || document.hidden || !vu(de) || !vu(vers)) return null;
    const a = centre(de),
      b = centre(vers),
      x = b.x - a.x,
      y = b.y - a.y,
      el = poser(html, `left:${a.x}px;top:${a.y}px;${style}`, duree + d + 40);
    return an(
      el,
      [
        { transform: 'translate(-50%, -50%) scale(0.2)' },
        {
          transform: `translate(calc(-50% + ${x * 0.45}px), calc(-50% + ${Math.min(0, y) * 0.75 - haut}px)) scale(1.25)`,
          offset: 0.5
        },
        { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(0.6)` }
      ],
      duree,
      { d, e: 'ease-in-out', f: 'both' }
    );
  }
  const fx = (S.fx = {
    couleurs, // l'appli peut mettre les siennes
    an,
    plusTard,
    poser,
    ranger,
    eclats,
    pluie,
    trace,
    pop,
    saut,
    monter,
    compter,
    voler,
    rect,
    centre,
    vu,
    reduit,
    VIF,
    REBOND,
    CHUTE
  });
})();
