/* Nouvelle /Pista — pista/vivant.js : ce qui rend /Pista vivante (28/12/2026). Le guet et les gestes communs : socle/vivant.js ;
   le jour J avait déjà les siens (mouvements.js). Les écrans n'en savent rien. */
(function () {
  'use strict';
  const PI = window.PI,
    D = PI.D,
    M = PI.M,
    E = window.Engine,
    S = window.Socle,
    V = S.vivant,
    T = S.transitions,
    P = S.picto,
    doc = document,
    esc = PI.esc,
    { an, trace, pop, saut, poser, voler, rect, vu, reduit, REBOND, CHUTE } = S.fx,
    { $$, tenir, enVue, feter, tamponner, suivre } = V;
  const $ = sel => doc.querySelector(sel),
    q = s => CSS.escape(s || '');

  V.actualiser(() => (D.mode === 'live' && D.relire ? D.relire() : null));

  /* ---------- les terrains : 32 lancer, 33 un set se pose ---------- */
  const terrains = r =>
    new Map(
      $$('.pi-terrain[data-match]', r).map(el => [
        el.dataset.match,
        {
          el,
          direct: el.hasAttribute('data-direct'),
          sets: $$('.pi-equipe', el).map(x =>
            $$('.pi-equipe__jeux > span:not(.pi-jeu-en-cours)', x).map(s => s.textContent)
          )
        }
      ])
    );
  let lance = null;
  doc.addEventListener(
    'click',
    e => {
      const b = e.target.closest('[data-a="lancer"]');
      if (b) lance = { id: b.dataset.id, r: rect(b), t: performance.now() };
    },
    true
  );
  suivre('terrains', {
    avant: r => new Map([...terrains(r)].map(([k, x]) => [k, { direct: x.direct, sets: x.sets }])),
    apres: (r, a, o) => {
      if (!a || !o.meme) return;
      terrains(r).forEach((x, id) => {
        const b = a.get(id);
        if (!b) return;
        if (x.direct && !b.direct) {
          const etat = x.el.querySelector('.pi-terrain__etat');
          if (lance && lance.id === id && performance.now() - lance.t < 3000 && vu(lance.r))
            voler(lance.r, x.el.querySelector('.pi-terrain__sigle'), { duree: 520, haut: 60 });
          tenir('lance ' + id, 420, (z, dt) => {
            const y = terrains(z).get(id);
            if (y) pop(y.el.querySelector('.pi-terrain__etat'), 60 - dt);
          });
          if (etat) saut(x.el.querySelector('.pi-terrain__sigle'), 7, 480);
        }
        const n = Math.min(...x.sets.map(s => s.length)),
          avant = b.sets.length ? Math.min(...b.sets.map(s => s.length)) : 0;
        if (x.sets.length === 2 && n > avant) poserSet(id, avant, `${x.sets[0][n - 1]}-${x.sets[1][n - 1]}`);
      });
    }
  });
  function poserSet(id, i, mot) {
    tenir('set ' + id, 420, (z, dt) => {
      const y = terrains(z).get(id);
      if (!y) return;
      $$('.pi-equipe', y.el).forEach((l, k) =>
        an(
          $$('.pi-equipe__jeux > span:not(.pi-jeu-en-cours)', l)[i],
          [
            { transform: 'translateY(-20px) scale(1.6)', opacity: 0 },
            { transform: 'none', opacity: 1 }
          ],
          340,
          { d: k * 70 - dt, e: REBOND }
        )
      );
    });
    const l = $(`.pi-terrain[data-match="${q(id)}"] .pi-equipe__nom`);
    if (l) tamponner(`Set ${mot}`, l, { duree: 1100, d: 160, penche: -4 });
  }

  /* ---------- 34. un match prend du retard : son contour change, puis se tait ---------- */
  suivre('retard', {
    avant: r => new Map($$('.pi-terrain[data-court]', r).map(x => [x.dataset.court, x.dataset.retard || ''])),
    apres: (r, a, o) => {
      if (!a || !o.meme) return;
      $$('.pi-terrain[data-retard]', r).forEach(x => {
        if ((a.get(x.dataset.court) || '') >= x.dataset.retard) return;
        an(x, [{ outlineOffset: '6px', outlineColor: 'transparent' }, {}], 460);
      });
    }
  });

  /* ---------- 36, 37 et 38. le pointage ---------- */
  const paires = r =>
    $$('.pi-paire', r).map(el => ({
      el,
      id: (el.querySelector('[data-a="pointer"]') || { dataset: {} }).dataset.id || '',
      la: el.classList.contains('pi-paire--la')
    }));
  const complet = () => {
    const p = M.pointage && M.pointage();
    return !!(p && p.tous && p.la === p.tous);
  };
  suivre('pointage', {
    avant: r => {
      const l = paires(r);
      return l.length ? { la: new Map(l.map(x => [x.id, x.la])), complet: tous } : null;
    },
    apres: (r, a, o) => {
      const l = paires(r);
      if (!l.length) return;
      const avant = tous;
      tous = complet();
      if (!a || !o.meme) return;
      l.forEach(x => {
        if (!x.la || a.la.get(x.id) !== false) return;
        tenir('paire ' + x.id, 460, (z, dt) => {
          const y = paires(z).find(p => p.id === x.id);
          if (!y) return;
          $$('.pi-joueur', y.el).forEach((j, i) =>
            an(
              j,
              [
                { transform: 'none' },
                { transform: `translateX(${i ? -9 : 9}px)`, offset: 0.45 },
                { transform: 'none' }
              ],
              420,
              { d: -dt }
            )
          );
          pop(y.el.querySelector('.etiquette'), 160 - dt);
        });
        if (!tous) tamponner('Arrivée', x.el, { duree: 900, d: 120 });
      });
      if (tous && avant === false) {
        $$('.pi-paire', r)
          .slice(0, 30)
          .forEach((x, i) =>
            an(x, [{ transform: 'none' }, { transform: 'translateY(-9px)' }, { transform: 'none' }], 420, {
              d: 100 + i * 35
            })
          );
        setTimeout(() => feter('allez-le-club', 'Tout le monde est là', 'Tu peux lancer les matchs.'), 450);
      }
    }
  });
  let tous = null;
  V.balayer({
    sel: '.pi-paire',
    droite: l => {
      const b = $$('[data-a="pointer"][aria-pressed="false"]', l);
      return b.length
        ? {
            mot: b.length > 1 ? 'Les deux sont là' : 'Il est là',
            picto: 'cocher',
            sorte: 'reussi',
            faire: () => tousLa(b)
          }
        : null;
    }
  });
  // l'écran se redessine après chaque joueur : on retrouve le bouton suivant par son nom
  function tousLa(l) {
    l.map(b => [b.dataset.id, b.dataset.j]).forEach(([id, j]) => {
      const b = $(`[data-a="pointer"][data-id="${q(id)}"][data-j="${q(j)}"][aria-pressed="false"]`);
      if (b) b.click();
    });
  }

  /* ---------- 39, 40 et 41. la programmation ---------- */
  const heures = r => $$('.pi-heure, .pi-match__h', r);
  const cleHeure = (x, i) => {
    const l = x.closest('[data-id]');
    return (l ? l.dataset.id : 'rang ' + i) + x.className;
  };
  suivre('programme', {
    avant: r => ({
      matchs: new Set($$('.pi-match[data-glisser]', r).map(x => x.dataset.glisser)),
      h: new Map(heures(r).map((x, i) => [cleHeure(x, i), x.textContent]))
    }),
    apres: (r, a, o) => {
      if (!a || !o.meme) return;
      const neufs = $$('.pi-match[data-glisser]', r).filter(x => !a.matchs.has(x.dataset.glisser)).length;
      if (posee > performance.now() - 4000 || (!a.matchs.size && neufs > 3)) {
        posee = 0;
        tenir('programme', 900, (z, dt) =>
          $$('.pi-match[data-glisser]', z)
            .slice(0, 40)
            .forEach((x, i) =>
              an(
                x,
                [
                  { transform: `translateY(-${60 + (i % 4) * 14}px) rotate(${i % 2 ? 3 : -3}deg)`, opacity: 0 },
                  { transform: 'none', opacity: 1 }
                ],
                380,
                { d: Math.min(i, 16) * 32 - dt, e: REBOND }
              )
            )
        );
        return;
      }
      heures(r).forEach((x, i) => {
        const b = a.h.get(cleHeure(x, i));
        if (b && b !== x.textContent && V.enHauteur(x)) T.rouler(x, b, x.textContent);
      });
    }
  });
  let posee = 0;
  doc.addEventListener(
    'click',
    e => {
      const b = e.target.closest('[data-a]');
      if (!b || reduit()) return;
      const f = GESTES[b.dataset.a];
      if (f) V.essayer(() => f(b));
    },
    true
  );
  const GESTES = {
    progAuto: () => (posee = performance.now()),
    // deux matchs échangés depuis le panneau se croisent comme à la souris
    confirmerEchange(b) {
      const sel = id => `.pi-match[data-glisser="${q(id)}"]`;
      if ($(sel(b.dataset.id)) && $(sel(b.dataset.avec)))
        T.deplacer([{ sel: sel(b.dataset.id) }, { sel: sel(b.dataset.avec) }]);
    },
    /* ---------- 52. les convocations partent en éventail ---------- */
    convoques(b) {
      const de = rect(b);
      for (let i = 0; i < 7; i++) {
        const el = poser(
            `<span class="pi-enveloppe">${P('envoyer')}</span>`,
            `left:${de.left + de.width / 2}px;top:${de.top}px`,
            1000
          ),
          angle = ((i - 3) / 3) * 0.9;
        an(
          el,
          [
            { transform: 'translate(-50%, 0) scale(0.4)', opacity: 0 },
            {
              transform: `translate(calc(-50% + ${Math.sin(angle) * 120}px), ${-Math.cos(angle) * 130}px) rotate(${angle * 30}deg)`,
              opacity: 1,
              offset: 0.35
            },
            {
              transform: `translate(calc(-50% + ${Math.sin(angle) * innerWidth * 0.8}px), ${-innerHeight}px) rotate(${angle * 60}deg)`,
              opacity: 0
            }
          ],
          860,
          { d: i * 35, f: 'both' }
        );
      }
    },
    /* ---------- 53. le document s'imprime ---------- */
    document: () => (document53 = performance.now()),
    carteHasard: () => (hasard = performance.now())
  };

  /* ---------- 42. le conflit se montre : un trait vers le match trop proche ---------- */
  let fil = null;
  const couperFil = () => {
    if (fil) fil.remove();
    fil = null;
  };
  function filer(carte) {
    couperFil();
    if (!D.T || PI.enGlisse) return;
    const m = M.match(carte.dataset.glisser),
      rep = m && M.repos(m);
    if (!rep) return;
    const tl = M.horaires(),
      avant = D.T.matches
        .filter(
          x =>
            x !== m &&
            D.R[x.id] &&
            (D.R[x.id].A === rep.paire || D.R[x.id].B === rep.paire) &&
            tl[x.id] &&
            tl[x.id].start < tl[m.id].start
        )
        .sort((x, y) => tl[y.id].start - tl[x.id].start)[0],
      autre = avant && $(`.pi-match[data-glisser="${q(avant.id)}"]`);
    if (!autre) return;
    const a = rect(autre),
      b = rect(carte),
      x1 = a.left + a.width / 2,
      y1 = a.bottom,
      x2 = b.left + b.width / 2,
      y2 = b.top,
      k = Math.max(24, Math.abs(y2 - y1) / 2);
    fil = doc.createElement('div');
    fil.className = 'pi-fil';
    fil.setAttribute('aria-hidden', 'true');
    fil.innerHTML = `<svg><path d="M${x1} ${y1}C${x1} ${y1 + k} ${x2} ${y2 - k} ${x2} ${y2}"/></svg><b style="left:${(x1 + x2) / 2}px;top:${(y1 + y2) / 2}px">${rep.aura} min de repos sur ${rep.faut}</b>`;
    doc.body.append(fil);
    trace(fil, 360);
    pop(fil.lastChild, 160);
  }
  doc.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse') return;
    const c = e.target.closest('.pi-grille .pi-match--alerte');
    if (c) filer(c);
    else if (fil) couperFil();
  });
  addEventListener('scroll', couperFil, { passive: true, capture: true });
  doc.addEventListener('pointerdown', couperFil);

  /* ---------- 43. le tirage : les noms défilent et ralentissent ---------- */
  let hasard = 0;
  suivre('hasard', {
    avant: r => ({
      cle: (r.querySelector('[data-derniere]') || { dataset: {} }).dataset.derniere || '',
      cartes: new Map($$('[data-carte]', r).map(x => [x.dataset.carte, rect(x)]))
    }),
    apres: (r, a, o) => {
      const d = r.querySelector('[data-derniere]');
      if (!a || !o.meme || !d || d.dataset.derniere === a.cle || hasard < performance.now() - 3000) return;
      hasard = 0;
      const noms = paireNoms().filter(n => n !== d.dataset.nom),
        c = a.cartes.get(d.dataset.derniere);
      if (noms.length < 3 || !c || !vu(c)) return;
      // sur la carte tirée, le temps qu'elle se retourne ; elle rejoint sa place juste après (mouvements.js)
      const DUREE = 930,
        el = poser(
          '<div class="pi-rouleau"><b></b></div>',
          `left:${c.left}px;top:${c.top}px;width:${c.width}px;height:${c.height}px`,
          DUREE
        ),
        b = el.querySelector('b');
      let i = Math.floor(Math.random() * noms.length),
        attend = 40;
      const tourner = () => {
        if (!b.isConnected) return;
        const fin = attend > 170;
        b.textContent = fin ? d.dataset.nom : noms[i++ % noms.length];
        an(
          b,
          [
            { transform: 'translateY(-70%)', opacity: 0.2 },
            { transform: 'none', opacity: 1 }
          ],
          Math.min(attend, 120),
          { e: 'linear' }
        );
        if (fin) return el.setAttribute('data-fin', '');
        setTimeout(tourner, attend);
        attend *= 1.33;
      };
      tourner();
      // la réponse écrite attend le dernier nom
      tenir('hasard', 700, (z, dt) => {
        const x = z.querySelector('[data-derniere]');
        if (x) an(x, [{ opacity: 0 }, { opacity: 0 }], 700, { d: -dt });
      });
    }
  });
  const paireNoms = () => (D.T.pairs || []).slice(0, 24).map(p => M.nomPaire(p.id));

  /* ---------- 44. le chemin jusqu'à la finale ; 45. suivre une paire ---------- */
  /* les matchs qui attendent le vainqueur, tour après tour : la place d'un match donne celle du suivant */
  function chemin(boite) {
    const l = [];
    let tour = boite.closest('.pi-arbre__tour'),
      i = tour ? [...boite.parentElement.children].indexOf(boite) : -1;
    while (tour && i >= 0) {
      const b = tour.querySelector('.pi-arbre__matchs').children[i];
      if (!b) break;
      l.push(b);
      tour = tour.nextElementSibling;
      i = Math.floor(i / 2);
    }
    return l;
  }
  const gagnes = r => new Set($$('.pi-arbre .pi-boite:has([data-gagne])', r).map(x => x.dataset.match));
  suivre('chemin', {
    avant: gagnes,
    apres: (r, a, o) => {
      if (!a || !o.meme) return;
      const neuf = $$('.pi-arbre .pi-boite:has([data-gagne])', r).filter(x => !a.has(x.dataset.match));
      if (neuf.length !== 1) return;
      const id = neuf[0].dataset.match;
      tenir('chemin', 1500, (z, dt) => {
        const b = z.querySelector(`.pi-arbre .pi-boite[data-match="${q(id)}"]`);
        if (b)
          chemin(b).forEach((x, i) =>
            an(
              x,
              [
                { outline: '0 solid transparent' },
                { outline: '3px solid var(--c-primary)', outlineOffset: '2px', offset: 0.35 },
                { outline: '3px solid transparent', outlineOffset: '6px' }
              ],
              720,
              { d: 200 + i * 190 - dt }
            )
          );
      });
    }
  });
  let suivie = '';
  const eclairer = p => {
    if (p === suivie) return;
    suivie = p;
    const arbre = $('.pi-arbre');
    if (!arbre) return;
    arbre.toggleAttribute('data-suit', !!p);
    $$('.pi-boite', arbre).forEach(b =>
      b.toggleAttribute('data-suivie', !!p && !!b.querySelector(`[data-paire="${q(p)}"]`))
    );
  };
  doc.addEventListener('pointerover', e => {
    if (e.pointerType === 'touch') return;
    const c = e.target.closest('.pi-arbre .pi-boite__cote[data-paire]');
    eclairer(c ? c.dataset.paire : '');
  });

  /* ---------- 46. les qualifiés passent la ligne verte ---------- */
  const qualifies = r => $$('.pi-poule tr[data-passe]', r);
  suivre('qualifies', {
    avant: r => new Set(qualifies(r).map(x => x.dataset.passe)),
    apres: (r, a, o) => {
      const l = qualifies(r).filter(x => !o.meme || !a || !a.has(x.dataset.passe));
      if (!l.length || (!o.meme && !o.premiere)) return;
      enVue(l, (x, i) =>
        $$('td', x).forEach(c =>
          an(
            c,
            [
              { transform: 'translateX(-18px)', opacity: 0.3 },
              { transform: 'none', opacity: 1 }
            ],
            380,
            { d: 80 + i * 90 }
          )
        )
      );
    }
  });

  /* ---------- 47. le podium monte ---------- */
  let cloture = null;
  suivre('podium', {
    apres: () => {
      // les données changent avant le dessin : on compare au dessin précédent
      const a = cloture;
      cloture = { t: D.tid, clos: !!(D.T && D.T.tournament.closed) };
      if (!a || a.t !== D.tid || a.clos || !cloture.clos) return;
      const l = (E.finalResults(D.T, D.R) || []).filter(x => x.exact && x.place <= 3).sort((x, y) => x.place - y.place);
      if (l.length < 2) return;
      const marche = k => {
        const x = l[k - 1];
        return x
          ? `<div class="pi-podium__marche" data-k="${k}"><span>${esc(M.nomPaire(x.pair))}</span><b>${k}</b></div>`
          : '<div></div>';
      };
      const el = poser(
        `<div class="pi-podium" data-passe><img src="${V.image('champion')}" alt="" width="256" height="256"><div>${marche(2)}${marche(1)}${marche(3)}</div></div>`,
        '',
        3000
      );
      an(el, [{ opacity: 0 }, { opacity: 1, offset: 0.06 }, { opacity: 1, offset: 0.9 }, { opacity: 0 }], 3000, {
        e: 'linear',
        f: 'both'
      });
      [3, 2, 1].forEach((k, i) =>
        an(el.querySelector(`[data-k="${k}"]`), [{ transform: 'translateY(110%)' }, { transform: 'none' }], 460, {
          d: 120 + i * 260,
          e: REBOND
        })
      );
      an(el.querySelector('img'), [{ transform: 'translateY(-60vh)' }, { transform: 'none' }], 620, {
        d: 1000,
        e: CHUTE
      });
      setTimeout(() => el.isConnected && S.fx.pluie(40), 1500);
    }
  });

  /* ---------- 48, 49, 53 et 56. ce qui arrive avec la page ---------- */
  let document53 = 0;
  suivre('arrivees', {
    apres: (r, a, o) => {
      if (document53 > performance.now() - 1500 || o.premiere)
        enVue($$('.pi-feuille', r), x =>
          an(x, [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }], 700, { e: 'steps(14)' })
        );
      document53 = 0;
      if (!o.premiere) return;
      enVue($$('.pi-j-medaille[data-fort]', r), (x, i) =>
        an(
          x.querySelector('.picto'),
          [-24, 18, -10, 5, 0].map(k => ({ transform: `rotate(${k}deg)`, transformOrigin: '50% 0' })),
          900,
          { d: 160 + i * 90, e: 'ease-in-out' }
        )
      );
      enVue($$('.pi-j-forme:not(.pi-j-forme--mini)', r), l =>
        $$('.pi-j-vd', l).forEach((x, i) =>
          an(
            x,
            [
              { transform: 'rotate(-80deg)', transformOrigin: '0 100%', opacity: 0 },
              { transform: 'rotate(6deg)', transformOrigin: '0 100%', opacity: 1, offset: 0.7 },
              { transform: 'none', transformOrigin: '0 100%', opacity: 1 }
            ],
            340,
            { d: 120 + i * 60 }
          )
        )
      );
      enVue($$('.pi-j-courbe__cadre, .courbe svg', r), x =>
        an(x, [{ clipPath: 'inset(-12% 100% -12% -4%)' }, { clipPath: 'inset(-12% -4% -12% -4%)' }], 800, { d: 100 })
      );
    }
  });

  /* ---------- 50. une paire s'inscrit ; 51. une étape est finie ---------- */
  const pleins = () => {
    const t = D.T && D.T.tournament,
      n = D.T ? (D.T.pairs || []).filter(p => !p.withdrawn).length : 0;
    return { id: D.tid, n, plein: !!(t && +t.maxPairs && n >= +t.maxPairs) };
  };
  let inscrits = null;
  const etapes = r => $$('.etape', r).map(x => x.hasAttribute('data-faite'));
  suivre('bureau', {
    avant: etapes,
    apres: (r, a, o) => {
      const p = pleins(),
        b = inscrits;
      inscrits = p;
      if (b && b.id === p.id && p.n > b.n) {
        const h = $$('h2.pi-section', r).find(x => /^Inscrits/.test(x.textContent));
        if (h) {
          pop(h);
          if (p.plein && !b.plein) tamponner('Complet', h, { duree: 1400 });
        }
      }
      if (!a || !o.meme || !a.length) return;
      etapes(r).forEach((oui, i) => {
        if (!oui || a[i]) return;
        tenir('etape ' + i, 520, (z, dt) => {
          const n = $$('.etape', z)[i];
          if (!n) return;
          an(n.querySelector('.etape__num'), [{ transform: 'scale(0.2) rotate(-90deg)' }, { transform: 'none' }], 480, {
            d: 60 * i - dt,
            e: REBOND
          });
          if (!dt) S.fx.eclats(n.querySelector('.etape__num'), 10, 46);
        });
      });
    }
  });
})();
