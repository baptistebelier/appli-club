/* Page publique d'un tournoi — suivre/arbre.js : les tableaux en arborescence. Un match qui a un exempt n'est jamais dessiné : la
   paire qui passe apparaît directement au tour suivant. Les mesures sont en rem : le tableau grandit avec le texte. */
(function () {
  const PI = window.PI,
    D = PI.D,
    M = PI.M,
    E = window.Engine,
    esc = PI.esc,
    SV = window.SV;
  const H = 5, // une case
    ECART = 0.75, // entre deux cases
    JEU = 1.75; // entre deux tours, pour les traits
  SV.rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize);

  /* le match d'où vient un côté, en sautant ceux qui ont un exempt */
  const source = (m, s, dans) => {
    let src = m['src' + s];
    for (let i = 0; src && src.from && src.take === 'W' && i < 8; i++) {
      const x = M.match(src.from);
      if (!x) return null;
      if (M.reel(x)) return dans.has(x.id) ? x : null;
      const r = D.R[x.id],
        cote = ['A', 'B'].find(c => (r[c] || 'BYE') !== 'BYE' || (x['src' + c] || {}).from);
      src = cote && x['src' + cote];
    }
    return null;
  };
  const cote = (m, s) => {
    const p = D.R[m.id][s],
      sc = M.score(m),
      g = D.R[m.id].winner,
      w = D.R[m.id].woTeam,
      nom = esc(M.cote(m, s));
    return `<span class="sv-case__cote${g && g !== p ? ' sv-case__cote--perd' : ''}${p && p === SV.suivie() ? ' sv-case__cote--suivie' : ''}">${
      E.isPair(p) ? `<a class="sv-nom" href="#/paire/${esc(p)}">${nom}</a>` : `<span class="sv-nom">${nom}</span>`
    }${
      w
        ? `<b class="sv-case__jeux">${w === s ? 'WO' : ''}</b>`
        : sc
          ? `<b class="sv-case__jeux">${sc.sets.map(x => `<span class="sv-jeu"><i>${x[s]}</i></span>`).join('')}</b>`
          : ''
    }</span>`;
  };

  /* ms : les matchs d'une même série */
  function dessin(ms, titre) {
    const dans = new Set(ms.map(m => m.id)),
      fils = new Map(ms.map(m => [m.id, ['A', 'B'].map(s => source(m, s, dans)).filter(Boolean)])),
      enfants = new Set([...fils.values()].flat().map(m => m.id)),
      racines = ms.filter(m => !enfants.has(m.id)),
      pos = new Map();
    const fond = m => 1 + Math.max(0, ...fils.get(m.id).map(fond));
    const tours = Math.max(...racines.map(fond));
    let ligne = 0;
    const placer = (m, col) => {
      const l = fils.get(m.id).map(x => placer(x, col - 1));
      const y = l.length ? l.reduce((a, b) => a + b, 0) / l.length : ligne++ * (H + ECART);
      pos.set(m.id, { col, y });
      return y;
    };
    racines.sort((a, b) => a.num - b.num).forEach(m => placer(m, tours - 1));
    // deux tours face à face d'un seul fils peuvent se toucher : on écarte
    for (let c = 0; c < tours; c++) {
      let bas = -9;
      [...pos.values()]
        .filter(p => p.col === c)
        .sort((a, b) => a.y - b.y)
        .forEach(p => (bas = p.y = Math.max(p.y, bas + H + ECART)));
    }
    const dispo = document.getElementById('sv-page').clientWidth / SV.rem(),
      l = Math.max(12.5, Math.min(21, (dispo - JEU * (tours - 1)) / tours)),
      pas = l + JEU,
      haut = Math.max(...[...pos.values()].map(p => p.y)) + H,
      large = tours * l + (tours - 1) * JEU,
      n = x => x.toFixed(2) + 'rem';
    const traits = ms
      .flatMap(m =>
        fils.get(m.id).map(f => {
          const a = pos.get(f.id),
            b = pos.get(m.id),
            x1 = a.col * pas + l,
            x2 = b.col * pas,
            y1 = a.y + H / 2,
            y2 = b.y + H / 2,
            mx = (x1 + x2) / 2;
          return `<path d="M${x1} ${y1}H${mx}V${y2}H${x2}"${D.R[f.id].winner ? ' data-fait' : ''}/>`;
        })
      )
      .join('');
    const noms = Array.from({ length: tours }, (_, c) => {
      const m = ms.find(x => pos.get(x.id).col === c);
      return m ? SV.tour(m) : '';
    });
    const cases = ms
      .map(m => {
        const p = pos.get(m.id),
          vif = M.etat(m) === 'live',
          h = M.etat(m) === 'done' || vif ? '' : SV.prevu(m);
        return `<article class="sv-case${vif ? ' sv-case--vif' : ''}" style="left:${n(p.col * pas)};top:${n(p.y + 2.25)};width:${n(l)};height:${n(H)}"${vif ? ` data-direct="${esc(m.id)}"` : ''} aria-label="${esc(SV.tour(m) + (h ? ', ' + h : ''))}">${cote(m, 'A')}${cote(m, 'B')}${h ? `<span class="sv-case__heure">${esc(SV.heureDe(m) || '')}</span>` : ''}</article>`;
      })
      .join('');
    const deborde = large > dispo + 0.5;
    return `<section class="sv-bloc-arbre" data-entre><h2 class="sv-titre">${esc(titre)}</h2>${
      deborde
        ? `<div class="sv-tours" role="group" aria-label="Aller à un tour">${noms.map((x, c) => `<button class="sv-puce" type="button" data-colonne="${n(c * pas).slice(0, -3)}">${esc(x)}</button>`).join('')}</div>`
        : ''
    }<div class="sv-arbre"${deborde ? ' tabindex="0" role="region" aria-label="Tableau, défile de gauche à droite"' : ''}><div class="sv-arbre__fond" style="width:${n(large)};height:${n(haut + 2.25)}">${noms.map((x, c) => `<span class="sv-arbre__tour" style="left:${n(c * pas)};width:${n(l)}">${esc(x)}</span>`).join('')}<svg style="top:2.25rem;width:${n(large)};height:${n(haut)}" viewBox="0 0 ${large} ${haut}" aria-hidden="true">${traits}</svg>${cases}</div></div></section>`;
  }

  /* le tableau final d'abord, puis les places, la consolante et les qualifications */
  SV.arbres = () => {
    const series = new Map();
    SV.T()
      .matches.filter(m => m.phase !== 'P' && M.reel(m))
      .forEach(m => {
        const k = `${m.phase === 'Q' ? 2 : m.conso ? 1 : 0}|${m.a}`;
        if (!series.has(k)) series.set(k, []);
        series.get(k).push(m);
      });
    const tri = k => k.split('|').map(Number);
    return [...series]
      .sort(([a], [b]) => tri(a)[0] - tri(b)[0] || tri(a)[1] - tri(b)[1])
      .map(([k, ms]) => {
        const [g, a] = tri(k),
          t = Math.max(...ms.map(m => m.size || 2)),
          places = a === 1 ? '' : t === 2 ? a + 'e place' : `Places ${a} à ${a + t - 1}`;
        return dessin(
          ms,
          g === 2
            ? 'Qualifications'
            : g === 1
              ? ['Consolante', places].filter(Boolean).join(', ')
              : places || 'Tableau final'
        );
      })
      .join('');
  };
})();
