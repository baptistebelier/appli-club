/* Socle /RAM : comportement commun des composants (version 1, 20/12/2026).
   Sans dépendance. Chaque composant marche par délégation d'évènements : il suffit d'écrire le HTML
   de la vitrine (club/socle/vitrine.html) pour qu'il réagisse. API publique : window.Socle. */
(function () {
  'use strict';
  const doc = document;
  const root = doc.documentElement;
  const reduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $$ = (sel, el = doc) => Array.from(el.querySelectorAll(sel));
  const vibre = ms => navigator.vibrate && !reduit() && navigator.vibrate(ms);

  /* L'adresse d'un fichier de l'appli. En ligne, les scripts réunis n'ont pas d'adresse à eux (lib/bundle.js), et la page peut
     s'ouvrir loin de son dossier (/ pour /Pista, /r/… pour la réservation) : le dossier est celui de la feuille des jetons,
     dont le serveur écrit le vrai chemin dans toutes les pages */
  const adresse = chemin => {
    const l = doc.querySelector('link[href*="socle/jetons.css"]');
    return new URL(chemin, l ? new URL('../', l.href) : doc.baseURI).href;
  };

  /* ---------- Pictos ---------- */
  function picto(nom, classe = 'picto') {
    const p = (window.SoclePictos || {})[nom];
    if (!p) return '';
    return `<svg class="${classe}" viewBox="0 0 24 24" aria-hidden="true">${p.map(d => `<path d="${d}"/>`).join('')}</svg>`;
  }
  function pictos(el = doc) {
    $$('svg[data-picto]', el).forEach(s => {
      const p = (window.SoclePictos || {})[s.dataset.picto];
      if (!p) return;
      s.setAttribute('viewBox', '0 0 24 24');
      s.setAttribute('aria-hidden', 'true');
      if (!s.classList.length) s.classList.add('picto');
      s.innerHTML = p.map(d => `<path d="${d}"/>`).join('');
    });
  }

  /* ---------- Jour / nuit : celui de l'appareil par défaut, révélé en cercle depuis le doigt ---------- */
  const CLE_MODE = 'socle-mode';
  function modeAppareil() {
    return matchMedia('(prefers-color-scheme: dark)').matches ? 'nuit' : 'jour';
  }
  function poseMode() {
    const choisi = localStorage.getItem(CLE_MODE);
    root.dataset.mode = choisi === 'jour' || choisi === 'nuit' ? choisi : modeAppareil();
  }
  function mode(m, ev) {
    const applique = () => {
      if (m === 'auto') localStorage.removeItem(CLE_MODE);
      else localStorage.setItem(CLE_MODE, m);
      poseMode();
    };
    if (!doc.startViewTransition || reduit() || !ev) return applique();
    const x = ev.clientX ?? innerWidth / 2;
    const y = ev.clientY ?? innerHeight / 2;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    doc.startViewTransition(applique).ready.then(() => {
      root.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 480, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    });
  }
  poseMode();
  /* L'appareil change de mode. Attention, l'iPhone le fait aussi à chaque sortie de l'appli : il la photographie en clair puis
     en sombre. Le choix fait dans l'appli (<appli>-mode) passe donc toujours avant ; une page en data-mode-fixe ne bouge pas */
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if ('modeFixe' in root.dataset) return;
    let choisi = null;
    try {
      choisi = localStorage.getItem(root.dataset.app + '-mode');
    } catch (e) {
      /* stockage interdit : le mode de l'appareil */
    }
    if (choisi === 'jour' || choisi === 'nuit') root.dataset.mode = choisi;
    else poseMode();
  });

  /* ---------- Segments, Présent / Absent : le curseur glisse vers le choix ---------- */
  /* Sa place est posée d'un coup ; seul un choix le fait glisser. Une transition CSS rejouait le trajet à chaque dessin. */
  const DUREE = 280;
  function majSegments(g, glisse) {
    const opts = $$('.segment', g),
      i = opts.findIndex(o => o.getAttribute('aria-checked') === 'true' || o.querySelector('input:checked')),
      de = glisse === true && i >= 0 && !reduit() ? ouSegment(g) : null;
    g.style.setProperty('--n', opts.length);
    if (i >= 0) g.style.setProperty('--i', i);
    if (de !== null && Math.abs(de - i) > 0.01) courirSegment(g, de, i);
  }
  /* où est le curseur, en nombre de cases, même en route */
  function ouSegment(g) {
    const c = getComputedStyle(g, '::before'),
      l = parseFloat(c.width);
    return l ? new DOMMatrix(c.transform === 'none' ? '' : c.transform).m41 / l : null;
  }
  function courirSegment(g, de, vers, depuis = 0) {
    const x = n => ({ transform: `translateX(${n * 100}%)` }),
      a = g.animate([x(de), x(vers)], {
        duration: DUREE,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        pseudoElement: '::before'
      });
    a.currentTime = depuis;
    if (g._course) g._course.a.cancel();
    g._course = { a, de, vers, t0: performance.now() - depuis };
  }
  function choisirSegment(seg) {
    const g = seg.closest('.segments');
    if (!g || seg.disabled) return;
    $$('.segment', g).forEach(o => o.setAttribute('aria-checked', String(o === seg)));
    if (g.classList.contains('presence')) {
      g.dataset.etat = seg.dataset.valeur;
      vibre(8);
    }
    majSegments(g, true);
    g.dispatchEvent(
      new CustomEvent('choix', { bubbles: true, detail: { valeur: seg.dataset.valeur ?? seg.textContent.trim() } })
    );
  }

  /* ---------- Barre du bas : le curseur glisse et s'étire vers l'onglet ouvert ---------- */
  function majBarre(b, anime = true) {
    const cur = b.querySelector('.barre-bas__curseur');
    const actif = b.querySelector('.onglet-bas[aria-current="page"]');
    // le doigt tient le curseur (sur la barre, ou en balayant la page) : il le lâchera
    if (!cur || !actif || !actif.offsetWidth || 'glisse' in b.dataset || 'suit' in b.dataset) return;
    const l = actif.offsetWidth + 'px',
      t = `translateX(${actif.offsetLeft}px)`;
    if (cur.style.width === l && cur.style.transform === t) return; // il y est, ou il y va déjà
    if (!anime || !cur.style.width) {
      cur.style.transition = 'none';
      requestAnimationFrame(() => (cur.style.transition = ''));
    }
    cur.style.width = l;
    cur.style.transform = t;
  }
  /* l'onglet ouvert prend de la place (son nom) : les pictos voisins glissent au lieu de sauter */
  function etaler(b, faire) {
    const l = $$('.onglet-bas > .picto', b),
      x = l.map(e => e.getBoundingClientRect().left);
    faire();
    if (reduit() || !b.offsetWidth) return;
    l.forEach((e, i) => {
      if (!e.isConnected || Math.abs(e.getBoundingClientRect().left - x[i]) < 0.5) return;
      if (e._va) e._va.cancel();
      const d = x[i] - e.getBoundingClientRect().left;
      e._va = e.animate([{ transform: `translateX(${d}px)` }, { transform: 'none' }], {
        duration: 250,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)'
      });
    });
  }
  const allumerOnglet = (b, o) =>
    $$('.onglet-bas', b).forEach(e =>
      e === o ? e.setAttribute('aria-current', 'page') : e.removeAttribute('aria-current')
    );
  /* la barre du bas garde ses éléments d'un dessin à l'autre : le curseur en route n'est jamais coupé */
  function poserBarre(b, html) {
    const m = doc.createElement('template');
    m.innerHTML = html;
    const neufs = [...m.content.children],
      ici = [...b.children];
    if (ici.length !== neufs.length || neufs.some((n, i) => n.localName !== ici[i].localName)) {
      b.innerHTML = html;
      [...b.children].forEach((e, i) => (e._dedans = neufs[i].innerHTML));
      return;
    }
    etaler(b, () =>
      neufs.forEach((n, i) => {
        const v = ici[i];
        if (v.matches('.barre-bas__curseur')) return;
        ['href', 'class', 'aria-label', 'aria-current', 'data-a', 'title'].forEach(k => {
          if (!n.hasAttribute(k)) v.removeAttribute(k);
          else if (v.getAttribute(k) !== n.getAttribute(k)) v.setAttribute(k, n.getAttribute(k));
        });
        if (v._dedans !== n.innerHTML) v.innerHTML = v._dedans = n.innerHTML;
      })
    );
  }
  const ongletDe = (b, nom) => nom && b.querySelector(`.onglet-bas[href="#/${nom}"]`);
  /* pendant qu'on balaye la page : part, de 0 (l'onglet ouvert) à 1 (l'onglet nom) */
  function barreEntre(b, nom, part) {
    const cur = b.querySelector('.barre-bas__curseur'),
      a = b.querySelector('.onglet-bas[aria-current="page"]'),
      v = ongletDe(b, nom) || a;
    if (!cur || !a) return;
    b.dataset.suit = '';
    const entre = (x, y) => x + (y - x) * Math.min(1, part);
    cur.style.width = entre(a.offsetWidth, v.offsetWidth) + 'px';
    cur.style.transform = `translateX(${entre(a.offsetLeft, v.offsetLeft)}px)`;
  }
  /* on lâche : le curseur finit sa course sur l'onglet nom, ou revient */
  function barreVers(b, nom) {
    delete b.dataset.suit;
    const o = ongletDe(b, nom);
    if (o) etaler(b, () => allumerOnglet(b, o));
    majBarre(b);
  }

  /* le message des longues attentes : posé après 10 s, la barre suit ce qui est vraiment fait */
  function suivre(titre) {
    let part = null,
      m = null;
    const peindre = () => {
      if (!m) return;
      const el = m.el,
        v = part == null ? null : Math.round(part * 100);
      let b = el.querySelector('.message__avance');
      if (v == null) return;
      if (!b) {
        el.querySelector('.message__detail')?.remove();
        el.querySelector('.message__textes').insertAdjacentHTML(
          'beforeend',
          '<span class="message__avance"><span class="progression__piste" role="progressbar" aria-valuemin="0" aria-valuemax="100"><span></span></span><b></b></span>'
        );
        b = el.querySelector('.message__avance');
      }
      b.firstChild.setAttribute('aria-valuenow', v);
      b.firstChild.setAttribute('aria-label', titre);
      b.firstChild.firstChild.style.setProperty('--v', v + '%');
      b.lastChild.textContent = v + ' %';
    };
    const t = setTimeout(() => {
      m = message({ etat: 'en-cours', titre, detail: 'C’est plus long que d’habitude, ça continue.' });
      peindre();
    }, LONGTEMPS);
    return {
      avance: (fait, total) => {
        part = Math.max(part || 0, Math.min(1, total ? fait / total : 0));
        peindre();
      },
      fin: () => {
        clearTimeout(t);
        m?.fermer();
      }
    };
  }

  /* ---------- Boutons occupés : un seul appui, « en cours » puis « c'est fait » (règle 14) ---------- */
  /* Attendre sans paraître en panne : rien sous 1 s, la roue ensuite, et au-delà de 10 s l'avancement en pourcentage
     quand le travail sait le dire (travail(avance), avance(fait, total)), sinon un mot qui rassure. */
  const SEUIL = 1000,
    LONGTEMPS = 10000;
  const auTravail = new WeakSet();
  /* Un geste qui attend le serveur répond dès le toucher : l'élément reste enfoncé (data-tenu), la roue vient après 1 s,
     le mot des longues attentes après 10 s. Un second appui ne part pas. L'écran peut se redessiner entre-temps :
     le même geste se reconnaît à ses données, et son bouton redevient enfoncé (remettreTenus, à chaque init). */
  const tenus = new Map();
  const signe = b => {
    const f = !b.dataset.a && b.type === 'submit' && b.form,
      d = Object.assign({}, f ? f.dataset : b.dataset);
    ['tenu', 'etat', 'envoye'].forEach(k => delete d[k]);
    return b.dataset.a || (f && (f.id || f.dataset.form || f.dataset.garde)) ? JSON.stringify([f ? f.id : '', d]) : b;
  };
  const tenu = b => tenus.has(signe(b));
  function marquer(b, t) {
    b.dataset.tenu = '';
    if (t.roue && !auTravail.has(b)) b.setAttribute('aria-busy', 'true');
  }
  function remettreTenus(el) {
    bascules.forEach((b, cle) =>
      casesDe(cle, el).forEach(i => {
        i.checked = b.voulu;
        if (b.roue) i.closest('.interrupteur')?.setAttribute('aria-busy', 'true');
      })
    );
    if (tenus.size)
      $$('[data-a], button[type="submit"]', el).forEach(b => {
        const t = tenus.get(signe(b));
        if (t) marquer(b, t);
        else if (b.dataset.tenu !== undefined && !auTravail.has(b)) lacher(b);
      });
  }
  const lacher = b => {
    delete b.dataset.tenu;
    if (!auTravail.has(b)) b.removeAttribute('aria-busy');
  };
  /* la personne est en train de répondre à une question : ce n'est pas le serveur qu'on attend */
  let partage = 0;
  const question = () => partage || doc.querySelector('dialog.fenetre[open]');
  /* la feuille de partage du téléphone : même chose, c'est la personne qui prend son temps */
  const partager = async o => {
    partage++;
    try {
      return await navigator.share(o);
    } finally {
      partage--;
    }
  };
  const quand = (delai, faire) => {
    let t;
    const essai = () => (question() ? (t = setTimeout(essai, 400)) : faire());
    t = setTimeout(essai, delai);
    return () => clearTimeout(t);
  };
  function tenir(btn, travail) {
    const cle = signe(btn),
      t = { roue: false },
      tous = () =>
        [btn].concat(
          typeof cle === 'string' ? $$('[data-a], button[type="submit"]').filter(b => signe(b) === cle) : []
        );
    let mot = null;
    tenus.set(cle, t);
    marquer(btn, t);
    const roue = quand(SEUIL, () => {
        t.roue = true;
        tous().forEach(b => marquer(b, t));
      }),
      long = quand(LONGTEMPS, () => {
        if (!auTravail.has(btn))
          mot = message({
            etat: 'en-cours',
            titre: 'En cours…',
            detail: 'C’est plus long que d’habitude, ça continue.'
          });
      }),
      fin = () => {
        roue();
        long();
        mot?.fermer();
        tenus.delete(cle);
        tous().forEach(lacher);
      };
    return travail.then(
      r => (fin(), r),
      e => {
        fin();
        throw e;
      }
    );
  }
  /* lance le geste d'un bouton ; s'il rend une promesse, le bouton est tenu jusqu'à sa fin */
  let ferme = null; // le panneau que ce clic même vient de fermer : son bouton agit quand même
  function lancerGeste(btn, faire) {
    // déjà parti, ou le second appui d'un double toucher sur un panneau qui se ferme
    const d = btn.closest('dialog[data-sortie]');
    if (tenu(btn) || (d && d !== ferme)) return;
    const r = faire();
    if (r && typeof r.then === 'function') tenir(btn, r);
    return r;
  }
  /* un formulaire qui part au serveur : son bouton est tenu, et il ne part qu'une fois */
  function envoyerForm(f, faire) {
    const b = envoi(f);
    return b ? lancerGeste(b, faire) : faire();
  }
  /* Un interrupteur enregistré par le serveur : il bascule tout de suite et le reste, même si la page se redessine.
     Touché plusieurs fois, seul le dernier choix compte ; un refus le ramène là où le serveur l'a laissé.
     Rend vrai quand c'est enregistré, rien si un choix plus récent a pris la suite. */
  const bascules = new Map(),
    signeCase = i => JSON.stringify([i.name, Object.assign({}, i.dataset)]);
  const casesDe = (cle, el = doc) => $$('input[type="checkbox"]', el).filter(i => signeCase(i) === cle);
  async function bascule(i, travail) {
    const cle = signeCase(i),
      b = bascules.get(cle) || { n: 0, file: Promise.resolve(), sur: !i.checked };
    bascules.set(cle, b);
    const n = ++b.n,
      voulu = (b.voulu = i.checked),
      roue = setTimeout(() => {
        b.roue = true;
        remettreTenus(doc);
      }, SEUIL),
      tour = b.file.then(async () => {
        if (n !== b.n) return;
        await travail(voulu);
        b.sur = voulu;
      });
    b.file = tour.catch(() => {});
    try {
      await tour;
      return n === b.n || undefined;
    } catch (e) {
      if (n !== b.n) return;
      casesDe(cle).forEach(x => (x.checked = b.sur));
      throw e;
    } finally {
      clearTimeout(roue);
      if (n === b.n) {
        bascules.delete(cle);
        casesDe(cle).forEach(x => x.closest('.interrupteur')?.removeAttribute('aria-busy'));
      }
    }
  }
  async function occupe(btn, travail, textes = {}) {
    if (auTravail.has(btn)) return;
    auTravail.add(btn);
    btn.dataset.tenu = ''; // enfoncé dès le toucher
    const nom = btn.querySelector('.bouton__nom') || btn;
    const avant = nom.textContent;
    const largeur = btn.offsetWidth;
    btn.style.minWidth = largeur + 'px'; // le bouton ne change pas de taille sous le doigt
    const montre = setTimeout(() => {
      btn.setAttribute('aria-busy', 'true');
      nom.textContent = textes.enCours || 'En cours…';
    }, SEUIL);
    const suivi = suivre(textes.enCours || 'En cours…');
    const fini = () => {
      clearTimeout(montre);
      suivi.fin();
      auTravail.delete(btn);
      if (!tenu(btn)) delete btn.dataset.tenu;
      btn.removeAttribute('aria-busy');
    };
    try {
      const r = await travail(suivi.avance);
      fini();
      btn.dataset.etat = 'reussi';
      nom.textContent = textes.reussi || 'C’est fait';
      vibre(12);
      setTimeout(() => {
        delete btn.dataset.etat;
        nom.textContent = avant;
        btn.style.minWidth = '';
      }, textes.duree || 1600);
      return r;
    } catch (e) {
      fini();
      nom.textContent = avant;
      btn.style.minWidth = '';
      throw e;
    }
  }

  /* ---------- Maintenir 1,2 s pour une action définitive ---------- */
  let maintien = null;
  function debutMaintien(btn) {
    if (btn.dataset.etat === 'fait') return;
    const nom = btn.querySelector('.bouton__nom');
    btn.dataset.etat = 'maintien';
    btn._avant = btn._avant || nom?.textContent;
    if (nom) nom.textContent = btn.dataset.pendant || 'Garde le doigt appuyé…';
    maintien = {
      btn,
      t: setTimeout(() => {
        btn.dataset.etat = 'fait';
        if (nom) nom.textContent = btn.dataset.fait || 'Supprimé';
        const p = btn.querySelector('.picto');
        if (p) p.outerHTML = picto('cocher');
        vibre(20);
        maintien = null;
        btn.dispatchEvent(new CustomEvent('maintenu', { bubbles: true }));
      }, 1200)
    };
  }
  function finMaintien() {
    if (!maintien) return;
    clearTimeout(maintien.t);
    const { btn } = maintien;
    delete btn.dataset.etat;
    const nom = btn.querySelector('.bouton__nom');
    if (nom && btn._avant) nom.textContent = btn._avant;
    maintien = null;
  }

  /* ---------- Champs : erreur qui secoue et explique, réussite ---------- */
  function erreur(champ, texte) {
    champ.dataset.etat = 'erreur';
    const aide = champ.querySelector('.champ__aide');
    if (aide && texte) aide.textContent = texte;
    champ.querySelector('.champ__saisie')?.setAttribute('aria-invalid', 'true');
    delete champ.dataset.secoue;
    void champ.offsetWidth;
    champ.dataset.secoue = '';
    vibre([10, 40, 10]);
  }
  function valide(champ, texte) {
    champ.dataset.etat = 'reussi';
    champ.querySelector('.champ__saisie')?.removeAttribute('aria-invalid');
    const aide = champ.querySelector('.champ__aide');
    if (aide && texte !== undefined) aide.textContent = texte;
  }

  /* Date de naissance : trois cases, on passe seul de l'une à l'autre, l'âge s'affiche */
  function majNaissance(g) {
    const [j, m, a] = $$('input', g).map(i => parseInt(i.value, 10));
    const aide = g.parentElement.querySelector('.champ__aide');
    if (!aide) return;
    if (j && m && a && a > 1900) {
      const n = new Date(a, m - 1, j);
      const auj = new Date();
      let age = auj.getFullYear() - a - (auj < new Date(auj.getFullYear(), m - 1, j) ? 1 : 0);
      aide.textContent = n.getDate() === j ? `${age} ans` : 'Cette date n’existe pas.';
    } else aide.textContent = aide.dataset.defaut || '';
  }

  /* ---------- Listes déroulantes et menus ---------- */
  function fermeTout(sauf) {
    $$('.deroulante[data-ouvert], .menu[data-ouvert]').forEach(e => {
      if (e === sauf) return;
      delete e.dataset.ouvert;
      const b = e.classList.contains('menu')
        ? doc.querySelector(`[aria-controls="${e.id}"]`)
        : e.querySelector('.deroulante__bouton');
      b?.setAttribute('aria-expanded', 'false');
    });
  }
  function ouvreMenu(btn) {
    const m = doc.getElementById(btn.getAttribute('aria-controls'));
    if (!m) return;
    const ouvert = m.hasAttribute('data-ouvert');
    fermeTout();
    if (ouvert) return;
    const r = btn.getBoundingClientRect();
    m.style.position = 'fixed';
    m.dataset.ouvert = '';
    const w = m.offsetWidth;
    const h = m.offsetHeight;
    const aDroite = r.left + w > innerWidth - 8;
    const enHaut = r.bottom + 8 + h > innerHeight - 8;
    m.style.left = Math.max(8, aDroite ? r.right - w : r.left) + 'px';
    m.style.top = (enHaut ? r.top - 8 - h : r.bottom + 8) + 'px';
    m.style.transformOrigin = `${aDroite ? 'right' : 'left'} ${enHaut ? 'bottom' : 'top'}`;
    btn.setAttribute('aria-expanded', 'true');
    m.querySelector('button, a')?.focus({ preventScroll: true });
  }

  /* ---------- Panneaux du bas et fenêtres ---------- */
  /* Tant qu'un panneau ou une fenêtre est ouvert, l'appli derrière ne bouge plus : ni défilement (le style
     fige la page), ni geste qui déborde du panneau (iOS le passe à la page), ni changement d'écran caché dessous. */
  const ouvertA = new WeakMap();
  const defileIci = (el, d) => {
    for (; el && el !== d.parentElement; el = el.parentElement) {
      if (el.matches('input[type="range"]')) return true;
      const s = getComputedStyle(el);
      if (/auto|scroll/.test(s.overflowY) && el.scrollHeight > el.clientHeight) return true;
      if (/auto|scroll/.test(s.overflowX) && el.scrollWidth > el.clientWidth) return true;
    }
    return false;
  };
  function figer(d) {
    const racine = doc.documentElement;
    // la barre de défilement d'un ordinateur garde sa place : la page ne se décale pas
    if (innerWidth > racine.clientWidth) racine.style.scrollbarGutter = 'stable';
    if (!ouvertA.has(d)) {
      d.addEventListener(
        'touchmove',
        e => {
          if (e.touches.length === 1 && e.cancelable && !defileIci(e.target, d)) e.preventDefault();
        },
        { passive: false }
      );
      d.addEventListener('close', () => {
        if (!doc.querySelector('dialog[open]')) racine.style.scrollbarGutter = '';
      });
    }
    ouvertA.set(d, performance.now());
  }
  // le geste « retour » : le panneau se ferme avec l'écran qu'il recouvrait (un panneau tout juste ouvert reste)
  addEventListener('hashchange', () =>
    $$('dialog[open]').forEach(d => {
      if (performance.now() - (ouvertA.get(d) || 0) > 400) fermer(d);
    })
  );
  /* Le modèle commun des volets (24/12/2026) : les champs qui se suivent forment un bloc, et seul le bouton qui
     enregistre reste en bas, toujours visible. Le reste du pied (retirer, revenir…) passe au-dessus de lui. */
  function volet(d) {
    const corps = d.querySelector('.panneau__corps'),
      pied = corps.querySelector(':scope > .panneau__pied'),
      CHAMP = '.champ, .dj-champs-2, .bv-champs-2, .pi-deux, .pi-trois',
      champ = x => x.matches(CHAMP) && (x.matches('.champ') || !!x.querySelector(':scope > .champ'));
    $$('form, .dj-feuille, .bv-feuille, .pi-form, [data-si], [data-unite]', corps).forEach(z => {
      let bloc = null;
      [...z.children].forEach(x => {
        if (!champ(x)) return (bloc = null);
        if (!bloc) {
          bloc = doc.createElement('div');
          bloc.className = 'champs';
          x.before(bloc);
        }
        bloc.append(x);
      });
    });
    $$('.champs', corps).forEach(b => {
      const c = b.querySelector('.champ');
      if (c) c.dataset.premier = '';
    });
    if (!pied) return;
    if (!pied.querySelector('.bouton--principal')) {
      const l = $$('form [type="submit"].bouton--principal', corps);
      if (l.length === 1) {
        const f = l[0].form;
        if (!f.id) f.id = d.id + '-formulaire';
        l[0].setAttribute('form', f.id); // hors du formulaire dans la page, il l'envoie toujours
        pied.append(l[0]);
      }
    }
    [...pied.children].forEach(x => {
      if (!x.matches('.bouton--principal') && !x.querySelector('.bouton--principal')) pied.before(x);
    });
    if (!pied.children.length) pied.remove();
  }
  /* le bouton qui envoie un formulaire, même rangé dans le pied du volet */
  const envoi = f => [...f.elements].find(b => b.type === 'submit');
  function ouvrir(d) {
    if (typeof d === 'string') d = doc.getElementById(d);
    if (!d) return;
    delete d.dataset.sortie; // rouvert pendant sa sortie : il reste ouvert
    if (d.open) return;
    figer(d);
    d.showModal();
    // le navigateur vise la croix et l'entoure : on part du titre, lu en premier, sans rien entourer
    const titre = d.querySelector('.panneau__titre');
    if (titre && doc.activeElement && doc.activeElement.matches('.panneau__corps, .panneau__tete button')) {
      titre.tabIndex = -1;
      titre.focus({ preventScroll: true });
    }
  }
  function fermer(d) {
    if (!d || !d.open || d.dataset.sortie !== undefined) return;
    if (reduit()) return d.close();
    d.dataset.sortie = '';
    const fin = e => {
      if (e.target !== d) return; // l'animation d'un élément du panneau ne le ferme pas
      d.removeEventListener('animationend', fin);
      if (d.dataset.sortie === undefined) return;
      delete d.dataset.sortie;
      d.style.transform = '';
      d.close();
    };
    d.addEventListener('animationend', fin);
  }
  /* Kō, la mascotte : une scène par état vide. Le coup de pinceau prend la couleur de l'appli.
     Les dessins sont servis par /css/ko/ ; décoratif, le texte de l'état dit tout. */
  const SCENES = {
    joueur: '13-dossier-joueur',
    groupe: '06-banc-vide',
    message: '01-banc-telephone',
    agenda: '03-agenda-vierge',
    argent: '21-caisse-vide',
    cloche: '18-transat-ferme',
    recherche: '23-main-tendue',
    cours: '22-affiche-de-stage',
    statistiques: '16-graphique-plat',
    trophee: '05-etagere-trophees',
    tableau: '04-tableau-de-tirage',
    terrain: '02-terrain-desert',
    jouer: '20-chrono-sifflet',
    club: '17-porte-de-club',
    cadenas: '17-porte-de-club',
    reglages: '11-carnet-vierge',
    attention: '19-tv-debranchee',
    cocher: '08-tout-est-fait'
  };
  function ko(quoi) {
    const s = SCENES[quoi];
    return s
      ? `<span class="ko" aria-hidden="true" style="--trait:url(/css/ko/ko-${s}-pinceau.webp)"><img src="/css/ko/ko-${s}.webp" alt="" width="152" height="152" decoding="async"></span>`
      : '';
  }

  /* Glisser le panneau vers le bas pour le fermer */
  let tire = null;
  function debutTire(e, p) {
    tire = { p, y0: e.clientY, dy: 0, t0: performance.now() };
    p.style.transition = 'none';
  }
  function suitTire(e) {
    if (!tire) return;
    tire.dy = Math.max(0, e.clientY - tire.y0);
    tire.p.style.transform = `translateY(${tire.dy}px)`;
  }
  function finTire() {
    if (!tire) return;
    const { p, dy, t0 } = tire;
    const vite = dy / (performance.now() - t0) > 0.5;
    p.style.transition = 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)';
    if (dy > p.offsetHeight / 3 || (vite && dy > 24)) {
      p.style.transform = 'translateY(100%)';
      setTimeout(() => {
        p.style.transition = '';
        p.style.transform = '';
        p.close();
      }, 260);
    } else p.style.transform = '';
    tire = null;
  }

  /* ---------- Messages : un seul à la fois, qui se transforme (règle 18) ---------- */
  const SIGNES = {
    'en-cours': 'chargement',
    reussi: 'cocher',
    erreur: 'fermer',
    attention: 'attention',
    info: 'info',
    annulable: 'annuler',
    'hors-ligne': 'horsligne'
  };
  let courant = null;
  function zoneMessages() {
    let z = doc.querySelector('.messages');
    if (!z) {
      z = doc.createElement('div');
      z.className = 'messages';
      doc.body.appendChild(z);
    }
    return z;
  }
  /* un message peut citer un nom saisi par quelqu'un : toujours du texte, jamais du HTML */
  const texte = s =>
    String(s ?? '').replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  /* « C'est fait » seulement quand le serveur l'a dit. L'appli qui enregistre derrière l'écran ouvre un guichet :
     guichet(enCours) rend la fonction à appeler à chaque issue, 'ok', 'refus' ou 'attente' (gardé, pas encore parti). */
  let confirmation = null,
    dernier = null;
  function guichet(enCours) {
    const l = [];
    confirmation = () => (enCours() ? new Promise(ok => l.push(ok)) : null);
    return issue => l.splice(0).forEach(f => f(issue));
  }
  function message(o) {
    const p = o.etat === 'reussi' && !o.local && confirmation && confirmation();
    if (o.etat === 'erreur') dernier = null; // un refus se lit : l'issue d'un autre enregistrement ne le remplace pas
    return p ? messageConfirme(o, p) : poserMessage(o);
  }
  /* rien sous 1 s (l'écran, lui, a déjà changé), puis « Enregistrement… », puis la réussite ou ce qui l'empêche */
  function messageConfirme(o, p) {
    const moi = (dernier = {}),
      dire = x => (h = poserMessage(Object.assign({}, o, action, x))),
      h0 = {
        el: null,
        maj: n => message(Object.assign({}, o, n)),
        fermer: () => (dernier = null),
        pause() {},
        reprend() {}
      },
      action = o.action && { action: { nom: o.action.nom, faire: x => ((dernier = null), o.action.faire?.(x)) } };
    let h = h0;
    const attente = setTimeout(
        () => dernier === moi && dire({ etat: 'en-cours', titre: 'Enregistrement…', detail: o.titre, duree: 0 }),
        SEUIL
      ),
      long = setTimeout(
        () =>
          dernier === moi &&
          h !== h0 &&
          courant === h &&
          dire({
            etat: 'en-cours',
            titre: 'Enregistrement…',
            detail: 'C’est plus long que d’habitude, ça continue.',
            duree: 0
          }),
        LONGTEMPS
      );
    p.then(issue => {
      clearTimeout(attente);
      clearTimeout(long);
      if (dernier !== moi) return; // annulé, ou un message plus récent a pris sa place
      dernier = null;
      if (issue === 'ok') dire({});
      else if (issue === 'attente')
        dire({
          etat: 'hors-ligne',
          titre: 'Pas encore enregistré',
          detail: 'Gardé sur cet appareil : ça partira tout seul.',
          duree: 5000
        });
      else h.fermer();
    });
    return {
      get el() {
        return h.el;
      },
      maj: n => h.maj(n),
      fermer: () => {
        if (dernier === moi) dernier = null;
        h.fermer();
      },
      pause: () => h.pause(),
      reprend: () => h.reprend()
    };
  }
  function poserMessage(o) {
    const z = zoneMessages();
    let el = courant?.el;
    const neuf = !el;
    if (neuf) {
      el = doc.createElement('div');
      el.className = 'message';
      z.appendChild(el);
      el.addEventListener('pointerenter', () => courant?.pause());
      el.addEventListener('pointerleave', () => courant?.reprend());
      el.addEventListener('focusin', () => courant?.pause());
      el.addEventListener('focusout', () => courant?.reprend());
    }
    el.dataset.etat = o.etat || 'info';
    el.setAttribute('role', o.etat === 'erreur' ? 'alert' : 'status');
    el.innerHTML =
      `<span class="message__signe">${picto(SIGNES[o.etat] || 'info')}</span>` +
      `<span class="message__textes"><span class="message__titre">${texte(o.titre)}</span>` +
      (o.detail ? `<span class="message__detail">${texte(o.detail)}</span>` : '') +
      '</span>' +
      (o.action
        ? `<button class="bouton bouton--petit message__action" type="button">${texte(o.action.nom)}</button>`
        : '');
    if (o.action) el.querySelector('.message__action').onclick = () => o.action.faire?.(courant);
    if (!reduit()) {
      delete el.dataset.entree;
      delete el.dataset.morph;
      void el.offsetWidth;
      el.dataset[neuf ? 'entree' : 'morph'] = '';
    }
    clearTimeout(courant?.t);
    const duree =
      o.duree ?? (o.etat === 'en-cours' || o.etat === 'erreur' || o.etat === 'hors-ligne' ? 0 : o.action ? 5000 : 3500);
    let reste = duree;
    let debut = Date.now();
    const h = {
      el,
      t: null,
      maj: n => message(Object.assign({}, o, n)),
      fermer: () => {
        clearTimeout(h.t);
        if (courant !== h) return;
        courant = null;
        if (reduit()) return el.remove();
        el.dataset.sortie = '';
        el.addEventListener('animationend', () => el.remove(), { once: true });
      },
      pause: () => {
        clearTimeout(h.t);
        reste -= Date.now() - debut;
      },
      reprend: () => {
        if (!duree) return;
        debut = Date.now();
        h.t = setTimeout(h.fermer, Math.max(1200, reste));
      }
    };
    courant = h;
    if (duree) h.t = setTimeout(h.fermer, duree);
    // vivant.js y pose l'anneau du temps qui reste
    doc.dispatchEvent(new CustomEvent('message-pose', { detail: { el, duree, annuler: o.action?.nom === 'Annuler' } }));
    return h;
  }
  /* Un seul message pour une opération : en cours, puis réussi ou erreur */
  async function promesse(travail, t) {
    let m = null;
    const attente = setTimeout(() => (m = message({ etat: 'en-cours', titre: t.enCours })), SEUIL),
      dire = o => (clearTimeout(attente), m ? m.maj(o) : message(o));
    try {
      const r = await travail();
      dire({ etat: 'reussi', titre: t.reussi, detail: t.detailReussi, duree: undefined });
      return r;
    } catch (e) {
      dire({
        etat: 'erreur',
        titre: t.erreur,
        detail: t.detailErreur || 'Rien n’a été perdu.',
        action: t.reessayer ? { nom: 'Réessayer', faire: () => promesse(travail, t) } : null
      });
      throw e;
    }
  }

  /* ---------- Chiffres qui roulent (règle 21) ---------- */
  function roule(el, valeur) {
    const txt = String(valeur);
    el.setAttribute('aria-label', txt);
    el.classList.add('roule');
    const pos = $$('.roule__pos', el);
    if (pos.length !== txt.length) {
      el.innerHTML = [...txt]
        .map(
          () =>
            `<span class="roule__pos" aria-hidden="true"><span class="roule__col">${'0123456789'
              .split('')
              .map(c => `<span>${c}</span>`)
              .join('')}</span></span>`
        )
        .join('');
      void el.offsetWidth;
    }
    $$('.roule__col', el).forEach((c, i) => c.style.setProperty('--d', /\d/.test(txt[i]) ? txt[i] : 0));
  }

  /* ---------- Calendrier ---------- */
  const MOIS = [
    'Janvier',
    'Février',
    'Mars',
    'Avril',
    'Mai',
    'Juin',
    'Juillet',
    'Août',
    'Septembre',
    'Octobre',
    'Novembre',
    'Décembre'
  ];
  function calendrier(el, o) {
    const etat = (el._cal = Object.assign(el._cal || {}, o));
    const { annee, mois } = etat;
    const premier = (new Date(annee, mois, 1).getDay() + 6) % 7;
    const nb = new Date(annee, mois + 1, 0).getDate();
    const auj = new Date();
    let h = `<div class="calendrier__tete"><button class="bouton-picto bouton-picto--plat" type="button" data-cal="-1" aria-label="Mois précédent">${picto('gauche')}</button><span>${MOIS[mois]} ${annee}</span><button class="bouton-picto bouton-picto--plat" type="button" data-cal="1" aria-label="Mois suivant">${picto('droite')}</button></div><div class="calendrier__grille">`;
    h += ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim']
      .map(j => `<span class="calendrier__jour-sem">${j}</span>`)
      .join('');
    h += '<span class="jour jour--vide"></span>'.repeat(premier);
    for (let j = 1; j <= nb; j++) {
      const a = [];
      if (auj.getFullYear() === annee && auj.getMonth() === mois && auj.getDate() === j) a.push('aria-current="date"');
      if (etat.choisi === j) a.push('aria-pressed="true"');
      if (etat.seances?.includes(j)) a.push('data-seance');
      if (etat.indispo?.includes(j)) a.push('aria-disabled="true"');
      h += `<button class="jour" type="button" data-jour="${j}" ${a.join(' ')}>${j}</button>`;
    }
    el.innerHTML = h + '</div>';
  }

  /* ---------- Une ligne retirée garde sa place, le temps d'annuler (règle 19) ---------- */
  function retirer(ligne, o = {}) {
    const h = ligne.offsetHeight;
    const garde = ligne.innerHTML;
    ligne.style.minHeight = h + 'px';
    ligne.dataset.retiree = '';
    ligne.innerHTML = `<span class="ligne__textes"><span class="t-petit">${o.texte || 'Retiré'}</span><span class="t-petit t-second">Encore 5 s pour revenir</span></span><button class="bouton bouton--discret bouton--petit" type="button">${picto('annuler')}<span>Annuler</span></button>`;
    let fini = false;
    const t = setTimeout(() => {
      fini = true;
      const referme = () => {
        ligne.animate(
          [
            { height: h + 'px', opacity: 1 },
            { height: '0px', opacity: 0, marginBlock: '0px', paddingBlock: '0px' }
          ],
          { duration: reduit() ? 1 : 200, easing: 'ease-out' }
        ).onfinish = () => {
          ligne.remove();
          o.fait?.();
        };
      };
      // jamais sous le pointeur : on attend qu'il soit parti
      if (ligne.matches(':hover')) ligne.addEventListener('pointerleave', referme, { once: true });
      else referme();
    }, 5000);
    ligne.querySelector('button').onclick = e => {
      e.stopPropagation();
      if (fini) return;
      clearTimeout(t);
      delete ligne.dataset.retiree;
      ligne.innerHTML = garde;
      ligne.style.minHeight = '';
      o.annule?.();
    };
  }

  /* ---------- Délégation des évènements ---------- */
  doc.addEventListener('click', e => {
    const t = e.target;
    const seg = t.closest('.segment');
    if (seg && !seg.querySelector('input')) choisirSegment(seg);

    const ob = t.closest('.onglet-bas');
    if (ob && ob.closest('.barre-bas')) {
      const b = ob.closest('.barre-bas');
      if (ob.tagName === 'BUTTON' || ob.getAttribute('href') === '#') e.preventDefault();
      etaler(b, () => allumerOnglet(b, ob));
      majBarre(b);
      vibre(6);
    }

    const rep = t.closest('[data-replier]');
    if (rep) {
      const l = rep.closest('.laterale');
      const r = l.toggleAttribute('data-repliee');
      rep.setAttribute('aria-expanded', String(!r));
    }

    const on = t.closest('.dossier__onglet');
    if (on) {
      const h = on.closest('.dossier__onglets');
      choisir(h, '.dossier__onglet', 'aria-selected', on);
      noterGeste(h.nextElementSibling?.matches('.dossier__panneau') ? h.nextElementSibling : null);
    }

    activer(t, e);

    const fi = t.closest('.filtre');
    if (fi) {
      const g = fi.closest('.filtres');
      if (g?.hasAttribute('data-un-seul'))
        choisir(g, '.filtre', fi.hasAttribute('aria-checked') ? 'aria-checked' : 'aria-pressed', fi);
      else fi.setAttribute('aria-pressed', String(fi.getAttribute('aria-pressed') !== 'true'));
    }

    const cr = t.closest('.creneau');
    if (cr && !cr.disabled) {
      const g = cr.parentElement;
      $$('.creneau', g).forEach(o => o.setAttribute('aria-pressed', String(o === cr)));
    }

    const eff = t.closest('.recherche__effacer');
    if (eff) {
      const i = eff.closest('.recherche').querySelector('input');
      i.value = '';
      i.dispatchEvent(new Event('input', { bubbles: true }));
      i.focus();
    }

    const pm = t.closest('.plus-moins [data-pas]');
    if (pm) {
      const g = pm.closest('.plus-moins');
      const v = g.querySelector('.plus-moins__valeur');
      const n = Math.min(
        +(g.dataset.max ?? 99),
        Math.max(+(g.dataset.min ?? 0), +(v.getAttribute('aria-label') ?? v.textContent) + +pm.dataset.pas)
      );
      roule(v, n);
      g.querySelector('[data-pas="-1"]').disabled = n <= +(g.dataset.min ?? 0);
      g.querySelector('[data-pas="1"]').disabled = n >= +(g.dataset.max ?? 99);
    }

    const dr = t.closest('.deroulante__bouton');
    if (dr) {
      const d = dr.closest('.deroulante');
      const ouvert = d.hasAttribute('data-ouvert');
      fermeTout();
      if (!ouvert) {
        d.dataset.ouvert = '';
        dr.setAttribute('aria-expanded', 'true');
      }
      return;
    }
    const opt = t.closest('.deroulante .option');
    if (opt) {
      const d = opt.closest('.deroulante');
      $$('.option', d).forEach(o => o.setAttribute('aria-selected', String(o === opt)));
      d.querySelector('.champ__saisie').value = opt.dataset.valeur ?? opt.textContent.trim();
      fermeTout();
      d.querySelector('.deroulante__bouton').focus();
      return;
    }

    const mb = t.closest('[aria-haspopup="menu"][aria-controls]');
    if (mb) return ouvreMenu(mb);
    if (t.closest('.menu .action-menu')) return fermeTout();
    if (!t.closest('.menu, .deroulante')) fermeTout();

    const ouv = t.closest('[data-ouvrir]');
    if (ouv) ouvrir(ouv.dataset.ouvrir);
    const fe = t.closest('[data-fermer]');
    if (fe) {
      const d = fe.closest('dialog');
      if (d && d.open && d.dataset.sortie === undefined) {
        ferme = d;
        setTimeout(() => (ferme = null));
      }
      fermer(d);
    }
    if (t.tagName === 'DIALOG' && t.open) {
      // clic sur le voile, hors du panneau
      const r = t.getBoundingClientRect();
      if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) fermer(t);
    }

    const cal = t.closest('[data-cal]');
    if (cal) {
      const el = cal.closest('.calendrier');
      const c = el._cal;
      const m = c.mois + +cal.dataset.cal;
      calendrier(el, { mois: (m + 12) % 12, annee: c.annee + Math.floor(m / 12), choisi: null });
    }
    const jr = t.closest('.calendrier .jour[data-jour]');
    if (jr && jr.getAttribute('aria-disabled') !== 'true')
      calendrier(jr.closest('.calendrier'), { choisi: +jr.dataset.jour });
  });

  doc.addEventListener('change', e => {
    const g = e.target.closest('.segments');
    if (g) majSegments(g, true);
  });

  doc.addEventListener('input', e => {
    const i = e.target;
    const g = i.closest('.naissance');
    if (g) {
      i.value = i.value.replace(/\D/g, '').slice(0, +i.maxLength || 4);
      if (i.value.length >= (+i.maxLength || 4)) {
        const suiv = $$('input', g)[$$('input', g).indexOf(i) + 1];
        suiv?.focus();
      }
      majNaissance(g);
    }
    const ch = i.closest('.champ[data-etat="erreur"]');
    if (ch && i.closest('.champ__boite')) {
      // pendant la frappe, on retire l'erreur sans punir avant la fin
      delete ch.dataset.etat;
      i.removeAttribute('aria-invalid');
      const aide = ch.querySelector('.champ__aide');
      if (aide) aide.textContent = aide.dataset.defaut || '';
    }
  });
  doc.addEventListener('keydown', e => {
    const i = e.target;
    if (e.key === 'Backspace' && i.closest?.('.naissance') && !i.value) {
      const l = $$('input', i.closest('.naissance'));
      l[l.indexOf(i) - 1]?.focus();
    }
    if (e.key === 'Escape') fermeTout();
    // flèches dans les segments et les onglets dossier
    if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && i.closest?.('.segments, .dossier__onglets')) {
      const l = $$(i.closest('.segments') ? '.segment' : '.dossier__onglet', i.closest('.segments, .dossier__onglets'));
      const n = l[(l.indexOf(i) + (e.key === 'ArrowRight' ? 1 : -1) + l.length) % l.length];
      n.focus();
      n.click();
    }
    if ((e.key === ' ' || e.key === 'Enter') && i.closest?.('.maintenir') && !e.repeat) {
      e.preventDefault();
      debutMaintien(i.closest('.maintenir'));
    }
  });
  doc.addEventListener('keyup', e => {
    if (e.key === ' ' || e.key === 'Enter') finMaintien();
  });

  doc.addEventListener('pointerdown', e => {
    const m = e.target.closest('.maintenir');
    if (m && e.button === 0) {
      m.setPointerCapture?.(e.pointerId);
      debutMaintien(m);
    }
    const p = e.target.closest('.panneau__poignee, .panneau__tete');
    if (p && !e.target.closest('button')) debutTire(e, p.closest('dialog'));
  });
  doc.addEventListener('pointermove', suitTire);
  ['pointerup', 'pointercancel'].forEach(ev =>
    doc.addEventListener(ev, () => {
      finMaintien();
      finTire();
    })
  );
  doc.addEventListener(
    'cancel',
    e => {
      // Échap : fermeture animée plutôt que sèche
      if (e.target.tagName === 'DIALOG') {
        e.preventDefault();
        fermer(e.target);
      }
    },
    true
  );

  /* ---------- Redessiner sans saut : la sélection glisse de l'ancien élément au nouveau ----------
     Les écrans sont redessinés en entier. On note donc où sont les sélections avant, et après le dessin
     une pastille part de là pour rejoindre la nouvelle. Les bandes qui défilent gardent leur position.
     Usage : const finir = Socle.avantDessin(racine, 'écran'); …dessin…; Socle.init(racine); finir('écran'); */
  // le menu d'ordinateur n'y est pas : on y passe du survol à l'actif, sans pastille (choix de Baptiste, 22/12/2026)
  const GLISSENT = [
    ['.dossier__onglets', '.dossier__onglet', '[aria-selected="true"]'],
    ['.etapes', '.etape', '[aria-current="step"]'],
    ['.filtres', '.filtre', '[aria-pressed="true"], [aria-checked="true"]'],
    ['.dj-jours', '.jour-sem', '[aria-pressed="true"]'],
    ['.bv-jours', '.jour-sem', '[aria-pressed="true"]'],
    // un répertoire a un bloc par lettre : la pastille passe de l'un à l'autre
    ['.repertoire__liste, .liste:not(.repertoire__bloc)', '.ligne', '[aria-selected="true"]']
  ];
  const choisisDe = (hote, item, etat) => $$(item, hote).filter(x => x.matches(etat));
  const place = (el, hote) => {
    const a = el.getBoundingClientRect(),
      b = hote.getBoundingClientRect();
    return { x: a.left - b.left + hote.scrollLeft, y: a.top - b.top + hote.scrollTop, l: a.width, h: a.height };
  };
  const identite = el => {
    const d = el.dataset;
    return el.getAttribute('href') || d.id || d.v || d.valeur || el.textContent.trim();
  };
  /* l'élément cliqué garde l'allure qu'il avait sous la souris jusqu'à ce que la pastille le recouvre :
     sans cela le survol s'éteint au clic, puis la sélection se rallume, et l'œil voit un clignotement */
  let touche = null;
  window.addEventListener(
    'click',
    e => {
      const el = e.target.closest?.(GLISSENT.map(g => g[1]).join());
      if (!el) return (touche = null);
      const s = getComputedStyle(el);
      touche = { id: identite(el), fond: s.backgroundColor, encre: s.color, t: performance.now() };
    },
    true
  );
  function avantDessin(racine, ecran) {
    const notes = new Map(),
      defile = new Map(),
      segs = new Map();
    GLISSENT.forEach(([h, item, etat], g) =>
      $$(h, racine).forEach((hote, i) => {
        if (hote.scrollLeft) defile.set(g + ':' + i, hote.scrollLeft);
        const l = choisisDe(hote, item, etat),
          course = hote._course;
        if (l.length === 1 && l[0].offsetWidth)
          notes.set(g + ':' + i, { id: identite(l[0]), course, ...place(course ? course.p : l[0], hote) });
      })
    );
    $$('.segments', racine).forEach((s, i) => {
      const ou = ouSegment(s);
      if (ou !== null) segs.set(i + (s.getAttribute('aria-label') || ''), { ou, course: s._course });
    });
    const cur = racine.querySelector('.barre-bas__curseur'),
      barre = cur && cur.offsetWidth ? [getComputedStyle(cur).transform, cur.offsetWidth + 'px'] : null;
    return ecranApres => {
      const meme = ecran === ecranApres;
      if (meme)
        GLISSENT.forEach(([h], g) =>
          $$(h, racine).forEach((hote, i) => {
            const x = defile.get(g + ':' + i);
            if (x && !hote.scrollLeft) hote.scrollLeft = x;
          })
        );
      if (reduit()) return;
      GLISSENT.forEach(([h, item, etat], g) => {
        if (!meme) return;
        $$(h, racine).forEach((hote, i) => {
          const de = notes.get(g + ':' + i),
            l = choisisDe(hote, item, etat);
          if (!de || l.length !== 1 || !l[0].offsetWidth) return;
          const vers = place(l[0], hote),
            id = identite(l[0]),
            fait = de.course ? performance.now() - de.course.t0 : DUREE;
          // redessiné en route : la pastille continue sa course, elle ne la recommence pas
          if (de.course && de.course.id === id)
            return fait < DUREE ? glisser(hote, item, l[0], de.course.de, vers, fait) : de.course.fin();
          if (id === de.id) return;
          if (Math.abs(vers.x - de.x) + Math.abs(vers.y - de.y) > 1) glisser(hote, item, l[0], de, vers);
        });
      });
      if (meme)
        $$('.segments', racine).forEach((s, i) => {
          const de = segs.get(i + (s.getAttribute('aria-label') || '')),
            vers = s.style.getPropertyValue('--i');
          if (!de || !vers) return;
          const c = de.course,
            fait = c && c.vers === +vers ? performance.now() - c.t0 : DUREE;
          if (fait < DUREE) courirSegment(s, c.de, +vers, fait);
          else if (Math.abs(de.ou - vers) > 0.01) courirSegment(s, de.ou, +vers);
        });
      const b = racine.querySelector('.barre-bas'),
        c = b && b.querySelector('.barre-bas__curseur');
      if (c && c === cur) majBarre(b);
      else if (barre && c) {
        c.style.transition = 'none';
        [c.style.transform, c.style.width] = barre;
        void c.offsetWidth;
        c.style.transition = '';
        majBarre(b);
      }
    };
  }
  /* ---------- Répondre au toucher sans attendre le contenu ----------
     L'élément touché s'active sur place, le navigateur le montre, et l'appli ne dessine qu'ensuite. Un écran connu
     pour être long à dessiner laisse d'abord la pastille finir sa course ; le contenu d'avant reste en place, car un
     squelette montré moins d'une seconde ne serait qu'un clignotement.
     Usage : Socle.dessinerApres(fn, { cle, page, detail }) ; detail : la zone que remplit une ligne de liste. */
  let geste = null;
  const couts = {}, // écran → durée de son dernier dessin (ms)
    LONG = 50,
    COURSE = 280;
  function noterGeste(zone, sorte = 'zone') {
    geste = { zone, sorte, t: performance.now() };
  }
  function activer(t, e) {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    const lien = t.closest('.lien-menu[href^="#/"], .onglet-bas[href^="#/"]');
    if (lien) {
      const item = lien.matches('.lien-menu') ? '.lien-menu' : '.onglet-bas',
        hote = lien.closest('.laterale, .barre-bas');
      if (!hote || lien.getAttribute('aria-current') === 'page') return;
      const allume = () => {
        $$(item, hote).forEach(o => o.removeAttribute('aria-current'));
        lien.setAttribute('aria-current', 'page');
      };
      if (hote.matches('.barre-bas')) {
        etaler(hote, allume);
        majBarre(hote);
      } else allume();
      return noterGeste(null, 'page');
    }
    const ligne = t.closest('.liste a.ligne[href^="#/"]'),
      l = ligne && ligne.closest('.liste');
    if (l && !t.closest('button') && choisisDe(l, '.ligne', '[aria-selected="true"]').length === 1) {
      choisir(l, '.ligne', 'aria-selected', ligne);
      return noterGeste(null, 'detail');
    }
    const etape = t.closest('.etape'),
      jour = t.closest('.dj-jours .jour-sem, .bv-jours .jour-sem');
    if (etape?.closest('.etapes')) choisir(etape.closest('.etapes'), '.etape', 'aria-current', etape, 'step');
    else if (jour && choisisDe(jour.parentElement, '.jour-sem', '[aria-pressed="true"]').length === 1)
      choisir(jour.parentElement, '.jour-sem', 'aria-pressed', jour);
  }
  /* une image est passée à l'écran (ou presque : un onglet caché n'en reçoit pas) */
  function apresImage(f) {
    let fait = false;
    const go = () => fait || ((fait = true), f());
    if (doc.hidden) return setTimeout(go);
    requestAnimationFrame(() => setTimeout(go));
    setTimeout(go, 100);
  }
  function dessinerApres(f, o = {}) {
    if (window.Socle.pages && window.Socle.pages.occupe(() => dessinerApres(f, o))) return;
    const { cle = '', page, detail } = o;
    const g = geste && performance.now() - geste.t < 400 ? geste : null,
      mesure = () => {
        // le doigt s'est posé depuis la demande : on attend encore
        if (window.Socle.pages && window.Socle.pages.occupe(mesure)) return;
        const t = performance.now();
        f();
        couts[cle] = performance.now() - t;
      };
    geste = null;
    const zone =
      g && (g.zone || (g.sorte === 'page' ? page : g.sorte === 'detail' ? doc.querySelector(detail || 'none') : null));
    if (!zone || !zone.isConnected || !(couts[cle] > LONG)) return apresImage(mesure);
    zone.setAttribute('aria-busy', 'true');
    setTimeout(
      () => {
        zone.removeAttribute('aria-busy');
        mesure();
      },
      doc.querySelector('.glisse') ? COURSE + 20 : 30
    );
  }
  /* un seul choix dans une bande : la pastille part au toucher, avant même que l'appli redessine */
  function choisir(hote, item, etat, el, vrai = 'true') {
    // une pastille encore en route repart de là où elle est
    const avant = $$(item, hote).filter(o => o.getAttribute(etat) === vrai),
      de =
        avant.length === 1 && avant[0] !== el && avant[0].offsetWidth
          ? { id: identite(avant[0]), ...place(hote._course ? hote._course.p : avant[0], hote) }
          : null;
    $$(item, hote).forEach(o => o.setAttribute(etat, o === el ? vrai : 'false'));
    coinsPoses(hote);
    if (de && !reduit()) glisser(hote, item, el, de, place(el, hote));
  }
  function glisser(hote, item, el, de, vers, depuis = 0) {
    if (hote._course) hote._course.fin(); // une seule pastille à la fois
    el.style.transition = 'none'; // la couleur d'arrivée se lit tout de suite, pas au milieu d'un fondu
    const s = getComputedStyle(el),
      vu = touche && touche.id === identite(el) && performance.now() - touche.t < 1000 ? touche : null,
      p = doc.createElement('span');
    p.className = 'glisse';
    p.setAttribute('aria-hidden', 'true');
    if (el.classList.contains('dossier__onglet')) p.classList.add('glisse--onglet');
    p.style.cssText = `width:${vers.l}px;height:${vers.h}px;background:${s.backgroundColor};border-radius:${s.borderRadius}`;
    // le texte posé directement dans un bouton passerait sous la pastille : on lui donne sa boîte
    $$(item, hote).forEach(x =>
      [...x.childNodes].forEach(n => {
        if (n.nodeType !== 3 || !n.data.trim()) return;
        const b = doc.createElement('span');
        n.replaceWith(b);
        b.append(n);
      })
    );
    hote.append(p);
    hote.classList.add('en-glisse');
    el.dataset.arrive = '';
    // l'encre change en même temps que la pastille passe : celle de l'ancien choix s'en va, celle du nouveau arrive
    const parti = $$(item, hote).find(x => x !== el && identite(x) === de.id);
    const encre = (e, a, b) => (e.animate([{ color: a }, { color: b }], { duration: 140 }).currentTime = depuis);
    if (parti) encre(parti, s.color, getComputedStyle(parti).color);
    if (vu) {
      el.style.backgroundColor = vu.fond;
      encre(el, vu.encre, s.color);
    }
    const pose = r => ({ transform: `translate(${r.x}px, ${r.y}px)`, width: r.l + 'px', height: r.h + 'px' });
    const fin = () => {
      if (hote._course !== course) return;
      hote._course = null;
      // le vrai fond reprend la place de la pastille d'un coup : en fondu, il repartirait du transparent et clignoterait
      el.style.backgroundColor = '';
      p.remove();
      hote.classList.remove('en-glisse');
      delete el.dataset.arrive;
      void getComputedStyle(el).backgroundColor;
      el.style.transition = '';
    };
    const temps = { duration: DUREE, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)' },
      course = (hote._course = { p, de, id: identite(el), t0: performance.now() - depuis, fin });
    coinsDuPanneau(hote, de, vers, temps, depuis);
    const a = p.animate([pose(de), pose(vers)], { ...temps, fill: 'both' });
    a.currentTime = depuis;
    a.finished.then(fin, fin);
  }
  /* onglets dossier : un coin haut de la carte est carré quand l'onglet ouvert touche ce bord, arrondi sinon ;
     il s'ouvre et se ferme au passage de l'onglet, sans trou ni saut */
  function mesureCarte(hote) {
    const carte = hote.matches('.dossier__onglets') && hote.nextElementSibling;
    if (!carte || !carte.matches('.dossier__panneau')) return null;
    const r = parseFloat(getComputedStyle(carte).borderBottomLeftRadius) || 0,
      gauche = q => q.x - hote.scrollLeft,
      droite = q => carte.offsetWidth - gauche(q) - q.l;
    return { carte, r, gauche, droite, coin: d => Math.min(r, Math.max(0, d - r)) + 'px' };
  }
  function coinsPoses(hote) {
    const m = mesureCarte(hote),
      on = m && hote.querySelector('[aria-selected="true"]');
    if (!on || !on.offsetWidth) return;
    const q = place(on, hote),
      // l'onglet ouvert a défilé hors de vue : la carte garde ses deux coins ronds
      cache = m.gauche(q) + q.l <= 0 || m.droite(q) + q.l <= 0;
    m.carte.style.borderTopLeftRadius = cache ? m.r + 'px' : m.coin(m.gauche(q));
    m.carte.style.borderTopRightRadius = cache ? m.r + 'px' : m.coin(m.droite(q));
  }
  doc.addEventListener('scroll', ev => ev.target.matches?.('.dossier__onglets') && coinsPoses(ev.target), {
    capture: true,
    passive: true
  });
  function coinsDuPanneau(hote, de, vers, temps, depuis) {
    const m = mesureCarte(hote);
    if (!m) return;
    const { carte, r, gauche, droite, coin } = m;
    [
      ['borderTopLeftRadius', gauche(de), gauche(vers)],
      ['borderTopRightRadius', droite(de), droite(vers)]
    ].forEach(([cote, a, b]) => {
      if (coin(a) === coin(b)) return;
      // le coin ne bouge qu'entre une et deux fois le rayon : on place ces deux instants sur le trajet
      const etapes = [r, 2 * r].map(d => (d - a) / (b - a)).filter(t => t > 0 && t < 1);
      carte.animate(
        [0, ...etapes.sort((x, y) => x - y), 1].map(t => ({ offset: t, [cote]: coin(a + (b - a) * t) })),
        temps
      ).currentTime = depuis;
    });
  }

  /* ---------- Jour / nuit : le soleil et la lune toujours visibles, plein = actif ----------
     Barre réduite : un petit interrupteur, le picto du mode sur le curseur (composants.css). */
  /* le bouton du menu d'ordinateur, dans l'en-tête : la flèche montre où ira le bord du menu */
  const etatMenu = id => {
    const plie = doc.getElementById(id).hasAttribute('data-repliee');
    return { 'aria-expanded': String(!plie), 'aria-label': plie ? 'Agrandir le menu' : 'Réduire le menu' };
  };
  const boutonMenu = id => {
    const e = etatMenu(id);
    return `<button class="bouton-picto entete__menu" type="button" data-a="replierMenu" aria-controls="${id}" aria-expanded="${e['aria-expanded']}" aria-label="${e['aria-label']}" title="${e['aria-label']}">${picto('fleche')}</button>`;
  };
  /* sur place, sans redessiner l'en-tête : la flèche se retourne */
  function menuPlie(id) {
    const b = doc.querySelector('.entete__menu');
    if (!b) return;
    const e = etatMenu(id);
    Object.entries(e).forEach(([k, v]) => b.setAttribute(k, v));
    b.title = e['aria-label'];
  }
  function jourNuit(nuit) {
    const cote = (v, p, nom) =>
      `<span class="jour-nuit__cote" data-cote="${v}">${picto(p)}<span class="jour-nuit__nom">${nom}</span></span>`;
    return `<button class="jour-nuit" type="button" role="switch" aria-checked="${!!nuit}" aria-label="Mode nuit" title="Jour ou nuit" data-a="changerMode"><span class="jour-nuit__curseur"></span>${cote('jour', 'soleil', 'Jour')}${cote('nuit', 'lune', 'Nuit')}</button>`;
  }

  /* ---------- Le menu « Plus » du téléphone ----------
     Le compte en haut, puis les rubriques rangées en blocs, l'écran ouvert plein, le mode en bas.
     blocs : [[{ vue, picto, nom, info, vers }]] ; info ne s'affiche que si elle est connue. */
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  function menuTel({ compte, blocs, actif, nuit }) {
    const ligne = l =>
      `<a class="menu-tel__ligne" href="${esc(l.vers || '#/' + l.vue)}" data-fermer${l.vue === actif ? ' aria-current="page"' : ''}>${picto(l.picto)}<span class="menu-tel__nom">${esc(l.nom)}</span>${l.info ? `<span class="menu-tel__info">${esc(l.info)}</span>` : ''}${picto('droite', 'picto menu-tel__chevron')}</a>`;
    return `<div class="menu-tel">${compte || ''}<nav class="menu-tel__blocs" aria-label="Rubriques">${blocs
      .filter(b => b.length)
      .map(b => `<div class="menu-tel__bloc">${b.map(ligne).join('')}</div>`)
      .join('')}</nav>${jourNuit(nuit)}</div>`;
  }

  /* ---------- Squelettes : la forme de l'écran qui arrive ----------
     Mêmes boîtes, mêmes hauteurs, mêmes colonnes que le vrai contenu : rien ne saute quand il se pose. Un squelette ne se
     voit qu'après 1 s d'attente ; redessiné entre-temps, il garde son heure de départ. Au-delà de 10 s, un mot rassure. */
  let attenteDepuis = 0;
  function squelette(forme = 'page', { html = '', liste = false } = {}) {
    if (!doc.querySelector('.squelette')) attenteDepuis = performance.now();
    const ecoule = performance.now() - attenteDepuis,
      apres = ms => `animation-delay:${Math.round(ms - ecoule)}ms`,
      os = (l, h) => `<span class="os" style="--l:${l}${h ? ';--h:' + h : ''}"></span>`,
      bloc = (h, dedans = '', c = '') => `<div class="os-bloc${c ? ' ' + c : ''}" style="--haut:${h}">${dedans}</div>`,
      textes = os('55%', '0.875rem') + os('35%'),
      titre = `<div class="os-titre">${os('9rem', '1rem')}</div>`,
      ligne = rond =>
        `<div class="os-ligne">${rond ? '<span class="os os--rond"></span>' : ''}<div>${textes}</div></div>`,
      lignes = (n, rond) => `<div class="liste">${ligne(rond).repeat(n)}</div>`,
      chercher = bloc('3rem', os('40%')),
      filtres = `<div class="os-filtres">${'<span></span>'.repeat(3)}</div>`,
      chiffres = n =>
        `<div class="os-chiffres">${`<div class="os-carte">${os('60%')}${os('45%', '1.75rem')}${os('70%')}</div>`.repeat(n)}</div>`,
      carte = h => bloc(h, os('40%', '1.25rem') + os('90%') + os('70%'), 'os-bloc--carte'),
      cote = (a, b, c = '') =>
        `<div class="os-deux${c ? ' ' + c : ''}"><div class="os-pile">${a}</div><div class="os-pile">${b}</div></div>`,
      fonce = (h, dedans = '') => bloc(h, os('45%', '1.5rem') + os('60%') + dedans, 'os-bloc--carte os-bloc--fonce'),
      groupe = n =>
        `<div class="os-pile os-pile--serree">${os('5rem')}<div class="os-rangs">${`<div>${os('45%')}</div>`.repeat(n)}</div></div>`,
      fiche = `<div class="os-tete"><span class="os os--rond" style="--h:3rem"></span><div>${textes}</div></div>${carte('20rem')}${carte('24rem')}`,
      corps = {
        deux: () => cote(chercher + filtres + lignes(8, true), fiche, 'os-deux--fiche'),
        liste: () => lignes(6),
        tournois: () => titre + lignes(1) + filtres + lignes(4),
        jour: () =>
          bloc('3.25rem', '', 'os-tel') +
          cote(
            fonce('20rem', bloc('8rem')) + titre + lignes(5),
            titre + lignes(1) + titre + chiffres(2),
            'os-deux--jour'
          ),
        planning: () => bloc('3.25rem') + `<div class="os-jours">${'<span></span>'.repeat(7)}</div>` + carte('30rem'),
        bureau: () =>
          cote(
            titre + fonce('40rem', bloc('7rem') + bloc('7rem') + bloc('9rem') + bloc('9rem')),
            titre + lignes(3) + titre + chiffres(2),
            'os-deux--jour'
          ),
        terrains: () => `<div class="os-terrains">${carte('8rem').repeat(4)}</div>`,
        tournoi: () => bloc('3rem') + corps.terrains(),
        mois: () => `<div class="os-mois">${'<span></span>'.repeat(35)}</div>` + titre + lignes(1),
        reglages: () =>
          cote(
            ligne(true) + groupe(2) + groupe(3) + groupe(3),
            os('12rem', '1.5rem') + carte('30rem'),
            'os-deux--fiche'
          ),
        chiffres: () => filtres + chiffres(5) + `<div class="os-terrains">${carte('15.5rem').repeat(2)}</div>`,
        argent: () => chiffres(3) + bloc('2.75rem') + lignes(4, true),
        choix: () => titre + lignes(4),
        page: () => carte('8rem') + lignes(4)
      };
    return `<div class="squelette" role="status" aria-label="Chargement" style="${apres(SEUIL)}">${html ? (liste ? cote(chercher + filtres + lignes(8, true), html, 'os-deux--fiche') : html) : (corps[forme] || corps.page)()}<p class="squelette__long" style="${apres(LONGTEMPS)}">C’est plus long que d’habitude, ça continue.</p></div>`;
  }
  /* un panneau ou une carte attend : ouvert tout de suite, ses lignes d'abord en squelette (demande du 28/12/2026).
     Le texte est lu par les lecteurs d'écran, il ne se voit pas. */
  function attendre(texteAttente, n = 4) {
    return `<div class="squelette squelette--zone" role="status" aria-label="${texte(texteAttente)}"><div class="os-rangs">${'<div><span class="os" style="--l:45%"></span></div>'.repeat(n)}</div></div>`;
  }

  /* une rangée qui défile s'ouvre sur ce qui est choisi, jamais coupé au bord */
  function montrerChoisi(rangee) {
    if (rangee.scrollWidth <= rangee.clientWidth) return;
    const x = rangee.querySelector('[aria-checked="true"], [aria-pressed="true"], [aria-current]');
    if (!x) return;
    const a = rangee.getBoundingClientRect(),
      b = x.getBoundingClientRect();
    if (b.left < a.left || b.right > a.right) rangee.scrollLeft += b.left - a.left - (a.width - b.width) / 2;
  }

  /* ---------- Empreintes : le squelette reprend la vraie mise en page ----------
     Chaque page affichée laisse sur l'appareil la place de ses blocs (position, taille, arrondi : aucun texte) et la
     hauteur de son en-tête : un sous-titre qui arrive ne pousse pas la page. Au
     chargement suivant, le squelette les repose au même endroit. Jamais venu ici : les empreintes livrées avec l'appli
     (formes-<appli>.js, relevées sur la démonstration par ecrans/formes-releve.mjs) prennent la place, et à défaut la
     forme générale de Socle.squelette. L'écran se nomme par data-ecran, posé sur la page par la coque de l'appli. */
  const RANGES = [768, 1100], // téléphone, tablette, ordinateur
    range = l => RANGES.filter(x => l >= x).length,
    PLACE = 'socle-empreintes',
    TONS = { s: '--c-surface', c: '--c-sunken', f: '--c-structure', g: '--c-structure-raised' };
  let livrees = null, // null : pas demandées ; {} : demandées, ou rien pour cette appli
    empreintes = null;
  const lireEmpreintes = () => {
    if (!empreintes)
      try {
        empreintes = JSON.parse(localStorage.getItem(PLACE)) || {};
      } catch (e) {
        empreintes = {};
      }
    return empreintes;
  };
  const appli = page => page.id.replace('-page', '');
  const nomEmpreinte = page => `${appli(page)}/${page.dataset.ecran}/${range(innerWidth)}`;
  const visible = c => {
    const m = /rgba?\(([^)]+)\)/.exec(c),
      a = m && m[1].split(/[\s,/]+/);
    return m ? a.length < 4 || +a[3] > 0.04 : !/transparent|\/ 0\)/.test(c);
  };
  /* la zone utile d'une page, sans ses marges */
  function cadreDe(page) {
    const r = page.getBoundingClientRect(),
      c = getComputedStyle(page),
      g = parseFloat(c.paddingLeft);
    return { x: r.left + g, y: r.top + parseFloat(c.paddingTop), w: r.width - g - parseFloat(c.paddingRight) };
  }
  /* l'en-tête juste au-dessus de la page : sa hauteur sans ses marges (l'encoche change d'un appareil à l'autre) */
  const teteDe = page => page.previousElementSibling?.matches('.entete') && page.previousElementSibling;
  const hautTete = t => {
    const c = getComputedStyle(t);
    return Math.round(t.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom));
  };
  function tenirTete(page, haut) {
    const t = teteDe(page);
    if (!t) return;
    t.style.height = '';
    const d = haut && t.offsetHeight ? haut - hautTete(t) : 0;
    if (d) t.style.height = `${(getComputedStyle(t).boxSizing === 'border-box' ? t.offsetHeight : hautTete(t)) + d}px`;
  }
  /* rend { w, h, t, l } ; t : la hauteur de l'en-tête ; l : [ton, x, y, largeur, hauteur, arrondi] à la suite. Tons : s carte, c creux, f foncé, g creux
     sur foncé, t texte, u texte sur foncé, o rond, image ou bouton de couleur */
  function relever(page) {
    const o = cadreDe(page),
      limite = Math.max(1100, innerHeight * 1.5),
      sonde = doc.createElement('i'),
      tons = {},
      l = [];
    page.append(sonde);
    Object.keys(TONS).forEach(t => {
      sonde.style.background = `var(${TONS[t]})`;
      tons[getComputedStyle(sonde).backgroundColor] ??= t;
    });
    sonde.remove();
    let bas = 0,
      n = 0;
    const poser = (ton, r, coupe, rayon = 0) => {
      const x = Math.max(r.left, coupe.left),
        y = Math.max(r.top, coupe.top),
        w = Math.min(r.right, coupe.right) - x,
        h = Math.min(r.bottom, coupe.bottom) - y;
      if (w < 3 || h < 3 || y - o.y > limite || n > 220) return;
      n++;
      l.push(ton, ...[x - o.x, y - o.y, w, h, Math.min(rayon, h / 2)].map(Math.round));
    };
    const voir = (el, coupe, fonce) => {
      if (el.matches('script, style, template, dialog, .squelette, .bandeau, .ve-hors')) return;
      const c = getComputedStyle(el);
      if (c.display === 'none' || c.visibility === 'hidden' || c.position === 'fixed' || +c.opacity < 0.05) return;
      // un bouton collé au bas de l'écran dépend de sa hauteur : la page le montre elle-même pendant l'attente
      if (c.position === 'sticky' && el.hasAttribute('data-hors-forme')) return;
      const r = el.getBoundingClientRect(),
        boite = c.display !== 'contents';
      if (boite && r.width && r.height) {
        if (r.top - o.y > limite || r.left >= coupe.right || r.right <= coupe.left) return;
        bas = Math.max(bas, Math.min(r.bottom, coupe.bottom) - o.y);
        const rayon = parseFloat(c.borderTopLeftRadius) || 0,
          peint = visible(c.backgroundColor) || c.backgroundImage !== 'none',
          bord = parseFloat(c.borderTopWidth) > 0 && visible(c.borderTopColor),
          image = el.matches('svg, img, canvas, video, iframe, input, textarea, select');
        if (peint || bord || image) {
          let ton = tons[c.backgroundColor] || (r.height > 120 && peint ? 's' : 'o');
          if (image && !peint) ton = fonce ? 'u' : 't';
          if (fonce && ton !== 'f') ton = 'g';
          poser(ton, r, coupe, /%/.test(c.borderTopLeftRadius) ? r.height / 2 : rayon);
          if (ton === 'f') fonce = true;
          // un bouton, une image, une pastille : une seule forme, sans détail dedans
          if (image || (r.height < 60 && !el.matches('.ligne, .carte') && !el.querySelector('.ligne'))) return;
        }
        if (c.overflowX !== 'visible' || c.overflowY !== 'visible')
          coupe = {
            left: Math.max(coupe.left, r.left),
            right: Math.min(coupe.right, r.right),
            top: Math.max(coupe.top, r.top),
            bottom: Math.min(coupe.bottom, r.bottom)
          };
      }
      for (const e of el.childNodes) {
        if (e.nodeType === 1) voir(e, coupe, fonce);
        else if (e.nodeType === 3 && e.data.trim()) {
          const p = doc.createRange();
          p.selectNodeContents(e);
          [...p.getClientRects()].slice(0, 4).forEach(q => {
            const h = Math.max(6, q.height * 0.55),
              y = q.top + (q.height - h) / 2;
            poser(fonce ? 'u' : 't', { left: q.left, right: q.right, top: y, bottom: y + h }, coupe, h / 2);
          });
        }
      }
    };
    const tout = { left: o.x - 40, right: o.x + o.w + 40, top: -1e6, bottom: 1e6 };
    // un bandeau au-dessus de la page (hors ligne, démonstration) n'est pas sa mise en page
    const tete = [...page.children].filter(e => e.matches('.bandeau, .ve-hors'));
    if (tete.length) {
      const suite = [...page.children].find(e => !tete.includes(e) && e.getBoundingClientRect().height);
      if (suite) o.y = suite.getBoundingClientRect().top;
    }
    [...page.children].forEach(e => voir(e, tout, false));
    const t = teteDe(page);
    return { w: Math.round(o.w), h: Math.round(Math.min(bas, limite)), t: t ? hautTete(t) : 0, l };
  }
  /* pose l'empreinte dans un squelette déjà en place. Il peut n'occuper que le bas de la page (une liste sous ses
     onglets) : seuls les blocs qui commencent plus bas que lui sont repris. */
  function habiller(sq) {
    const page = sq.closest('[data-ecran]');
    if (!page || sq.dataset.pose === nomEmpreinte(page)) return;
    const nom = nomEmpreinte(page),
      e = lireEmpreintes()[nom] || (livrees && livrees[nom]);
    if (!e) return livrees || demanderFormes(page);
    tenirTete(page, e.t);
    const o = cadreDe(page),
      r = sq.getBoundingClientRect(),
      seul = [...page.children].every(x => x === sq || x.matches('.bandeau, .ve-hors')),
      dy = seul ? 0 : Math.round(r.top - o.y),
      k = o.w / e.w,
      long = sq.querySelector('.squelette__long');
    let html = '';
    for (let i = 0; i < e.l.length; i += 6) {
      const [ton, x, y, w, h, a] = e.l.slice(i, i + 6);
      if (y < dy - 4) continue;
      // un picto ou un dessin (sans arrondi, plus haut qu'une ligne de texte) ne se devine pas : un carré gris ne dit rien
      if (!a && /[tug]/.test(ton) && (h > 20 || Math.abs(w - h) < 3)) continue;
      html += `<i class="em em--${ton}" style="left:${Math.round(x * k)}px;top:${y - dy}px;width:${Math.round(w * k)}px;height:${h}px;border-radius:${a}px"></i>`;
    }
    if (!html) return;
    sq.dataset.pose = nom;
    sq.classList.add('squelette--pose');
    sq.innerHTML = `<div class="em-cadre" aria-hidden="true" style="height:${Math.max(0, e.h - dy)}px">${html}</div>`;
    if (long) sq.append(long);
  }
  /* les formes livrées ne sont lues que si l'appareil ne connaît pas encore la page : le squelette n'est montré qu'après
     1 s, elles ont le temps d'arriver */
  function demanderFormes(page) {
    livrees = {};
    const s = doc.createElement('script');
    s.src = adresse(`socle/formes-${appli(page)}.js`);
    s.onload = () => {
      livrees = window.SocleFormes || {};
      $$('.squelette').forEach(habiller);
    };
    doc.head.append(s);
  }
  let aRelever = 0;
  function retenirForme(page, essais = 0) {
    clearTimeout(aRelever);
    aRelever = setTimeout(() => {
      const nom = nomEmpreinte(page);
      if (!page.isConnected || page.querySelector('.squelette, .etat--erreur') || !page.childElementCount) return;
      // une entrée en cours déplace les blocs : on attend qu'ils soient posés
      if (
        page
          .getAnimations({ subtree: true })
          .some(a => a.playState === 'running' && a.effect.getComputedTiming().iterations !== Infinity)
      )
        return essais < 5 && retenirForme(page, essais + 1);
      const e = relever(page),
        t = lireEmpreintes(),
        a = t[nom];
      if (!e.l.length || (a && a.w === e.w && a.h === e.h && a.t === e.t && a.l.join() === e.l.join())) return;
      delete t[nom];
      t[nom] = e; // le plus récent en dernier
      Object.keys(t)
        .slice(0, -60)
        .forEach(x => delete t[x]);
      try {
        localStorage.setItem(PLACE, JSON.stringify(t));
      } catch (x) {
        /* stockage plein ou interdit : la forme livrée servira */
      }
    }, 900);
  }
  function suivreForme(el) {
    const page = el.matches?.('[data-ecran]') ? el : el.querySelector('[data-ecran]');
    if (!page) return;
    const sq = $$('.squelette', page);
    if (sq.length) return sq.forEach(habiller);
    tenirTete(page);
    retenirForme(page);
  }
  const oublierFormes = () => {
    empreintes = {};
    try {
      localStorage.removeItem(PLACE);
    } catch (e) {
      /* stockage interdit */
    }
  };

  function init(el = doc) {
    pictos(el);
    remettreTenus(el);
    suivreForme(el);
    $$('.filtres, .etapes', el).forEach(montrerChoisi);
    $$('.segments', el).forEach(g => majSegments(g));
    $$('.barre-bas', el).forEach(b => majBarre(b, false));
    $$('.dossier__onglets', el).forEach(coinsPoses);
    $$('.roule[data-valeur]', el).forEach(r => roule(r, r.dataset.valeur));
    $$('.champ__aide', el).forEach(a => (a.dataset.defaut = a.dataset.defaut ?? a.textContent));
  }
  addEventListener('resize', () => {
    $$('.barre-bas').forEach(b => majBarre(b, false));
    $$('.dossier__onglets').forEach(coinsPoses);
  });
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', () => init());
  else init();
  doc.fonts?.ready.then(() => $$('.barre-bas').forEach(b => majBarre(b, false)));

  /* redessine sur place : seuls les attributs, textes et éléments qui changent sont touchés. Les images ne se
     rechargent pas, les animations d'entrée ne rejouent pas, le champ en cours de saisie et le défilement restent. */
  function accorder(vieux, html) {
    const m = doc.createElement('template');
    m.innerHTML = html;
    egaler(vieux, m.content.firstElementChild);
    return vieux;
  }
  function egaler(a, b) {
    [...a.attributes].forEach(x => b.hasAttribute(x.name) || a.removeAttribute(x.name));
    [...b.attributes].forEach(x => a.getAttribute(x.name) !== x.value && a.setAttribute(x.name, x.value));
    if (a.localName === 'input' || a.localName === 'textarea') {
      if (a !== doc.activeElement && a.value !== b.value) a.value = b.value;
      if (a.localName === 'textarea') return;
    }
    const suite = [...b.childNodes];
    suite.forEach((n, i) => {
      const v = a.childNodes[i];
      if (!v) a.append(n);
      else if (v.nodeType !== n.nodeType || v.localName !== n.localName) v.replaceWith(n);
      else if (n.nodeType === 1) egaler(v, n);
      else if (v.data !== n.data) v.data = n.data;
    });
    while (a.childNodes.length > suite.length) a.lastChild.remove();
  }

  window.Socle = {
    adresse,
    accorder,
    majBarre,
    poserBarre,
    etaler,
    barreEntre,
    barreVers,
    picto,
    pictos,
    mode,
    occupe,
    tenir,
    tenu,
    geste: lancerGeste,
    guichet,
    bascule,
    envoyerForm,
    partager,
    erreur,
    valide,
    message,
    promesse,
    roule,
    calendrier,
    retirer,
    ouvrir,
    fermer,
    volet,
    envoi,
    init,
    avantDessin,
    dessinerApres,
    squelette,
    formes: { relever, nom: nomEmpreinte, oublier: oublierFormes },
    attendre,
    ko,
    jourNuit,
    menuTel,
    boutonMenu,
    menuPlie,
    majSegments
  };
})();
