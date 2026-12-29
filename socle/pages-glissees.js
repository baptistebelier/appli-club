/* Socle /RAM — socle/pages-glissees.js : au téléphone, les pages de la barre du bas sont côte à côte.
   - on balaye l'écran : la page suit le doigt, sa voisine arrive avec elle, le curseur de la barre avance ; on lâche, elle s'ouvre ;
   - on touche la barre : les deux pages glissent dans le même sens, l'ancienne garde sa place jusqu'à sa sortie (rien ne saute).
   Ce qui se balaye déjà garde son geste : une semaine ou un mois (data-periode), une bande qui défile de côté, une ligne qui glisse.
   Une appli se branche une fois : Socle.pages.brancher({ racine, page, entete, barre, ecrans() → noms dans l'ordre,
   vue() → l'écran ouvert, apercu(nom) → { html, entete }, aller(nom) → dessine tout de suite }).
   Autour de son dessin : const passer = Socle.pages.quitter(avant, apres, nouvel) ; …dessin… ; passer(). */
(function () {
  'use strict';
  const S = window.Socle,
    doc = document,
    VIF = 'cubic-bezier(0.22, 1, 0.36, 1)',
    BORD = 24, // px : au bord, le geste « retour » du téléphone
    GARDENT =
      '[data-glisse], .ligne-glisse, [data-m], [data-poignee], .repertoire__alphabet, input, select, textarea, [contenteditable]';
  const tel = matchMedia('(max-width: 767px)'),
    reduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches,
    $ = id => doc.getElementById(id);
  let A = null, // l'appli branchée
    g = null, // le geste en cours
    arrive = false, // la page voisine est déjà à l'écran : le dessin prend sa place, sans mouvement
    finir = null; // range tout de suite le passage en cours

  const rang = v => A.ecrans().indexOf(v);
  const glissent = oui => $(A.racine).toggleAttribute('data-pages', oui);
  const libre = () =>
    A &&
    tel.matches &&
    !doc.querySelector('dialog[open]') &&
    !/--(sous-page|sans-barre)\b/.test($(A.racine).className) &&
    !$(A.page).querySelector('.squelette');

  /* une couche posée sous l'en-tête, à la place exacte de la page */
  function couche() {
    const page = $(A.page),
      r = page.getBoundingClientRect(),
      haut = Math.max(0, $(A.entete).getBoundingClientRect().bottom),
      c = doc.createElement('div'),
      d = page.cloneNode(false);
    c.className = 'page-voisine sans-entree a-glisse';
    c.inert = true;
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = `top:${haut}px;left:${r.left}px;width:${r.width}px`;
    ['id', 'tabindex', 'style', 'data-ecran'].forEach(n => d.removeAttribute(n));
    c.append(d);
    return { c, d, haut };
  }

  const rien = () => {};
  /* à la fin du mouvement ; si le navigateur oublie de la signaler, on range quand même */
  const quandFini = (anim, duree, faire) => {
    anim.finished.then(faire, rien);
    setTimeout(faire, duree + 500);
  };

  /* iPhone : une page courte dessinée pendant que la longue d'avant défile encore sur son élan reste parfois non peinte
     (des cartes vides, un en-tête absent). On arrête l'élan avant le dessin, et on fait repeindre juste après. */
  function calmer() {
    const h = doc.documentElement,
      z = $(A.racine);
    if (!tel.matches || !scrollY || h.style.overflow) return;
    h.style.overflow = 'hidden';
    requestAnimationFrame(() => {
      h.style.overflow = '';
      z.style.opacity = '0.999';
      requestAnimationFrame(() => (z.style.opacity = ''));
    });
  }

  /* la page vient de glisser, elle est déjà à l'écran : rien n'y rejoue son apparition (un état vide clignotait) */
  const sansEntree = () => $(A.racine).classList.add('sans-entree', 'a-glisse');
  /* ses images sont déjà affichées dans l'aperçu : on garde celles-là, une image neuve met un instant à se peindre */
  function reprendreImages(c) {
    const vues = new Map();
    c.querySelectorAll('img').forEach(i => vues.set(i.src, [...(vues.get(i.src) || []), i]));
    $(A.page)
      .querySelectorAll('img')
      .forEach(i => {
        const v = (vues.get(i.src) || []).shift();
        if (v && v.complete && v.outerHTML === i.outerHTML) i.replaceWith(v);
      });
  }
  /* un score en direct pendant le geste : il attend qu'on ait lâché, la page ne se réécrit pas sous le doigt */
  let attend = [],
    tenu = 0; // un bouton est sous le doigt : réécrit avant qu'on lâche, le toucher se perdrait
  const occupe = f => !!(tenu || (g && g.pris && !g.lache)) && !!attend.push(f);
  const reprendre = () => attend.splice(0).forEach(f => f());
  const relacher = () => {
    clearTimeout(tenu);
    tenu = 0;
    if (!g) reprendre();
  };
  doc.addEventListener(
    'pointerdown',
    e => {
      clearTimeout(tenu);
      tenu = e.target.closest && e.target.closest('button, a[href], label') ? setTimeout(relacher, 400) : 0;
    },
    true
  );
  // après le clic, qui suit le doigt levé
  ['pointerup', 'pointercancel'].forEach(n => doc.addEventListener(n, () => tenu && setTimeout(relacher), true));

  /* ---------- toucher la barre ---------- */
  function quitter(avant, apres, nouvel) {
    if (!A) return rien;
    $(A.racine).classList.remove('a-glisse');
    if (arrive && g) {
      const p = () => {
        sansEntree();
        reprendreImages(g.voisines[g.sens].c);
        ranger();
      };
      p.glisse = true;
      return p;
    }
    if (!nouvel) return g && g.pris && !g.lache ? poser : rien; // redessiné sous le doigt : le titre reste estompé
    ranger();
    const de = rang(avant),
      vers = rang(apres);
    if (de < 0 || vers < 0 || de === vers || reduit() || !libre()) {
      if (nouvel) calmer();
      return rien;
    }
    const page = $(A.page),
      sens = vers > de ? 1 : -1,
      { c, d, haut } = couche(),
      // seulement ce qui se voit : le reste n'a pas besoin d'être replacé
      vus = [...page.children].filter(e => {
        const r = e.getBoundingClientRect();
        return r.bottom > haut && r.top < innerHeight;
      });
    if (!vus.length) return rien;
    d.style.marginTop = vus[0].getBoundingClientRect().top - haut + 'px';
    d.append(...vus);
    page.after(c);
    const p = () => {
      const l = innerWidth,
        o = { duration: 280, easing: VIF, fill: 'both' };
      glissent(true);
      sansEntree();
      const x = [
        c.animate([{ transform: 'none' }, { transform: `translateX(${-sens * l}px)` }], o),
        page.animate([{ transform: `translateX(${sens * l}px)` }, { transform: 'none' }], o)
      ];
      titre(sens);
      const fin = () => {
        finir = null;
        x.forEach(a => a.cancel());
        c.remove();
        glissent(false);
      };
      finir = fin;
      quandFini(x[1], 280, () => finir === fin && fin());
    };
    p.glisse = true;
    return p;
  }
  const titre = sens => {
    const t = $(A.entete).querySelector('.entete__titres');
    if (t && !reduit())
      t.animate(
        [
          { opacity: 0, transform: `translateX(${sens * 24}px)` },
          { opacity: 1, transform: 'none' }
        ],
        { duration: 220, easing: VIF }
      );
  };

  /* ---------- balayer l'écran ---------- */
  const defileSurCote = (el, fin) => {
    for (let x = el; x && x !== fin; x = x.parentElement)
      if (x.scrollWidth > x.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(x).overflowX)) return true;
    return false;
  };
  const zoome = () => (window.visualViewport ? visualViewport.scale : 1) > 1.01;
  /* l'écran agrandi se déplace dans tous les sens : les gestes lui sont rendus */
  if (window.visualViewport)
    visualViewport.addEventListener('resize', () => doc.documentElement.toggleAttribute('data-zoome', zoome()));

  doc.addEventListener('pointerdown', e => {
    if (!e.isPrimary) return annuler(); // deux doigts : c'est un zoom
    if (!A || e.pointerType !== 'touch' || g) return;
    const page = $(A.page),
      t = e.target;
    // la page, l'en-tête, et le vide sous une page courte
    if (!page.contains(t) && !$(A.entete).contains(t) && t !== page.parentElement && t !== $(A.racine)) return;
    if (e.clientX < BORD || e.clientX > innerWidth - BORD || !libre() || zoome()) return;
    if (t.closest(GARDENT) || (t.closest('[data-periode]') && doc.querySelector('[data-pas]'))) return;
    if (rang(A.vue()) < 0 || defileSurCote(t, page.parentElement)) return;
    const ligne = t.closest('[data-balaye]'); // elle garde pour elle les sens où elle a une action (vivant.js)
    g = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      prend: ligne ? ligne.dataset.balaye : '',
      dx: 0,
      l: innerWidth,
      voisines: {},
      pas: []
    };
  });

  function voisine(sens) {
    if (sens in g.voisines) return g.voisines[sens];
    const nom = A.ecrans()[rang(g.vue) + sens];
    if (!nom) return (g.voisines[sens] = null);
    let x = null;
    try {
      x = A.apercu(nom);
    } catch (e) {
      console.error(e); // la page s'ouvrira quand même, sans son aperçu
    }
    const { c, d } = couche();
    d.innerHTML = x ? x.html : '';
    c.style.transform = `translateX(${sens * g.l}px)`;
    $(A.page).after(c);
    S.init(c);
    return (g.voisines[sens] = { nom, c, entete: x && x.entete });
  }
  function poser() {
    const sens = g.dx < 0 ? 1 : -1,
      v = voisine(sens),
      dx = v ? Math.max(-g.l, Math.min(g.l, g.dx)) : g.dx / 4;
    g.mis = dx;
    g.sens = sens;
    if (reduit()) return;
    $(A.page).style.transform = `translateX(${dx}px)`;
    [1, -1].forEach(s => {
      const o = g.voisines[s];
      if (o) o.c.style.transform = `translateX(${s * g.l + dx}px)`;
    });
    const t = $(A.entete).querySelector('.entete__titres');
    if (t) t.style.opacity = v ? Math.max(0, 1 - (1.6 * Math.abs(dx)) / g.l) : '';
    S.barreEntre($(A.barre), v && v.nom, Math.abs(dx) / g.l);
  }
  doc.addEventListener('pointermove', e => {
    if (!g || g.lache || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x,
      dy = e.clientY - g.y;
    if (!g.pris) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) return void (g = null);
      if (Math.abs(dx) < 10 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
      if (!libre() || g.prend.includes(dx > 0 ? 'droite' : 'gauche')) return void (g = null);
      if (finir) finir();
      g.vue = A.vue();
      g.pris = true;
      glissent(true);
    }
    g.dx = dx;
    g.pas.push([e.timeStamp, e.clientX]);
    while (g.pas.length > 2 && e.timeStamp - g.pas[0][0] > 90) g.pas.shift();
    poser();
  });
  let avale = 0;
  function lacher(e, coupe) {
    if (!g || g.lache || e.pointerId !== g.id) return;
    if (!g.pris) return void (g = null);
    avale = performance.now();
    const v = g.voisines[g.sens],
      [a, b] = [g.pas[0], g.pas[g.pas.length - 1]],
      vite = ((b[1] - a[1]) / Math.max(1, b[0] - a[0])) * -g.sens, // vers la voisine : positif
      loin = Math.abs(g.dx),
      ouvre = !coupe && v && vite > -0.3 && (loin > g.l * 0.35 || (loin > BORD && vite > 0.35));
    if (reduit()) {
      ranger();
      return ouvre && A.aller(v.nom);
    }
    g.lache = true;
    const moi = g,
      but = ouvre ? -g.sens * g.l : 0,
      o = { duration: Math.max(140, (280 * Math.abs(but - g.mis)) / g.l), easing: VIF, fill: 'both' },
      page = $(A.page),
      x = [page.animate([{ transform: `translateX(${g.mis}px)` }, { transform: `translateX(${but}px)` }], o)];
    [1, -1].forEach(s => {
      const w = g.voisines[s];
      if (w)
        x.push(w.c.animate([{ transform: w.c.style.transform }, { transform: `translateX(${s * g.l + but}px)` }], o));
    });
    const b2 = $(A.barre),
      t = $(A.entete).querySelector('.entete__titres');
    if (ouvre) {
      S.barreVers(b2, v.nom);
      if (v.entete) {
        $(A.entete).innerHTML = v.entete;
        S.init($(A.entete));
      } else if (t) t.style.opacity = '';
      titre(g.sens);
    } else {
      S.barreVers(b2);
      if (t) {
        const de = t.style.opacity;
        t.style.opacity = '';
        t.animate([{ opacity: de || 1 }, { opacity: 1 }], o);
      }
    }
    moi.anims = x;
    const fin = () => {
      if (g !== moi) return;
      if (!ouvre) return ranger();
      arrive = true;
      try {
        A.aller(v.nom);
      } finally {
        arrive = false;
        ranger();
      }
    };
    quandFini(x[0], o.duration, fin);
  }
  /* tout revient en ordre : plus de couche, plus de décalage */
  function ranger() {
    if (finir) finir();
    if (!g) return;
    const { voisines, anims, pris } = g;
    g = null;
    if (!pris) return;
    Object.values(voisines).forEach(v => v && v.c.remove());
    if (anims) anims.forEach(a => a.cancel());
    $(A.page).style.transform = '';
    const t = $(A.entete).querySelector('.entete__titres');
    if (t) t.style.opacity = '';
    delete $(A.barre).dataset.suit;
    S.majBarre($(A.barre));
    glissent(false);
    // en pleine arrivée, la page se dessine : ce qui attendait passe juste après, jamais dedans
    if (!tenu) arrive ? setTimeout(reprendre) : reprendre();
  }
  const annuler = () => g && !g.lache && ranger();
  doc.addEventListener('pointerup', e => lacher(e, false));
  doc.addEventListener('pointercancel', e => lacher(e, true));
  doc.addEventListener(
    'click',
    e => {
      if (!e.isTrusted || !avale || performance.now() - avale > 400) return;
      avale = 0; // le toucher qui finit un balayage n'ouvre rien
      e.preventDefault();
      e.stopPropagation();
    },
    true
  );
  doc.addEventListener('pointerdown', () => (avale = 0), true);
  tel.addEventListener('change', () => A && ranger());

  S.pages = { brancher: o => (A = o), quitter, occupe };
})();
