/* Nouvelle /Pista — pista/grille.js : la programmation à l'échelle des heures (Figma 315:2), ordinateur et iPad.
   Chaque match est à son heure et sa hauteur dit sa durée. On le prend (à la souris tout de suite, au doigt en le tenant) :
   le haut de la carte donne l'heure, par pas de 5 min.
     - à moins de 10 min de la fin d'un match : accroché à sa suite, il le suivra même si l'horaire bouge ;
     - sur une autre carte : les deux échangent leur place ;
     - sur les 10 % du haut ou du bas d'une carte : inséré avant ou après, la suite se décale.
   Tout ce qu'on voit pendant le geste (heures, décalages, repos) sort du moteur, sur une copie du tournoi : rien ne part
   avant qu'on lâche. Échap annule. Au clavier, les mêmes déplacements sont dans la fiche du match (pista/programme.js). */
(function () {
  const PI = window.PI,
    D = PI.D,
    M = PI.M,
    E = window.Engine,
    esc = PI.esc,
    MIN = 60000,
    H = 60 * MIN,
    AIMANT = 10 * MIN;

  /* ---------- l'axe des heures : d'un instant à une hauteur, et retour ---------- */
  function axe(l, depart, pas) {
    const t = l.filter(x => x && x.start).sort((a, b) => a.start - b.start),
      heure = (x, haut) => {
        const d = new Date(x);
        if (haut && (d.getMinutes() || d.getSeconds())) d.setHours(d.getHours() + 1);
        d.setMinutes(0, 0, 0);
        return +d;
      };
    const a0 = heure(t.length ? t[0].start : depart),
      fin = t.reduce((x, y) => Math.max(x, y.end), a0 + 4 * H),
      b0 = heure(fin + 1.5 * H, true);
    // une nuit entre deux jours, ou plusieurs heures sans aucun match : le vide se resserre
    const vides = [];
    let occupe = a0;
    t.forEach(x => {
      if (x.start - occupe > 4 * H) vides.push([heure(occupe + H, true), heure(x.start - H / 2)]);
      occupe = Math.max(occupe, x.end);
    });
    const morceaux = [];
    let y = 0,
      a = a0;
    const ajouter = (b, h, saut) => {
      if (b > a) morceaux.push({ a, b, y, h, saut });
      y += h;
      a = b;
    };
    vides.forEach(([x1, x2]) => {
      ajouter(x1, ((x1 - a) / MIN) * pas);
      ajouter(x2, 56, true);
    });
    ajouter(b0, ((b0 - a) / MIN) * pas);
    const der = morceaux[morceaux.length - 1];
    const A = {
      y: x => {
        const s = morceaux.find(m => x < m.b) || der;
        return s.y + ((x - s.a) / (s.b - s.a)) * s.h;
      },
      t: v => {
        const s = morceaux.find(m => v < m.y + m.h) || der;
        return Math.max(a0, s.a + ((v - s.y) / s.h) * (s.b - s.a));
      },
      h: y,
      heures: []
    };
    morceaux.forEach(s => {
      if (s.saut) return A.heures.push({ x: s.a, saut: true });
      for (let x = s.a; x < s.b || (s === der && x <= s.b); x += H) A.heures.push({ x });
    });
    return A;
  }

  /* la place de chaque match dans sa colonne. Les matchs joués ont leurs vraies heures : saisis après coup ou finis très vite,
     ils se tassent sans jamais recouvrir les matchs à venir. */
  const fige = m => M.etat(m) === 'done' || M.etat(m) === 'live';
  const file = (T, court) => T.matches.filter(m => m.court === court && M.reel(m)).sort((a, b) => a.order - b.order);
  function places(T, tl, A) {
    const o = {};
    T.courts.forEach(c => {
      const l = file(T, c.id).filter(m => tl[m.id]),
        faits = l.filter(m => M.etat(m) === 'done'),
        suite = l.find(m => M.etat(m) !== 'done');
      let bas = 0;
      faits.forEach(m => {
        const y = Math.max(bas, A.y(tl[m.id].start)),
          h = Math.max(22, A.y(tl[m.id].end) - y);
        o[m.id] = { y, h };
        bas = y + h;
      });
      const limite = suite ? A.y(tl[suite.id].start) : Infinity;
      if (bas > limite) {
        const haut = o[faits[0].id].y,
          k = Math.max(0, limite - haut) / (bas - haut);
        faits.forEach(m => {
          o[m.id].y = haut + (o[m.id].y - haut) * k;
          o[m.id].h *= k;
        });
      }
      l.filter(m => M.etat(m) !== 'done').forEach(m => {
        const y = A.y(tl[m.id].start);
        o[m.id] = { y, h: Math.max(22, A.y(tl[m.id].end) - y) };
      });
    });
    return o;
  }
  const taille = h => (h < 34 ? 'mini' : h < 72 ? 'court' : 'plein');

  let vue = null; // l'axe et les horaires de la grille affichée
  PI.grilleProgramme = () => {
    const T = D.T,
      tl = M.horaires(),
      reste = M.nonProgrammes(),
      poses = T.matches.filter(m => m.court && M.reel(m) && tl[m.id]);
    if (!poses.length && !reste.length)
      return PI.etat('agenda', 'Rien à programmer', 'Les matchs apparaissent ici après le tirage.');
    // le match à venir le plus court garde ses trois lignes lisibles
    const durees = poses.filter(m => !fige(m)).map(m => (tl[m.id].end - tl[m.id].start) / MIN),
      pas = Math.min(3.2, Math.max(1.4, 76 / Math.min(60, ...durees))),
      t = T.tournament,
      A = axe(
        poses.map(m => tl[m.id]),
        +new Date(`${t.dateStart || PI.auj()}T${t.startTime || '09:00'}:00`),
        pas
      ),
      pl = places(T, tl, A);
    vue = { A, tl, pas };
    return `<div class="pi-grille" style="--nb:${T.courts.length}" role="group" aria-label="Programmation">
      <div class="pi-grille__tete" aria-hidden="true"><span></span>${T.courts.map(c => `<span>${esc(c.name)}</span>`).join('')}</div>
      <div class="pi-grille__corps" style="height:${Math.round(A.h)}px">${A.heures
        .map(
          h =>
            `<span class="pi-grille__heure${h.saut ? ' pi-grille__heure--saut' : ''}" style="top:${Math.round(A.y(h.x))}px" aria-hidden="true"><b>${h.saut ? '…' : esc(PI.heure(h.x))}</b></span>`
        )
        .join('')}${T.courts
        .map(
          (c, i) =>
            `<div class="pi-grille__col" style="--i:${i}" data-poser="${esc(c.id)}" role="group" aria-label="${esc(c.name)}">${file(
              T,
              c.id
            )
              .filter(m => pl[m.id])
              .map(m =>
                PI.carteMatch(m, false, {
                  h: PI.heure(tl[m.id].start),
                  style: `top:${pl[m.id].y.toFixed(1)}px;height:${Math.max(0, pl[m.id].h - 3).toFixed(1)}px`,
                  taille: taille(pl[m.id].h)
                })
              )
              .join('')}</div>`
        )
        .join('')}</div>
    </div>${
      reste.length
        ? `<h2 class="pi-section">Pas encore programmés</h2><div class="pi-creneau pi-creneau--large">${reste.map(m => PI.carteMatch(m)).join('')}</div><p class="t-petit t-second">Glisse un match sur la grille, ou lance la programmation automatique.</p>`
        : ''
    }`;
  };

  /* ---------- ce que propose la grille là où se trouve le haut de la carte ---------- */
  const nomM = m => 'M' + m.num;
  function proposer(m, court, y) {
    const { A, tl, pas } = vue,
      x = A.t(Math.max(0, y)),
      // le moteur range tout ce qui porte ce terrain, exemptés compris : les rangs se comptent sur cette liste
      rangs = D.T.matches.filter(z => z.court === court && z !== m).sort((a, b) => a.order - b.order),
      l = rangs.filter(z => M.reel(z) && tl[z.id]),
      debut = z => tl[z.id].start,
      fin = z => tl[z.id].end,
      suivant = z => l[l.indexOf(z) + 1],
      apres = z => {
        const s = suivant(z);
        return {
          sorte: s && debut(s) - fin(z) < MIN && !fige(s) ? 'inserer' : 'accrocher',
          dit: s && debut(s) - fin(z) < MIN ? `Entre ${nomM(z)} et ${nomM(s)}` : `À la suite du ${nomM(z)}`,
          voulu: fin(z),
          type: 'schedule/move',
          payload: { id: m.id, court, index: rangs.indexOf(z) + 1, at: null }
        };
      },
      refus = z => ({ sorte: 'refus', dit: M.etat(z) === 'live' ? 'Match en cours' : 'Match déjà joué' });
    const dessus = l.find(z => x >= debut(z) && x < fin(z));
    if (dessus) {
      const f = fin(dessus) - debut(dessus),
        bord = Math.max(0.1 * f, (8 / pas) * MIN),
        reste = fin(dessus) - x;
      if (fige(dessus)) {
        const s = suivant(dessus);
        return reste <= AIMANT && !(s && fige(s)) ? apres(dessus) : refus(dessus);
      }
      if (reste <= bord) return apres(dessus);
      if (x - debut(dessus) <= bord || !m.court) {
        const avant = l[l.indexOf(dessus) - 1];
        if (avant && debut(dessus) - fin(avant) < MIN) return apres(avant);
        return {
          sorte: 'inserer',
          dit: `Avant le ${nomM(dessus)}`,
          voulu: debut(dessus),
          type: 'schedule/move',
          payload: { id: m.id, court, index: rangs.indexOf(dessus), at: debut(dessus) }
        };
      }
      return {
        sorte: 'echanger',
        dit: `Échanger avec le ${nomM(dessus)}`,
        autre: dessus,
        type: 'schedule/swap',
        payload: { a: m.id, b: dessus.id }
      };
    }
    const avant = l.filter(z => fin(z) <= x).pop();
    if (l.some(z => fige(z) && debut(z) > x)) return { sorte: 'refus', dit: 'Des matchs sont déjà joués après' };
    if (avant && x - fin(avant) <= AIMANT) return apres(avant);
    const at = Math.round(x / (5 * MIN)) * 5 * MIN;
    return {
      sorte: 'poser',
      dit: '',
      voulu: at,
      type: 'schedule/move',
      payload: { id: m.id, court, index: avant ? rangs.indexOf(avant) + 1 : 0, at }
    };
  }

  /* la proposition jouée sur une copie : les vraies heures, ce qui se décale, et ce qui ne va pas */
  function essayer(m, p) {
    if (p.sorte === 'refus') return p;
    const T = PI.copie(D.T);
    try {
      E.reduce(T, { type: p.type, payload: p.payload });
    } catch (e) {
      return { sorte: 'refus', dit: e.message };
    }
    const tl = E.timeline(T, D.R),
      avant = vue.tl,
      n = T.matches.find(x => x.id === m.id);
    p.tl = tl;
    p.T = T;
    p.h = tl[m.id].start;
    const libre = x => x.id !== m.id && x.court && tl[x.id] && avant[x.id] && !fige(x);
    p.bouges = D.T.matches.filter(
      x => libre(x) && x !== p.autre && Math.abs(tl[x.id].start - avant[x.id].start) >= MIN
    );
    p.pareil = n.court === m.court && n.order === m.order && (n.notBefore || null) === (m.notBefore || null);
    if (p.pareil) p.dit = 'Reste à sa place';
    // un match ne passe jamais avant ceux dont il attend le résultat
    const attend = x =>
        E.depsOf(D.T, x)
          .map(M.match)
          .filter(d => d && M.reel(d)),
      faux = (x, h) => attend(x).find(d => h[d.id] && h[x.id] && h[x.id].start < h[d.id].end - MIN);
    const casse = D.T.matches.find(x => M.reel(x) && !fige(x) && faux(x, tl) && !(avant[x.id] && faux(x, avant)));
    if (casse) return { sorte: 'refus', dit: `${nomM(casse)} attend le résultat du ${nomM(faux(casse, tl))}` };
    if (p.voulu && p.h - p.voulu > 5 * MIN) {
      const r = D.R[m.id],
        cause =
          attend(m).find(d => tl[d.id] && Math.abs(tl[d.id].end - p.h) < MIN) ||
          D.T.matches.find(
            x =>
              x !== m &&
              tl[x.id] &&
              Math.abs(tl[x.id].end - p.h) < MIN &&
              [r.A, r.B].some(q => q && q !== 'BYE' && (q === D.R[x.id].A || q === D.R[x.id].B))
          );
      p.retard = cause ? `Pas avant la fin du ${nomM(cause)}` : `Pas avant ${PI.heure(p.h)}`;
    }
    p.repos = M.repos(m, p.h);
    return p;
  }

  /* ---------- le geste ---------- */
  const TENUE = 380; // ms, le doigt posé sans bouger
  let vientDeGlisser = false;
  document.addEventListener(
    'click',
    ev => {
      if (!vientDeGlisser || !ev.target.closest('.pi-match')) return;
      ev.preventDefault();
      ev.stopPropagation();
    },
    true
  );
  document.addEventListener(
    'dragstart',
    ev => ev.target.closest && ev.target.closest('.pi-match') && ev.preventDefault()
  );
  document.addEventListener('pointerdown', ev => {
    const carte = ev.target.closest('.pi-match[data-prenable]');
    if (!carte || ev.button || !ev.isPrimary || PI.enGlisse || !document.querySelector('.pi-grille')) return;
    if (ev.pointerType === 'touch') tenir(carte, ev);
    else prendre(carte, ev);
  });
  /* le match suit le doigt, pas la page. En place d'avance : le navigateur choisit dès que le doigt se pose */
  document.addEventListener('touchmove', e => PI.enGlisse && e.cancelable && e.preventDefault(), { passive: false });
  function tenir(carte, ev) {
    const menu = e => e.preventDefault(),
      finir = () => {
        clearTimeout(attente);
        removeEventListener('pointermove', bouge);
        removeEventListener('pointerup', fin);
        removeEventListener('pointercancel', fin);
      },
      fin = () => {
        finir();
        setTimeout(() => document.removeEventListener('contextmenu', menu));
      },
      bouge = e => Math.hypot(e.clientX - ev.clientX, e.clientY - ev.clientY) > 8 && fin();
    document.addEventListener('contextmenu', menu);
    const attente = setTimeout(() => {
      finir();
      if (!carte.isConnected) return fin();
      if (navigator.vibrate) navigator.vibrate(12);
      prendre(carte, ev, true);
      addEventListener('pointerup', fin, { once: true });
      addEventListener('pointercancel', fin, { once: true });
    }, TENUE);
    addEventListener('pointermove', bouge);
    addEventListener('pointerup', fin);
    addEventListener('pointercancel', fin);
  }

  const sel = id => `.pi-match[data-glisser="${CSS.escape(id)}"]`;
  function prendre(carte, ev, toutDeSuite) {
    const m = M.match(carte.dataset.glisser),
      grille = document.querySelector('.pi-grille'),
      corps = grille.querySelector('.pi-grille__corps'),
      r0 = carte.getBoundingClientRect(),
      prise = { x: ev.clientX - r0.left, y: ev.clientY - r0.top },
      contenu = carte.innerHTML;
    let ou = { x: ev.clientX, y: ev.clientY },
      main = null,
      p = null,
      cle = '',
      image = 0,
      marques = {};
    const poser = (classe, dans) => {
      const e = document.createElement('div');
      e.className = classe;
      e.hidden = true;
      e.setAttribute('aria-hidden', 'true');
      dans.append(e);
      return e;
    };
    const lever = () => {
      PI.enGlisse = true;
      document.documentElement.setAttribute('data-enmain', '');
      grille.setAttribute('data-enmain', '');
      const dur = E.durOf(D.T, D.R[m.id].fk) / MIN;
      main = document.createElement('div');
      main.className = 'pi-enmain';
      main.setAttribute('aria-hidden', 'true');
      const large = carte.closest('.pi-grille')
          ? r0.width
          : Math.min(r0.width, corps.querySelector('.pi-grille__col').offsetWidth),
        haut = Math.max(44, dur * vue.pas - 3);
      main.style.cssText = `width:${large}px;height:${haut}px`;
      prise.x = Math.min(prise.x, large - 12);
      prise.y = Math.min(prise.y, haut - 8);
      main.innerHTML = `<div class="pi-match" data-taille="${taille(haut)}">${contenu}</div><span class="pi-enmain__dit"></span>`;
      if (!main.querySelector('.pi-match__h'))
        main.querySelector('.pi-match__tete').insertAdjacentHTML('beforeend', '<span class="pi-match__h"></span>');
      (document.getElementById('pi') || document.body).append(main);
      marques = { vise: poser('pi-grille__vise', corps), repere: poser('pi-grille__repere', corps) };
      marques.repere.innerHTML = '<b></b>';
      carte.classList.add('pi-match--place');
      image = requestAnimationFrame(suivre);
    };
    /* la page et la grille avancent quand on approche d'un bord */
    const suivre = () => {
      if (!main) return;
      const v = ou.y < 96 ? ou.y - 96 : ou.y > innerHeight - 72 ? ou.y - innerHeight + 72 : 0,
        g = grille.getBoundingClientRect(),
        w = ou.x < g.left + 40 ? -1 : ou.x > g.right - 40 ? 1 : 0;
      if (v) scrollBy(0, Math.max(-14, Math.min(14, v / 5)));
      if (w) grille.scrollLeft += w * 8;
      montrer();
      image = requestAnimationFrame(suivre);
    };
    const montrer = () => {
      main.style.transform = `translate(${ou.x - prise.x}px, ${ou.y - prise.y}px)`;
      const col = [...corps.querySelectorAll('.pi-grille__col')].find(c => {
          const r = c.getBoundingClientRect();
          return ou.x >= r.left - 4 && ou.x < r.right + 4;
        }),
        c = corps.getBoundingClientRect(),
        y = ou.y - prise.y - c.top;
      const vaut = col && y > -40 && y < c.height ? proposer(m, col.dataset.poser, y) : null,
        k = vaut ? vaut.sorte + JSON.stringify(vaut.payload || vaut.dit) : '';
      if (k === cle) return;
      cle = k;
      p = vaut && essayer(m, vaut);
      dire(col);
    };
    const dire = col => {
      const bon = p && p.sorte !== 'refus',
        alerte = bon && !p.pareil && (p.retard || p.repos);
      const ton = !p ? '' : !bon ? 'refus' : alerte ? 'alerte' : p.sorte === 'accrocher' ? 'accroche' : 'primaire';
      grille.dataset.ton = ton;
      main.style.setProperty('--teinte', getComputedStyle(grille).getPropertyValue('--teinte'));
      main.style.setProperty('--sur-teinte', getComputedStyle(grille).getPropertyValue('--sur-teinte'));
      main.querySelector('.pi-match__h').textContent = bon ? PI.heure(p.h) : '';
      main.querySelector('.pi-enmain__dit').textContent = !p
        ? ''
        : !bon
          ? p.dit
          : [p.dit, !p.pareil && (p.retard || (p.repos && `Repos : ${p.repos.aura} min sur ${p.repos.faut}`))]
              .filter(Boolean)
              .join(' · ');
      const { vise, repere } = marques;
      repere.hidden = !bon;
      vise.hidden = !bon || !!p.autre; // un échange : c’est l’autre carte qui se marque
      const T = bon ? p.T : D.T,
        tl = bon ? p.tl : vue.tl,
        pl = places(T, tl, vue.A);
      if (bon) {
        if (vise.parentElement !== col) col.append(vise);
        vise.style.top = repere.style.top = pl[m.id].y + 'px';
        vise.style.height = pl[m.id].h - 3 + 'px';
        vise.toggleAttribute('data-barre', p.sorte === 'inserer');
        repere.firstElementChild.textContent = PI.heure(p.h);
      }
      // les autres montrent déjà où ils iront ; pour un échange, l'autre reste marqué et son double paraît à la place quittée
      const autre = bon && p.autre;
      grille.querySelectorAll('.pi-match[data-glisser]').forEach(e => {
        const id = e.dataset.glisser;
        if (id === m.id) return;
        const ici = autre && autre.id === id,
          q = ici ? places(D.T, vue.tl, vue.A)[id] : pl[id],
          h = (ici ? vue.tl : tl)[id];
        e.toggleAttribute('data-vise', !!ici);
        e.toggleAttribute('data-bouge', bon && p.bouges.some(x => x.id === id));
        if (q) e.style.top = q.y.toFixed(1) + 'px';
        const t = e.querySelector('.pi-match__h');
        if (t && h && e.hasAttribute('data-prenable') && !t.querySelector('.picto')) t.textContent = PI.heure(h.start);
      });
      // le contenu de la carte reste en place : le doigt s'appuie dessus tant qu'il ne se lève pas
      const vu = carte.querySelector('.pi-match__double');
      if (vu) vu.remove();
      carte.toggleAttribute('data-double', !!autre);
      if (autre && carte.closest('.pi-grille')) {
        const x = document.createElement('span');
        x.className = 'pi-match__double';
        x.innerHTML = grille.querySelector(sel(autre.id)).innerHTML;
        x.querySelector('.pi-match__h').textContent = PI.heure(tl[autre.id].start);
        carte.append(x);
      }
    };
    const bouge = e => {
      if (e.pointerId !== ev.pointerId) return;
      ou = { x: e.clientX, y: e.clientY };
      if (!main) {
        if (Math.hypot(ou.x - ev.clientX, ou.y - ev.clientY) < 6) return;
        lever();
      }
      e.preventDefault();
    };
    const fin = annule => {
      removeEventListener('pointermove', bouge);
      removeEventListener('pointerup', lache);
      removeEventListener('pointercancel', stop);
      removeEventListener('keydown', echap, true);
      removeEventListener('blur', stop);
      if (!main) return;
      cancelAnimationFrame(image);
      if (!annule) montrer(); // lâché juste après un dernier mouvement : la proposition est celle de cet endroit
      const r = main.getBoundingClientRect(),
        bon = !annule && p && p.sorte !== 'refus' && !p.pareil;
      main.remove();
      main = null;
      PI.enGlisse = false;
      document.documentElement.removeAttribute('data-enmain');
      vientDeGlisser = true;
      setTimeout(() => (vientDeGlisser = false), 60);
      // la carte finit son chemin depuis la main ; pour un échange, l'autre la croise
      window.Socle.transitions.deplacer([
        { sel: sel(m.id), r },
        ...(bon && p.autre
          ? [{ sel: sel(p.autre.id), r: grille.querySelector(sel(p.autre.id)).getBoundingClientRect() }]
          : [])
      ]);
      if (!bon) {
        if (!annule && p && p.sorte === 'refus')
          window.Socle.message({ etat: 'info', titre: `Match ${m.num} : ${p.dit}`, detail: 'Il reste à sa place.' });
        return PI.redessiner();
      }
      const n = p.bouges.length;
      D.agir(p.type, p.payload).then(
        () =>
          PI.fait(
            `Match ${m.num} à ${PI.heure(p.h)}`,
            [
              p.autre
                ? `Échangé avec le match ${p.autre.num}`
                : [M.nomTerrain(p.payload.court), p.dit].filter(Boolean).join(', '),
              n && `${PI.pluriel(n, 'match change', 'matchs changent')} d’heure`,
              p.retard,
              p.repos && `Repos court : ${p.repos.aura} min sur ${p.repos.faut}`
            ]
              .filter(Boolean)
              .join(' · ')
          ),
        () => PI.redessiner()
      );
      PI.redessiner();
    };
    const lache = e => {
        if (e.pointerId !== ev.pointerId) return;
        ou = { x: e.clientX, y: e.clientY };
        fin(false);
      },
      stop = () => fin(true),
      echap = e => {
        if (e.key !== 'Escape') return;
        if (main) e.stopPropagation();
        fin(true);
      };
    addEventListener('pointermove', bouge);
    addEventListener('pointerup', lache);
    addEventListener('pointercancel', stop);
    addEventListener('keydown', echap, true);
    addEventListener('blur', stop);
    if (toutDeSuite) lever();
  }
})();
