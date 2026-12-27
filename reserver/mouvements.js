/* Les mouvements des pages publiques de réservation (27/12/2026, choisis dans docs/refonte/animations-reservation.html).
   Chaque fonction regarde ce qui était affiché, laisse dessiner, puis relie les deux. L'écran répond dès le toucher : rien
   n'attend la fin d'un mouvement. « Réduire les animations » : on dessine, c'est tout. */
(function () {
  'use strict';
  const VIF = 'cubic-bezier(0.22, 1, 0.36, 1)',
    ID = 'rs-mouvement';
  const $ = (s, el = document) => el.querySelector(s),
    $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pause = ms => new Promise(ok => setTimeout(ok, calme() ? 0 : ms));
  const anime = (el, etapes, duree, o = {}) =>
    el && !calme() ? el.animate(etapes, { id: ID, duration: duree, easing: VIF, fill: 'backwards', ...o }) : null;
  const coupe = el => el.getAnimations().forEach(a => a.id === ID && a.cancel());

  /* une image de ce qui part : elle ne répond à rien et ne se confond avec rien */
  const REPONDENT = ['id', 'name', 'data-jour', 'data-heure', 'data-d', 'data-formule', 'data-filtre', 'data-a'];
  function fantome(el) {
    const f = el.cloneNode(true);
    [f, ...$$('*', f)].forEach(x => REPONDENT.forEach(k => x.removeAttribute(k)));
    f.classList.add('rs-fantome');
    f.inert = true;
    f.setAttribute('aria-hidden', 'true');
    return f;
  }
  /* posée au même endroit ; « fixe » : accrochée à l'écran, pas à la page */
  function pose(f, r, fixe) {
    Object.assign(f.style, {
      position: fixe ? 'fixed' : 'absolute',
      left: r.left + (fixe ? 0 : scrollX) + 'px',
      top: r.top + (fixe ? 0 : scrollY) + 'px',
      width: r.width + 'px',
      height: r.height + 'px'
    });
    document.body.append(f);
  }
  const part = (f, etapes, duree) => {
    const a = anime(f, etapes, duree, { fill: 'both' });
    if (a) a.finished.catch(() => 0).then(() => f.remove());
    else f.remove();
  };

  /* un trait se dessine, sous-tracés à la suite */
  function trace(svg, duree = 240, delay = 0) {
    if (svg)
      $$('path', svg).forEach(p => {
        const l = p.getTotalLength();
        anime(p, { strokeDasharray: [`${l} ${l}`, `${l} ${l}`], strokeDashoffset: [l, 0] }, duree, { delay });
      });
  }

  /* ---------- la même liste, rangée autrement : ce qui part s'efface, ce qui reste glisse, ce qui s'ouvre se déplie ---------- */
  function ranger(sel, nom, dessine) {
    if (calme()) return dessine();
    const releve = () => {
      const m = new Map();
      $$(`#rs-page :is(${sel})`).forEach(el => {
        let k = nom(el);
        while (m.has(k)) k += '+';
        m.set(k, { el, r: el.getBoundingClientRect() });
      });
      return m;
    };
    const avant = releve(),
      images = new Map([...avant].map(([k, x]) => [k, fantome(x.el)])),
      haut = scrollY;
    dessine();
    avant.forEach(x => coupe(x.el));
    const apres = releve(),
      defile = scrollY - haut;
    avant.forEach((x, k) => {
      if (apres.has(k)) return;
      pose(images.get(k), { ...x.r.toJSON(), top: x.r.top - defile });
      part(images.get(k), { opacity: [1, 0], transform: ['none', 'scale(0.95)'] }, 140);
    });
    const memes =
      avant.size === apres.size && [...apres].every(([k, x]) => avant.has(k) && avant.get(k).r.left === x.r.left);
    apres.forEach((x, k) => {
      const v = avant.get(k);
      if (!v) return anime(x.el, { opacity: [0, 1] }, 200);
      if (memes) {
        if (Math.abs(v.r.height - x.r.height) > 1)
          anime(x.el, { height: [v.r.height + 'px', x.r.height + 'px'], overflow: ['clip', 'clip'] }, 280);
        return;
      }
      const dx = v.r.left - x.r.left,
        dy = v.r.top - defile - x.r.top;
      if (Math.abs(dx) + Math.abs(dy) > 1) anime(x.el, { transform: [`translate(${dx}px, ${dy}px)`, 'none'] }, 300);
    });
  }

  /* ---------- le mois glisse dans le sens de la flèche ---------- */
  function mois(sens, dessine) {
    const g = $('.rs-cal__grille');
    if (!g || calme()) return dessine();
    const r = g.getBoundingClientRect(),
      rc = $('.rs-cal').getBoundingClientRect(),
      f = fantome(g);
    dessine();
    const cal = $('.rs-cal'),
      neuf = $('.rs-cal__grille');
    if (!neuf) return;
    [cal, neuf, $('.rs-cal__titre')].forEach(coupe);
    Object.assign(f.style, {
      position: 'absolute',
      left: r.left - rc.left + 'px',
      top: r.top - rc.top + 'px',
      width: r.width + 'px'
    });
    const h = cal.offsetHeight;
    cal.append(f);
    part(f, { transform: ['none', `translateX(${-sens * 100}%)`], opacity: [1, 0] }, 280);
    anime(neuf, { transform: [`translateX(${sens * 100}%)`, 'none'] }, 280);
    anime($('.rs-cal__titre'), { transform: [`translateX(${sens * 1.25}rem)`, 'none'], opacity: [0, 1] }, 240);
    if (Math.abs(h - rc.height) > 1) anime(cal, { height: [rc.height + 'px', h + 'px'] }, 280);
  }

  /* ---------- le jour monte dans le titre, ses heures arrivent l'une après l'autre ---------- */
  function jour(bouton, dessine) {
    const r = bouton.getBoundingClientRect(),
      f = fantome(bouton);
    f.setAttribute('aria-pressed', 'true');
    dessine();
    const titre = $('#rs-horaires .rs-section');
    if (!titre || calme()) return;
    const t = titre.getBoundingClientRect();
    if (r.width) {
      pose(f, r);
      part(
        f,
        [
          { transform: 'none', opacity: 1 },
          { opacity: 1, offset: 0.6 },
          {
            transform: `translate(${t.left - r.left}px, ${t.top + t.height / 2 - r.top - r.height / 2}px) scale(0.7)`,
            opacity: 0
          }
        ],
        300
      );
    }
    anime(titre, { transform: ['translateY(-0.5rem)', 'none'], opacity: [0, 1] }, 220, { delay: 140 });
    $$('.rs-moment', titre.parentElement).forEach((m, i) =>
      anime($('.rs-moment__nom', m), { opacity: [0, 1] }, 220, { delay: 140 + i * 40 })
    );
    $$('.rs-heure', titre.parentElement).forEach((h, i) =>
      anime(h, { transform: ['translateY(0.625rem)', 'none'], opacity: [0, 1] }, 220, {
        delay: 140 + Math.min(i, 12) * 25
      })
    );
  }

  /* ---------- l'heure choisie rejoint le bouton, qui reprend le choix ---------- */
  function heure(bouton, dessine) {
    const r = bouton.getBoundingClientRect(),
      f = fantome(bouton);
    f.setAttribute('aria-pressed', 'true');
    if (!dessine()) return; // retirée, ou refusée : rien ne part
    const b = $('.rs-action .bouton');
    if (!b || calme()) return;
    const q = b.getBoundingClientRect();
    pose(f, r, true);
    part(
      f,
      [
        { transform: 'none', opacity: 1 },
        { opacity: 1, offset: 0.7 },
        {
          transform: `translate(${q.left + q.width / 2 - r.left - r.width / 2}px, ${q.top + q.height / 2 - r.top - r.height / 2}px) scale(0.8)`,
          opacity: 0
        }
      ],
      360
    );
    coupe($('.bouton__nom', b));
    anime($('.bouton__nom', b), { transform: ['translateY(0.75rem)', 'none'], opacity: [0, 1] }, 240, { delay: 160 });
  }

  /* ---------- les étapes : la coche se dessine, l'étape suivante s'installe ---------- */
  function etapes(nav, de, a) {
    if (a <= de) return;
    const ronds = $$('.rs-stop__rond', nav);
    ronds.slice(de, a).forEach(r => trace($('svg', r), 240, 80));
    anime(ronds[a], { transform: ['scale(0.85)', 'none'] }, 220, { delay: 120 });
  }

  /* ---------- « Réserver » se resserre pendant l'envoi, se coche, puis s'ouvre en billet ---------- */
  function resserre(b) {
    if (calme()) return { rate() {}, reussi: async () => null };
    const w = b.offsetWidth,
      h = b.offsetHeight;
    b.classList.add('rs-rond');
    const a = anime(
      b,
      {
        width: [w + 'px', h + 'px'],
        minWidth: [w + 'px', h + 'px'],
        paddingInline: ['1rem', '0px'],
        marginInline: ['0px', (w - h) / 2 + 'px']
      },
      240,
      { fill: 'both' }
    );
    return {
      rate() {
        a.cancel();
        b.classList.remove('rs-rond');
      },
      async reussi() {
        await a.finished.catch(() => 0);
        await pause(280); // le temps de voir la coche
        return b.getBoundingClientRect();
      }
    };
  }
  function billet(r) {
    const b = $('.rs-billet');
    if (!r || !b || calme()) return;
    $('#rs-page').classList.remove('rs-page--entre');
    b.dataset.vient = 'bouton';
    const q = b.getBoundingClientRect(),
      x = Math.max(0, (q.width - r.width) / 2),
      y = Math.max(0, (q.height - r.height) / 2);
    anime(
      b,
      {
        clipPath: [`inset(${y}px ${x}px round 1rem)`, 'inset(0px 0px round 1.5rem)'],
        transform: [
          `translate(${r.left + r.width / 2 - q.left - q.width / 2}px, ${r.top + r.height / 2 - q.top - q.height / 2}px)`,
          'none'
        ]
      },
      440
    );
    $$('.rs-billet > * > *', document).forEach(e => {
      if (!e.matches('.rs-billet__tampon')) anime(e, { opacity: [0, 1] }, 200, { delay: 220 });
    });
  }

  /* ---------- le code : chaque chiffre se pose ; le bon code se referme sur une coche ---------- */
  const chiffre = (c, i = 0) => anime(c, { transform: ['scale(0.85)', 'none'] }, 140, { delay: i * 30 });
  async function codeBon(boite) {
    if (calme()) return;
    const cases = $$('.rs-case', boite),
      m = boite.getBoundingClientRect(),
      milieu = m.left + m.width / 2;
    boite.dataset.bon = '';
    cases.forEach(c => {
      const r = c.getBoundingClientRect();
      anime(c, { transform: ['none', `translateX(${milieu - r.left - r.width / 2}px)`], opacity: [1, 0] }, 260, {
        delay: 100,
        fill: 'both'
      });
    });
    await pause(320);
    const rond = document.createElement('span');
    rond.className = 'rs-case rs-case--bonne';
    rond.innerHTML = window.Socle.picto('cocher');
    boite.append(rond);
    anime(rond, { transform: ['scale(0.85)', 'none'] }, 200);
    trace($('svg', rond));
    await pause(420);
  }

  window.Mouvements = { calme, pause, ranger, mois, jour, heure, etapes, resserre, billet, chiffre, codeBon };
})();
