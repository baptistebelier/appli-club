/* Page publique d'un tournoi (refaite le 29/12/2026) — maquette A « L'écran TV en poche », Figma 341:5, 341:71, 341:119,
   341:422 et 342:2. Sans compte : le direct arrive par /api/t/:id/events?k=<clé de diffusion> (état public, sans les
   téléphones) ; les calculs viennent du moteur partagé (Engine) et des mots de pista/metier.js (PI.M).
   Un écran par sujet (#/direct, #/programme, #/tableau, #/poules, #/resultats) : boutons, balayage, ou « Lecture » qui les
   fait défiler comme sur la télé. Les écrans sont dans suivre/ecrans.js, l'arborescence dans suivre/arbre.js. */
(function () {
  const PI = window.PI,
    D = PI.D,
    M = PI.M,
    E = window.Engine,
    S = window.Socle,
    esc = PI.esc;
  const q = new URLSearchParams(location.search);
  const TID = q.get('t') || '',
    CLE = q.get('k') || '';
  const SUIVIE = 'suivre-paire-' + (TID || 'demo');
  const $ = id => document.getElementById(id);
  const V = { etat: 'charge', erreur: '', lecture: false };
  const SV = (window.SV = {
    V,
    T: () => D.T,
    suivie: () => localStorage.getItem(SUIVIE) || '',
    calme: () => matchMedia('(prefers-reduced-motion: reduce)').matches,
    image: u =>
      /^(\/(api\/img|medias)\/[\w./?=&-]+|data:image\/[\w.+-]+;base64,[\w+/=]+|https:\/\/[^"'<>\s]+)$/.test(u || '')
        ? u
        : ''
  });
  const COURBE = 'cubic-bezier(.22,1,.36,1)';

  /* ---------- données ---------- */
  function poser(state) {
    D.T = E.migrate(state);
    D.R = E.resolve(D.T);
    const premier = V.etat !== 'pret';
    V.etat = 'pret';
    dessiner(premier ? 'vue' : 'direct');
  }
  let relire = () => (V.etat === 'erreur' ? location.reload() : null);
  window.Socle.balle({ page: '.sv-page', zone: '.sv', exclure: '.sv-nav', faire: () => relire() });
  async function demarrer() {
    if (!TID) {
      V.demo = true;
      poser(PI.copie(PI.DEMO.etat()));
      setInterval(() => dessiner('direct'), 30000);
      return;
    }
    const base = '/api/t/' + encodeURIComponent(TID);
    const r = await fetch(base + '/info?k=' + encodeURIComponent(CLE)).catch(() => null);
    if (!r || !r.ok) {
      V.etat = 'erreur';
      V.erreur = !r
        ? 'Pas de connexion internet : la page se recharge dès que le réseau revient.'
        : r.status === 404
          ? 'Ce tournoi n’existe plus, ou l’adresse est incomplète.'
          : 'Cette adresse n’ouvre plus le tournoi : demande le lien au juge-arbitre.';
      dessiner();
      if (!r) addEventListener('online', () => location.reload(), { once: true });
      return;
    }
    let brut = null,
      f = null,
      recu = null;
    const ouvrir = () => {
      f = new EventSource(base + '/events?diff=1&k=' + encodeURIComponent(CLE));
      f.onmessage = ev => {
        const d = JSON.parse(ev.data);
        if (d.patch) {
          if (!brut || brut.rev !== d.base) {
            f.close(); // un message manqué : on repart d'un état complet
            brut = null;
            return ouvrir();
          }
          brut = { rev: d.rev, state: E.applyDiff(brut.state, d.patch) };
        } else if (d.state) brut = { rev: d.rev, state: d.state };
        else return;
        V.horsLigne = false;
        poser(PI.copie(brut.state));
        if (recu) recu();
      };
      f.onerror = () => {
        V.horsLigne = true;
        if (V.etat === 'pret') dessiner('direct');
      };
    };
    ouvrir();
    // tirer pour relire : on repart d'un état complet, même si le direct s'est endormi
    relire = () =>
      new Promise(ok => {
        recu = ok;
        f.close();
        brut = null;
        ouvrir();
      });
    setInterval(() => V.etat === 'pret' && dessiner('direct'), 30000);
  }

  /* ---------- où l'on est ---------- */
  const vues = () => [
    ['direct', 'Direct'],
    ['programme', 'Programme'],
    ['tableau', 'Tableau'],
    ...((SV.T().poules || []).length ? [['poules', 'Poules']] : []),
    ['resultats', 'Résultats']
  ];
  const paire = () => (location.hash.match(/^#\/paire\/([\w-]+)/) || [])[1] || '';
  const ici = () => {
    if (paire()) return 'paire';
    const h = location.hash.slice(2);
    if (h === 'paires') return h;
    return vues().some(v => v[0] === h) ? h : 'direct';
  };
  const rang = v => vues().findIndex(x => x[0] === v);

  /* ---------- dessiner ----------
     mode : « vue » = un autre écran arrive ; « direct » = le même a changé. Une zone identique n'est pas touchée. */
  const dernier = {};
  const remplir = (id, html) => {
    if (dernier[id] === html) return false;
    $(id).innerHTML = dernier[id] = html;
    return true;
  };
  const chiffres = zone =>
    new Map(
      [...zone.querySelectorAll('[data-direct]')].map(e => [
        e.dataset.direct,
        [...e.querySelectorAll('.sv-jeu')].map(x => x.textContent)
      ])
    );
  function dessiner(mode) {
    const page = $('sv-page');
    if (V.etat !== 'pret') {
      const attend = V.etat !== 'erreur',
        h = location.hash.slice(2).split('/')[0];
      page.dataset.ecran = attend ? h || 'direct' : 'erreur';
      // l'en-tête garde sa place : rien ne descend quand le tournoi arrive
      remplir(
        'sv-entete',
        attend
          ? `<div class="sv-attente" data-vue="${page.dataset.ecran}" aria-hidden="true"><i></i><i></i><i></i></div>`
          : ''
      );
      remplir('sv-nav', '');
      remplir(
        'sv-page',
        V.etat === 'erreur'
          ? SV.vide('attention', 'Tournoi indisponible', V.erreur)
          : `<h1 class="lecteur">Tournoi</h1>${S.squelette(page.dataset.ecran)}`
      );
      S.init(page);
      return;
    }
    const v = ici(),
      t = SV.T().tournament,
      avant = chiffres(page),
      glisses = [...page.querySelectorAll('.sv-arbre')].map(a => a.scrollLeft);
    page.dataset.ecran = v;
    remplir('sv-entete', SV.entete(v));
    const nav = remplir(
      'sv-nav',
      vues()
        .map(
          ([k, n]) =>
            `<a class="sv-nav__lien" href="#/${k}" data-vue="${k}"${k === v ? ' aria-current="page"' : ''}>${n}</a>`
        )
        .join('') + '<span class="sv-nav__curseur" aria-hidden="true"></span>'
    );
    if (nav) curseur(false);
    const change = remplir(
      'sv-page',
      SV.bandeaux() + `<div class="sv-colonne">${v === 'paire' ? SV.fiche(paire()) : SV.ecrans[v]()}</div>`
    );
    remplir('sv-pied', SV.pied());
    document.title = `${t.name || 'Tournoi'} · en direct`;
    if (!change) return;
    SV.relier(page);
    S.init(page);
    if (mode === 'vue') return arriver();
    page.querySelectorAll('.sv-arbre').forEach((a, i) => (a.scrollLeft = glisses[i] || 0));
    vivre(page, avant);
  }

  /* un score change : sa carte s'éclaire, le chiffre arrive par le bas. La page ne défile jamais seule */
  function vivre(page, avant) {
    page.querySelectorAll('[data-direct]').forEach(e => {
      const a = avant.get(e.dataset.direct),
        l = [...e.querySelectorAll('.sv-jeu')];
      if (!a) {
        if (!SV.calme() && page.dataset.ecran === 'direct')
          e.animate(
            [
              { opacity: 0, transform: 'translateY(40px)' },
              { opacity: 1, transform: 'none' }
            ],
            {
              duration: 620,
              easing: COURBE
            }
          );
        return;
      }
      if (a.join() === l.map(x => x.textContent).join()) return;
      e.animate([{ backgroundColor: '#e0f50a' }, { backgroundColor: getComputedStyle(e).backgroundColor }], {
        duration: 700,
        easing: 'ease-out'
      });
      if (SV.calme() || a.length !== l.length) return;
      l.forEach((x, i) => {
        if (x.textContent !== a[i])
          x.firstElementChild.animate(
            [
              { transform: 'translateY(110%)', opacity: 0 },
              { transform: 'none', opacity: 1 }
            ],
            { duration: 460, easing: COURBE }
          );
      });
    });
  }

  /* ---------- d'un écran à l'autre ---------- */
  let sens = 0;
  function arriver() {
    const page = $('sv-page'),
      d = sens;
    sens = 0;
    page.style.transform = '';
    if (SV.calme()) return;
    const l = [...page.querySelectorAll('[data-entre]')];
    l.slice(0, 14).forEach((e, i) =>
      e.animate(
        [
          { transform: d ? `translateX(${d * 100}vw)` : 'translateY(36px)', opacity: d ? 1 : 0 },
          { transform: 'none', opacity: 1 }
        ],
        { duration: 620, delay: Math.min(i * 45, 360), easing: COURBE, fill: 'backwards' }
      )
    );
    page.querySelectorAll('.sv-barre > i').forEach(b =>
      b.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], {
        duration: 900,
        delay: 200,
        easing: COURBE,
        fill: 'backwards'
      })
    );
  }
  /* le curseur jaune glisse sous le nom de l'écran ouvert */
  function curseur(doux) {
    const nav = $('sv-nav'),
      c = nav.querySelector('.sv-nav__curseur'),
      a = nav.querySelector('[aria-current]');
    if (!c) return;
    c.hidden = !a;
    if (!a) return;
    const de = nav._place || null,
      x = a.offsetLeft,
      l = a.offsetWidth;
    c.style.width = l + 'px';
    c.style.transform = `translateX(${x}px)`;
    nav._place = { x, l };
    if (doux !== null && de && de.x !== x && !SV.calme())
      c.animate(
        [
          { transform: `translateX(${de.x}px)`, width: de.l + 'px' },
          { transform: `translateX(${x}px)`, width: l + 'px' }
        ],
        { duration: 420, easing: COURBE }
      );
    if (nav.scrollWidth > nav.clientWidth)
      nav.scrollTo({ left: x - (nav.clientWidth - l) / 2, behavior: SV.calme() ? 'auto' : 'smooth' });
  }
  let vueAvant = '';
  addEventListener('hashchange', () => {
    if (V.etat !== 'pret') return dessiner();
    const v = ici(),
      a = rang(vueAvant),
      b = rang(v);
    sens = a >= 0 && b >= 0 && a !== b ? Math.sign(b - a) : 0;
    vueAvant = v;
    if (scrollY > 0) scrollTo(0, 0);
    dernier['sv-page'] = null;
    dessiner('vue');
    if (V.lecture) rythmer();
  });
  const aller = (v, garder) => {
    if (!garder) arreter();
    location.hash = '#/' + v;
  };
  const voisin = n => {
    const l = vues(),
      i = rang(ici());
    return i < 0 ? '' : (l[i + n] || [''])[0];
  };

  /* ---------- le doigt : la page le suit, puis file vers l'écran voisin ---------- */
  let g = null;
  const zone = document.querySelector('.sv');
  zone.addEventListener(
    'touchstart',
    ev => {
      if (V.lecture && !ev.target.closest('[data-lecture]')) arreter();
      if (ev.touches.length > 1 || V.etat !== 'pret' || rang(ici()) < 0) return (g = null);
      const a = ev.target.closest('.sv-arbre, .sv-nav');
      g = { x: ev.touches[0].clientX, y: ev.touches[0].clientY, t: Date.now(), a, dx: 0 };
    },
    { passive: true }
  );
  zone.addEventListener(
    'touchmove',
    ev => {
      if (!g || ev.touches.length > 1) return lacher(true);
      const dx = ev.touches[0].clientX - g.x,
        dy = ev.touches[0].clientY - g.y;
      if (!g.ok) {
        if (Math.hypot(dx, dy) < 10) return;
        // un tableau plus large que l'écran défile d'abord ; à son bord, on change d'écran
        const a = g.a,
          reste = a && (dx < 0 ? a.scrollWidth - a.clientWidth - a.scrollLeft > 2 : a.scrollLeft > 2);
        if (Math.abs(dy) > Math.abs(dx) || reste) return (g = null);
        g.ok = true;
      }
      if (ev.cancelable) ev.preventDefault();
      g.dx = voisin(dx < 0 ? 1 : -1) ? dx : dx / 4;
      $('sv-page').style.transform = `translateX(${g.dx}px)`;
    },
    { passive: false }
  );
  function lacher(annule) {
    const x = g;
    g = null;
    if (!x || !x.ok) return;
    const page = $('sv-page'),
      l = innerWidth,
      v = voisin(x.dx < 0 ? 1 : -1),
      vite = Math.abs(x.dx) / Math.max(1, Date.now() - x.t) > 0.45,
      part = !annule && v && (Math.abs(x.dx) > l * 0.28 || (vite && Math.abs(x.dx) > 30)),
      fin = part ? `translateX(${Math.sign(x.dx) * l}px)` : 'none';
    page.style.transform = '';
    if (SV.calme()) return part && aller(v);
    const a = page.animate([{ transform: `translateX(${x.dx}px)` }, { transform: fin }], {
      duration: part ? 200 : 320,
      easing: part ? 'ease-in' : COURBE,
      fill: part ? 'forwards' : 'none'
    });
    if (part)
      a.onfinish = () => {
        aller(v);
        // la page revient à sa place avec le nouvel écran, jamais avec l'ancien
        addEventListener('hashchange', () => a.cancel(), { once: true });
      };
  }
  zone.addEventListener('touchend', () => lacher());
  zone.addEventListener('touchcancel', () => lacher(true));

  /* ---------- lecture : les écrans défilent tout seuls, comme sur la télé ---------- */
  let minuterie = 0,
    image = 0;
  function rythmer() {
    clearTimeout(minuterie);
    cancelAnimationFrame(image);
    if (!V.lecture) return;
    const bas = Math.max(0, document.documentElement.scrollHeight - innerHeight),
      arbre = document.querySelector('#sv-page .sv-arbre'),
      large = arbre ? arbre.scrollWidth - arbre.clientWidth : 0,
      duree = Math.min(26000, 8000 + (bas + large) * 11),
      debut = performance.now(),
      doux = x => (x < 0.5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2);
    const barre = $('sv-lecture');
    barre.hidden = false;
    barre.firstElementChild
      .getAnimations()
      .concat(
        barre.firstElementChild.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], {
          duration: duree,
          fill: 'forwards'
        })
      )
      .slice(0, -1)
      .forEach(a => a.cancel());
    // l'écran plus grand que le téléphone se parcourt lentement ; sans mouvement demandé, il reste en haut
    const pas = t => {
      const x = (t - debut - 2200) / (duree - 4200);
      if (x > 0 && x <= 1) {
        const f = doux(x),
          premier = large ? Math.min(1, f * 2) : 0;
        if (large) arbre.scrollLeft = large * premier;
        scrollTo({ top: bas * (large ? Math.max(0, f * 2 - 1) : f), behavior: 'instant' });
      }
      if (x <= 1) image = requestAnimationFrame(pas);
    };
    if (!SV.calme() && bas + large > 8) image = requestAnimationFrame(pas);
    minuterie = setTimeout(() => {
      const l = vues();
      aller(l[(rang(ici()) + 1) % l.length][0], true);
    }, duree);
  }
  function arreter() {
    if (!V.lecture) return;
    V.lecture = false;
    clearTimeout(minuterie);
    cancelAnimationFrame(image);
    $('sv-lecture').hidden = true;
    dessiner('direct');
  }
  addEventListener('wheel', arreter, { passive: true });
  addEventListener('keydown', ev => {
    if (ev.key === 'Escape') arreter();
    if (ev.altKey || ev.ctrlKey || ev.metaKey || !/^Arrow(Left|Right)$/.test(ev.key) || rang(ici()) < 0) return;
    if (ev.target.closest('input, textarea, .sv-arbre')) return;
    const v = voisin(ev.key === 'ArrowRight' ? 1 : -1);
    if (v) aller(v);
  });

  /* ---------- gestes ---------- */
  document.addEventListener('click', async ev => {
    if (ev.target.closest('[data-lecture]')) {
      if (V.lecture) return arreter();
      V.lecture = true;
      dessiner('direct');
      return rythmer();
    }
    arreter();
    const c = ev.target.closest('[data-colonne]');
    if (c) {
      const a = c.closest('.sv-bloc-arbre').querySelector('.sv-arbre');
      a.scrollTo({ left: +c.dataset.colonne * SV.rem(), behavior: SV.calme() ? 'auto' : 'smooth' });
      return;
    }
    const s = ev.target.closest('[data-suivre]');
    if (s) {
      const id = s.dataset.suivre;
      if (SV.suivie() === id) localStorage.removeItem(SUIVIE);
      else localStorage.setItem(SUIVIE, id);
      dessiner('direct');
      S.message({ etat: 'reussi', titre: SV.suivie() ? 'Paire suivie' : 'Tu ne suis plus cette paire' });
      return;
    }
    if (ev.target.closest('[data-partager]')) {
      const url = location.href.replace(/#.*$/, ''),
        titre = SV.T() ? SV.T().tournament.name : 'Tournoi';
      if (navigator.share) navigator.share({ title: titre, url }).catch(() => {});
      else {
        try {
          await navigator.clipboard.writeText(url);
          S.message({ etat: 'reussi', titre: 'Adresse copiée', detail: 'Colle-la dans un message.' });
        } catch (e) {
          S.message({ etat: 'erreur', titre: 'Copie impossible', detail: url });
        }
      }
    }
  });
  let taille = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === taille) return;
    taille = innerWidth;
    if (V.etat === 'pret') dessiner('direct');
    curseur(null);
  });
  if (document.fonts) document.fonts.ready.then(() => curseur(null));
  // les écrans (ecrans.js, arbre.js) se chargent après ce fichier
  addEventListener('DOMContentLoaded', () => {
    vueAvant = location.hash.slice(2) || 'direct';
    dessiner();
    demarrer();
  });
})();
