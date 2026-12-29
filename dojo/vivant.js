/* Nouvelle /Dojo — dojo/vivant.js : ce qui rend /Dojo vivante (28/12/2026). Le guet et les gestes communs : socle/vivant.js ;
   le planning à la souris et au doigt : planning.js ; les fiches du tableau : tableau.js. Les écrans n'en savent rien. */
(function () {
  'use strict';
  const DJ = window.DJ,
    M = DJ.M,
    S = window.Socle,
    V = S.vivant,
    T = S.transitions,
    P = S.picto,
    doc = document,
    { an, trace, pop, saut, monter, poser, voler, rect, vu, reduit, REBOND, CHUTE } = S.fx,
    { $$, tenir, enVue, enHauteur, feter, tamponner, suivre } = V;
  const $ = sel => doc.querySelector(sel),
    apres = f => requestAnimationFrame(() => requestAnimationFrame(() => V.essayer(f))),
    grand = matchMedia('(min-width: 1100px)');
  /* quand la page montre ce qu'on attend (l'envoi a ses propres étapes) : essaie pendant trois secondes, puis renonce */
  const quand = (voir, faire, reste = 30) =>
    setTimeout(() => {
      const x = V.essayer(voir);
      if (x) V.essayer(() => faire(x));
      else if (reste) quand(voir, faire, reste - 1);
    }, 100);
  const versMenu = page =>
    $$(`.barre-bas a[href^="#/${page}"], .laterale a[href^="#/${page}"]`).find(a => a.offsetWidth && enHauteur(a));

  V.actualiser(() => DJ.D.synchroniser && DJ.D.synchroniser());

  /* ---------- 2. le compteur suit l'appel : une case par élève ---------- */
  const seances = r =>
    $$('.dj-seance', r).map(el => {
      const p = $$('.presence[data-id]', el);
      return {
        el,
        id: (el.querySelector('[data-a="reporter"]') || { dataset: {} }).dataset.id || '',
        annulee: el.classList.contains('dj-seance--annulee'),
        n: p.length,
        // lu dans les cases : le choix touché prend sa couleur avant même le dessin
        faits: $$('.dj-cases-appel i[data-plein]', el).length
      };
    });
  suivre('appel', {
    avant: r => new Map(seances(r).map(x => [x.id, { faits: x.faits, annulee: x.annulee }])),
    apres: (r, a, o) => {
      seances(r).forEach(x => {
        const b = a && o.meme && a.get(x.id);
        if (!b) return;
        if (x.faits > b.faits)
          tenir('appel ' + x.id, 420, (z, dt) => {
            const s = seances(z).find(y => y.id === x.id),
              cases = s && s.el.querySelector('.dj-cases-appel');
            if (cases)
              $$('i[data-plein]', cases)
                .slice(b.faits)
                .forEach((c, i) => pop(c, i * 60 - dt));
          });
        /* ---------- 5. annuler : le trait barre le nom ---------- */
        if (x.annulee !== b.annulee) annuler(x.id, x.annulee);
      });
    }
  });
  function annuler(id, oui) {
    tenir('annuler ' + id, 460, (z, dt) => {
      const s = seances(z).find(y => y.id === id);
      if (!s) return;
      const titre = s.el.querySelector('.dj-seance__titre a') || s.el.querySelector('.dj-seance__titre'),
        trait = {
          backgroundImage: 'linear-gradient(currentColor 0 0)',
          backgroundRepeat: 'no-repeat',
          backgroundPosition: '0 54%',
          textDecorationColor: 'transparent'
        };
      an(
        titre,
        [
          { ...trait, backgroundSize: oui ? '0% 3px' : '100% 3px' },
          { ...trait, backgroundSize: oui ? '100% 3px' : '0% 3px' }
        ],
        360,
        { d: -dt }
      );
      an(s.el, [{ opacity: oui ? 1 : 0.7 }, { opacity: oui ? 0.7 : 1, offset: 0.5 }, { opacity: 1 }], 460, { d: -dt });
      monter(s.el.querySelector('[data-a="retablir"], [data-a="annuler"]'), 2);
    });
  }

  /* ---------- 3. balayer un élève pour l'appel (téléphone) ---------- */
  const choisir = (l, v) => {
    const g = l.querySelector('.presence'),
      b = g && g.querySelector(`.segment[data-valeur="${v}"]`);
    return b && !b.disabled && g.dataset.etat !== v ? () => b.click() : null;
  };
  const geste = (l, v, mot, picto, sorte) => {
    const faire = choisir(l, v);
    return faire && { mot, picto, sorte, faire };
  };
  V.balayer({
    sel: '.dj-appel__ligne',
    droite: l => geste(l, 'present', 'Présent', 'cocher', 'reussi'),
    gauche: l => geste(l, 'absent', 'Absent', 'fermer', 'danger')
  });

  /* ---------- 26. balayer une discussion (téléphone) ---------- */
  V.balayer({
    sel: '.dj-conv[data-conv]',
    droite: l =>
      l.matches('.dj-non-lu') && l.dataset.at
        ? {
            mot: 'Lu',
            picto: 'cocher',
            sorte: 'reussi',
            faire: () => {
              window.Discussion.marquerLu(l.dataset.conv, +l.dataset.at);
              setTimeout(DJ.redessiner, 30);
            }
          }
        : null,
    gauche: l => {
      const deja = l.hasAttribute('data-epingle');
      return {
        mot: deja ? 'Détacher' : 'Épingler',
        picto: 'epingle',
        sorte: 'info',
        faire: () => DJ.epingler(l.dataset.conv)
      };
    }
  });

  /* ---------- 4. la séance reportée s'envole vers son nouveau jour ---------- */
  function envol(de, mot, page = 'planning') {
    const vers = versMenu(page);
    if (!vers || !vu(de)) return;
    voler(de, vers, {
      html: `<span class="dj-billet">${P('agenda')}<b>${DJ.esc(mot)}</b></span>`,
      duree: 720,
      haut: 70,
      d: 120
    });
    setTimeout(() => saut(vers.querySelector('.picto'), 6), 780);
  }
  doc.addEventListener(
    'submit',
    e => {
      if (reduit()) return;
      const f = e.target,
        quoi = f.dataset.feuille || f.dataset.form || f.dataset.progres;
      const avant = ENVOIS[quoi];
      if (avant) V.essayer(() => avant(f));
    },
    true
  );
  const ENVOIS = {
    reporter(f) {
      const s = seances(doc).find(x => x.id === f.dataset.id),
        de = s ? rect(s.el.querySelector('.dj-seance__tete')) : rect(f),
        c = f.querySelector('select[name="semaines"], input[name="semaines"]:checked, input[name="semaines"]'),
        x = M.trouver(f.dataset.id);
      if (!x) return;
      const d = DJ.plus(x.d, 7 * (+(c && c.value) || 1));
      apres(() => envol(de, DJ.jourCourt(d)));
    },
    /* ---------- 14. les séances d'un pack se posent une à une dans le mois ---------- */
    poser() {
      const l = (DJ.S.poser.liste || []).map(x => x.d);
      if (l.length) apres(() => moisPose(l));
    },
    /* ---------- 17. pack terminé ---------- */
    terminerAchat() {
      quand(
        () => !$('dialog[open]'),
        () => packFini()
      );
    },
    /* ---------- 18. réglé ---------- */
    payEncaisser() {
      quand(
        () => !$('dialog[open]'),
        () => {
          const l = $$('.dj-regler__rang[data-recu]').pop();
          if (l) tamponner('Réglé', l.closest('.dj-regler__ligne'));
        }
      );
    }
  };
  function moisPose(dates) {
    const mois = dates[0].slice(0, 7),
      ici = dates.filter(d => d.startsWith(mois)),
      un = mois + '-01',
      vide = (DJ.date(un).getDay() + 6) % 7,
      nb = new Date(+mois.slice(0, 4), +mois.slice(5), 0).getDate();
    const el = poser(
      `<div class="dj-mois-pose"><b>${DJ.maj(DJ.MOIS[+mois.slice(5) - 1])}</b><div>${'<i></i>'.repeat(vide)}${Array.from(
        { length: nb },
        (_, i) => {
          const d = `${mois}-${String(i + 1).padStart(2, '0')}`;
          return `<span${ici.includes(d) ? ' data-la' : ''}>${i + 1}</span>`;
        }
      ).join(
        ''
      )}</div>${dates.length > ici.length ? `<small>et ${dates.length - ici.length} après</small>` : ''}</div>`,
      '',
      1900
    );
    an(
      el,
      [
        { transform: 'translate(-50%, 40px)', opacity: 0 },
        { transform: 'translate(-50%, 0)', opacity: 1, offset: 0.14 },
        { transform: 'translate(-50%, 0)', opacity: 1, offset: 0.86 },
        { transform: 'translate(-50%, -16px)', opacity: 0 }
      ],
      1900,
      { e: 'linear', f: 'both' }
    );
    $$('[data-la]', el).forEach((c, i, l) => {
      const d = 260 + i * Math.min(130, 800 / l.length);
      an(
        c,
        [
          { transform: 'translateY(-46px) scale(1.5)', background: 'transparent', opacity: 0 },
          { transform: 'none', opacity: 1 }
        ],
        300,
        { d, e: REBOND }
      );
    });
  }

  /* ---------- 6 et 7. le bilan part en avion, tous les bilans sont écrits ---------- */
  doc.addEventListener(
    'click',
    e => {
      const b = e.target.closest('[data-a]');
      if (!b || reduit()) return;
      if (b.dataset.a === 'enregistrerBilan') {
        const c = $(`[data-champ-seance="recap"][data-id="${CSS.escape(b.dataset.id)}"]`);
        if (!c || !c.value.trim()) return;
        const de = rect(b),
          reste = M.enRetard().bilans.length;
        quand(
          () => /Enregistré/.test(b.textContent) || !b.isConnected,
          () => {
            const el = poser(
              `<span class="dj-avion">${P('envoyer')}</span>`,
              `left:${de.left + de.width / 2}px;top:${de.top}px`,
              900
            );
            an(
              el,
              [
                { transform: 'translate(-50%, 0) scale(0.6)', opacity: 0 },
                { transform: 'translate(-40%, -20px) scale(1.2)', opacity: 1, offset: 0.2 },
                { transform: `translate(${innerWidth * 0.12}px, -90px) rotate(-10deg)`, opacity: 1, offset: 0.55 },
                {
                  transform: `translate(${innerWidth * 0.6}px, -${de.top + 60}px) rotate(12deg) scale(0.6)`,
                  opacity: 0
                }
              ],
              900,
              { e: 'ease-in', f: 'both' }
            );
            if (reste && !M.enRetard().bilans.length)
              setTimeout(() => feter('bien-joue', 'Tous les bilans sont écrits', 'Appels et bilans sont à jour.'), 700);
          }
        );
      }
      /* ---------- 18. « Réglé » : le tampon, puis la somme file vers « Encaissé » ---------- */
      if (b.dataset.a === 'regle') {
        const l = b.closest('.dj-ligne-argent, .ligne') || b,
          r = rect(l),
          somme = (l.textContent.match(/\d[\d\s\u202f\u00a0]*(?:,\d+)?\s?€/) || [''])[0];
        // la ligne part de la liste aussitôt : son double reçoit le tampon, sinon il tomberait sur la suivante
        if (vu(r)) {
          const z = poser(
            '<div class="dj-ligne-reglee"></div>',
            `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`,
            1000
          );
          z.append(l.cloneNode(true));
          an(
            z,
            [
              { transform: 'none', opacity: 1 },
              { transform: 'none', opacity: 1, offset: 0.72, easing: 'ease-in' },
              { transform: 'translateX(60px)', opacity: 0 }
            ],
            1000,
            { e: 'linear', f: 'both' }
          );
        }
        tamponner('Réglé', r, { duree: 820 });
        const carte = $('.dj-chiffres > *');
        if (!somme || !carte || !vu(rect(carte))) return;
        voler(r, carte, { html: `<b class="dj-somme-vole">${DJ.esc(somme)}</b>`, duree: 620, d: 380, haut: 50 });
        setTimeout(() => {
          const c = $('.dj-chiffres > *');
          if (c) an(c, [{ transform: 'none' }, { transform: 'scale(1.05)', offset: 0.4 }, { transform: 'none' }], 320);
        }, 1000);
      }
    },
    true
  );

  /* ---------- 8 et 12. l'heure qui passe ---------- */
  function heure() {
    const d = new Date(),
      m = d.getHours() * 60 + d.getMinutes();
    $$('[data-avance]').forEach(el => {
      const [du, au] = el.dataset.avance.split('-').map(Number),
        k = Math.max(0, Math.min(1, (m - du) / (au - du)));
      el.style.setProperty('--fait', k);
      const reste = el.closest('.dj-seance').querySelector('[data-reste]');
      if (reste) reste.textContent = m < au ? ` · reste ${DJ.duree(au - m)}` : '';
    });
    $$('.dj-maintenant').forEach(t => {
      const col = t.parentElement;
      t.style.top = `calc(${(m - col.dataset.h0 * 60) / 60} * var(--pas))`;
      const y = rect(t).top;
      $$('.dj-bloc[data-glisse]', col).forEach(b => {
        const r = rect(b);
        b.toggleAttribute('data-traverse', y >= r.top && y < r.bottom);
      });
    });
  }
  setInterval(() => doc.hidden || heure(), 20000);
  doc.addEventListener('visibilitychange', () => doc.hidden || heure());
  suivre('heure', {
    apres: (r, a, o) => {
      heure();
      if (o.meme || !o.premiere) return;
      $$('[data-avance]', r).forEach(x =>
        an(x, [{ transform: 'scaleX(0)' }, { transform: `scaleX(${x.style.getPropertyValue('--fait')})` }], 700, {
          d: 200
        })
      );
      $$('.dj-maintenant', r).forEach(x =>
        an(x, [{ clipPath: 'inset(-6px 100% -6px 0)' }, { clipPath: 'inset(-6px 0 -6px -6px)' }], 420, { d: 160 })
      );
    }
  });

  /* ---------- 15. conflit : la case tremble ---------- */
  const SECOUE = [0, -5, 5, -4, 3, 0].map(x => ({ transform: `translateX(${x}px)` }));
  doc.addEventListener('seance-refusee', e =>
    setTimeout(
      () => $$(`.dj-bloc[data-glisse="${CSS.escape(e.detail.id)}"]`).forEach(b => an(b, SECOUE, 320, { e: 'linear' })),
      260
    )
  );
  doc.addEventListener('seance-chevauche', e =>
    setTimeout(
      () => $$(`.dj-bloc[data-glisse="${CSS.escape(e.detail.id)}"]`).forEach(b => an(b, SECOUE, 320, { e: 'linear' })),
      260
    )
  );

  /* ---------- 16 et 17. le pack avance, le pack est fini ---------- */
  const packs = r =>
    $$('.dj-formule', r).map(el => {
      const l = $$('.dj-tirets > i', el);
      return {
        el,
        l,
        faites: l.filter(x => x.matches('[data-faite]')).length,
        prises: l.filter(x => x.matches('[data-faite], [data-posee]')).length
      };
    });
  let fini = 0;
  function packFini() {
    if (performance.now() - fini < 4000) return;
    fini = performance.now();
    $$('.dj-tirets > i').forEach((x, i) =>
      an(x, [{ transform: 'none' }, { transform: 'translateY(-8px) scaleY(1.8)' }, { transform: 'none' }], 360, {
        d: i * 40
      })
    );
    setTimeout(() => feter('champion', 'Pack terminé', 'Toutes les séances sont faites.'), 420);
  }
  suivre('packs', {
    avant: r => ({ ou: location.hash.split('?')[0], l: packs(r).map(x => [x.l.length, x.faites, x.prises]) }),
    apres: (r, a, o) => {
      if (!a || !o.meme || a.ou !== location.hash.split('?')[0]) return;
      packs(r).forEach((x, i) => {
        const b = a.l[i];
        if (!b || !x.l.length || b[0] !== x.l.length || (x.faites <= b[1] && x.prises <= b[2])) return;
        const de = x.faites > b[1] ? b[1] : b[2],
          au = x.faites > b[1] ? x.faites : x.prises;
        tenir('pack ' + i, 700, (z, dt) => {
          const y = packs(z)[i];
          if (y)
            y.l.slice(de, au).forEach((c, j) =>
              an(c, [{ transform: 'scaleX(0)', transformOrigin: '0 50%' }, { transform: 'none' }], 320, {
                d: j * 70 - dt
              })
            );
        });
        if (x.faites === x.l.length && b[1] < x.faites) packFini();
      });
    }
  });

  /* ---------- 19. paiement en plusieurs fois : la barre avance d'un cran ---------- */
  suivre('regler', {
    avant: r => {
      const j = r.querySelector('.dj-regler__jauge > span'),
        s = r.querySelector('.dj-regler__somme');
      return j ? { l: j.style.width, s: s.textContent, n: $$('.dj-regler__rang[data-recu]', r).length } : null;
    },
    apres: (r, a, o) => {
      const j = r.querySelector('.dj-regler__jauge > span');
      if (!j) return;
      if (!a || !o.meme) {
        if (o.premiere) an(j, [{ width: 0 }, { width: j.style.width }], 600, { d: 120 });
        return;
      }
      if (a.l === j.style.width) return;
      tenir('regler', 520, (z, dt) => {
        const x = z.querySelector('.dj-regler__jauge > span'),
          s = z.querySelector('.dj-regler__somme');
        if (!x) return;
        an(x, [{ width: a.l }, { width: x.style.width }], 520, { d: -dt });
        if (!dt && s) T.rouler(s, a.s, s.textContent);
        $$('.dj-regler__rang[data-recu]', z)
          .slice(a.n)
          .forEach(c => pop(c, 80 - dt));
      });
    }
  });

  /* ---------- 20. un prix change : l'ancien est barré et tombe, le nouveau arrive ---------- */
  const PRIX = '.dj-prix [data-id] b',
    prix = r =>
      new Map(
        $$(PRIX, r).map(b => [
          b.closest('[data-id]').dataset.id + '|' + (b.closest('[data-a]').dataset.type || ''),
          { el: b, t: b.textContent, r: rect(b) }
        ])
      );
  suivre('prix', {
    avant: prix,
    apres: (r, a, o) => {
      if (!a || !a.size || !o.meme) return;
      prix(r).forEach((x, cle) => {
        const b = a.get(cle);
        if (!b || b.t === x.t || !vu(x.r)) return;
        const s = getComputedStyle(x.el),
          el = poser('<s></s>', `left:${x.r.left}px;top:${x.r.top}px;font:${s.font};color:${s.color}`, 520);
        el.textContent = b.t;
        an(
          el,
          [
            { transform: 'none', opacity: 1 },
            { transform: 'none', opacity: 1, offset: 0.35 },
            { transform: 'translateY(38px) rotate(9deg)', opacity: 0 }
          ],
          520,
          { e: CHUTE, f: 'both' }
        );
        tenir('prix ' + cle, 640, (z, dt) => {
          const y = prix(z).get(cle);
          if (y)
            an(
              y.el,
              [
                { transform: 'translateY(-14px)', opacity: 0 },
                { transform: 'none', opacity: 1 }
              ],
              320,
              { d: 260 - dt, e: REBOND }
            );
        });
      });
    }
  });

  /* ---------- 21 et 22. un niveau gagné, la technique grandit ---------- */
  const tech = r => ({
    ou: location.hash,
    niv: (r.querySelector('[data-niveau]') || { dataset: {} }).dataset.niveau || '',
    txt: (r.querySelector('[data-niveau]') || {}).textContent || '',
    forme: (r.querySelector('.dj-toile__forme') || { getAttribute: () => '' }).getAttribute('points') || '',
    l: $$('.dj-tech .dj-jauge > i', r).map(i => i.style.width)
  });
  suivre('technique', {
    avant: tech,
    apres: (r, a, o) => {
      const b = tech(r);
      if (!o.meme || !a || a.ou !== b.ou || (!a.forme && !a.l.length)) {
        if (o.premiere || (a && o.meme && a.ou === b.ou)) grandir(r);
      } else if (a.forme !== b.forme || a.l.join() !== b.l.join())
        tenir('technique', 520, (z, dt) => {
          const f = z.querySelector('.dj-toile__forme');
          if (f)
            an(
              f,
              [
                { transform: 'scale(0.86)', transformOrigin: '50px 50px' },
                { transform: 'none', transformOrigin: '50px 50px' }
              ],
              460,
              { d: -dt, e: REBOND }
            );
          $$('.dj-tech .dj-jauge > i', z).forEach(
            (x, i) =>
              a.l[i] &&
              a.l[i] !== x.style.width &&
              an(x, [{ width: a.l[i] }, { width: x.style.width }], 460, { d: -dt })
          );
        });
      if (a && o.meme && a.ou === b.ou && b.niv && a.niv !== b.niv && +b.niv > +(a.niv || 0))
        tenir('niveau', 720, (z, dt) => {
          const e = z.querySelector('[data-niveau]');
          if (!e) return;
          an(
            e,
            [
              { transform: 'perspective(420px) rotateX(0)' },
              { transform: 'perspective(420px) rotateX(-90deg)', offset: 0.4, easing: 'ease-out' },
              { transform: 'perspective(420px) rotateX(24deg)', offset: 0.75 },
              { transform: 'none' }
            ],
            720,
            { d: -dt }
          );
          if (!dt) setTimeout(() => S.fx.eclats(e, 14, 70), 320);
        });
    }
  });
  function grandir(r) {
    enVue($$('.dj-toile__forme', r), f =>
      an(
        f,
        [
          { transform: 'scale(0)', transformOrigin: '50px 50px' },
          { transform: 'none', transformOrigin: '50px 50px' }
        ],
        620,
        { d: 120, e: REBOND }
      )
    );
    enVue($$('.dj-tech .dj-jauge > i', r), (x, i) =>
      an(x, [{ width: 0 }, { width: x.style.width }], 460, { d: 100 + i * 40 })
    );
  }

  /* ---------- 23. l'alphabet sous le doigt ---------- */
  let bulle = null;
  const ranger = () => {
    $$('.repertoire__alphabet > span').forEach(s => (s.style.transform = ''));
    if (bulle) bulle.remove();
    bulle = null;
  };
  doc.addEventListener('pointermove', e => {
    const a = $('.repertoire__alphabet[data-tire]');
    if (!a || reduit()) return bulle && ranger();
    const r = rect(a),
      l = [...a.children],
      pas = r.height / l.length,
      k = Math.min(l.length - 1, Math.max(0, Math.floor((e.clientY - r.top) / pas)));
    l.forEach((s, i) => {
      const f = Math.max(0, 1 - Math.abs(i - k) / 4);
      s.style.transform = f ? `translateX(${-22 * f * f}px) scale(${1 + 0.6 * f * f})` : '';
    });
    if (!bulle) {
      bulle = doc.createElement('b');
      bulle.className = 'dj-bulle-lettre';
      bulle.setAttribute('aria-hidden', 'true');
      doc.body.append(bulle);
      pop(bulle);
    }
    bulle.textContent = l[k].dataset.l;
    bulle.style.cssText = `left:${r.left - 84}px;top:${r.top + pas * (k + 0.5) - 28}px`;
  });
  ['pointerup', 'pointercancel'].forEach(n => doc.addEventListener(n, () => setTimeout(ranger)));

  /* ---------- 24. les flèches du clavier (ordinateur) ---------- */
  doc.addEventListener('keydown', e => {
    if (!/^Arrow(Up|Down)$/.test(e.key) || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !grand.matches) return;
    if (
      e.defaultPrevented ||
      $('dialog[open]') ||
      e.target.closest(
        'input, textarea, select, [contenteditable], [role="radiogroup"], [role="tablist"], .repertoire__alphabet'
      )
    )
      return;
    const ici = $('.dj-page .colonnes a.ligne[aria-selected="true"]');
    if (!ici) return;
    const l = $$('.dj-page .colonnes a.ligne[href]').filter(
        x => x.offsetHeight && x.closest('.colonnes').firstElementChild.contains(x)
      ),
      vers = l[l.indexOf(ici) + (e.key === 'ArrowDown' ? 1 : -1)];
    if (l.indexOf(ici) < 0) return;
    e.preventDefault();
    if (!vers)
      return an(
        ici,
        [
          { transform: 'none' },
          { transform: `translateY(${e.key === 'ArrowDown' ? 5 : -5}px)` },
          { transform: 'none' }
        ],
        180
      );
    vers.scrollIntoView({ block: 'nearest' });
    const de = rect(ici),
      au = rect(vers),
      href = vers.getAttribute('href');
    if (!reduit()) {
      const c = poser(
        '<span class="dj-cadre"></span>',
        `left:${au.left}px;top:${au.top}px;width:${au.width}px;height:${au.height}px`,
        260
      );
      an(
        c,
        [
          { transform: `translateY(${de.top - au.top}px)` },
          { transform: 'none', offset: 0.7 },
          { transform: 'none', opacity: 0 }
        ],
        260,
        { f: 'both' }
      );
    }
    vers.click();
    quand(
      () => $(`.dj-page .colonnes a.ligne[aria-selected="true"][href="${CSS.escape(href)}"]`),
      x => x.focus({ preventScroll: true }),
      8
    );
  });

  /* ---------- 25. lu : la deuxième coche se trace ---------- */
  const coches = r => $$('.di-coches', r);
  suivre('coches', {
    avant: r => ({ ou: location.hash, l: coches(r).map(x => x.hasAttribute('data-lu')) }),
    apres: (r, a, o) => {
      if (!a || !o.meme || a.ou !== location.hash) return;
      const l = coches(r);
      if (l.length !== a.l.length) return;
      l.forEach((x, i) => {
        if (a.l[i] || !x.hasAttribute('data-lu')) return;
        const p = $$('.picto', x);
        trace(p[p.length - 1], 340, 60);
        pop(x, 60);
      });
    }
  });

  /* ---------- 28. les étoiles s'allument ---------- */
  suivre('etoiles', {
    apres: (r, a, o) => {
      if (!o.premiere) return;
      enVue($$('.av-etoiles', r), e =>
        $$('i[data-pleine]', e).forEach((x, i) =>
          an(x, [{ transform: 'scale(0) rotate(-40deg)' }, { transform: 'none' }], 340, { d: 80 + i * 70, e: REBOND })
        )
      );
    }
  });

  /* ---------- 29. la page ouvre ses portes ---------- */
  suivre('pancarte', {
    avant: r => {
      const p = r.querySelector('.dj-page-resa input');
      return p ? { on: p.checked } : null;
    },
    apres: (r, a, o) => {
      const p = r.querySelector('.dj-page-resa'),
        i = p && p.querySelector('input');
      if (!i || !a || !o.meme) return;
      // la case est déjà cochée par le toucher : c'est le texte d'avant qui compte
      const on = i.checked;
      if (dite === null || dite === on) return void (dite = on);
      dite = on;
      const q = rect(p);
      if (!vu(q)) return;
      const el = poser(
        `<div class="dj-pancarte"><b data-on="${on ? 0 : 1}">${on ? 'Fermé' : 'Ouvert'}</b><b data-on="${on ? 1 : 0}">${on ? 'Ouvert' : 'Fermé'}</b></div>`,
        `left:${q.left + q.width / 2}px;top:${Math.max(16, q.top - 6)}px`,
        1500
      );
      an(
        el,
        [
          { transform: 'translate(-50%, -30px)', opacity: 0 },
          { transform: 'translate(-50%, 0)', opacity: 1, offset: 0.14 },
          { transform: 'translate(-50%, 0)', opacity: 1, offset: 0.86 },
          { transform: 'translate(-50%, -20px)', opacity: 0 }
        ],
        1500,
        { e: 'linear', f: 'both' }
      );
      an(el.children[0], [{ transform: 'rotateY(0)' }, { transform: 'rotateY(-180deg)' }], 460, { d: 380, f: 'both' });
      an(el.children[1], [{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(0)' }], 460, { d: 380, f: 'both' });
    }
  });
  let dite = null;
  suivre('pancarte-lue', {
    apres: (r, a, o) => {
      const i = r.querySelector('.dj-page-resa input');
      if (!i) dite = null;
      else if (!o.meme || dite === null) dite = i.checked;
    }
  });

  /* ---------- 30. la journée se déplie ---------- */
  const plages = r => $$('.dj-sem__plage', r);
  suivre('plages', {
    avant: r => plages(r).map(x => x.getAttribute('style')),
    apres: (r, a, o) => {
      const neuves =
        !o.meme || !a || !a.length
          ? o.premiere || o.meme
            ? plages(r)
            : []
          : plages(r).filter(x => !a.includes(x.getAttribute('style')));
      if (neuves.length > 14) return;
      enVue(neuves, (x, i) =>
        an(x, [{ clipPath: 'inset(0 100% 0 0 round 8px)' }, { clipPath: 'inset(0 0 0 0 round 8px)' }], 420, {
          d: 60 + i * 50
        })
      );
    }
  });

  /* ---------- 56. la courbe se dessine ---------- */
  suivre('courbes', {
    apres: (r, a, o) =>
      o.premiere &&
      enVue($$('.courbe svg', r), x =>
        an(x, [{ clipPath: 'inset(-10% 100% -10% 0)' }, { clipPath: 'inset(-10% 0 -10% 0)' }], 800, { d: 100 })
      )
  });
})();
