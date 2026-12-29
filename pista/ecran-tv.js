/* Nouvelle /Pista — pista/ecran-tv.js : l'éditeur des écrans TV. Des thèmes prêts, seize couleurs à combiner par rôle,
   un sélecteur complet (carré, teinte, code hexadécimal), l'arrière-plan et sa force, avec l'aperçu en direct. Le même
   dans Réglages > Écran TV et dans le tournoi ouvert. Les choix sont dans des champs cachés : le formulaire qui
   l'entoure les relève et les enregistre. Il ne touche qu'à l'écran TV, jamais aux couleurs de l'appli.
   Le calcul des nuances est dans /js/tv-themes.js, les dessins de fond dans /css/tv-fonds.css. */
(function () {
  const PI = window.PI,
    P = PI.P,
    esc = PI.esc,
    E = window.Engine,
    T = window.ThemesTV,
    ROLES = Object.entries(T.ROLES), // [clé, [nom, à quoi elle sert]]
    CHAMP = { bg: 'cobg', primary: 'coprimary', accent: 'coaccent', accent2: 'coaccent2', motif: 'comotif' };
  const ANGLES = [
      ['round', 'Arrondis'],
      ['droit', 'Droits']
    ],
    TITRES = [
      ['pista', 'Pista'],
      ['street', 'Inclinés et surlignés'],
      ['sobre', 'Droits']
    ],
    DETAILS = [
      ['shadows', 'Ombres'],
      ['borders', 'Contours'],
      ['deco', 'Bandes décoratives']
    ];
  let role = 'bg', // la couleur qu'on est en train de choisir
    complet = false, // le sélecteur complet est ouvert
    teinte = 0; // gardée à part : un gris n'a pas de teinte

  /* ---------- des réglages du tournoi aux champs, et retour ---------- */
  const depart = p => {
    const c = T.couleurs(p.colors),
      l = Object.assign({}, E.DEFAULT_LOOK, p.look || {}),
      v = { coforce: String(c.force), font: l.font, bg: l.bg, corners: l.corners === 'droit' ? 'droit' : 'round' };
    ROLES.forEach(([k]) => (v[CHAMP[k]] = c[k]));
    v.style = l.style;
    DETAILS.forEach(([k]) => (v[k] = !!l[k]));
    return v;
  };
  const couleurs = v => {
    const c = { force: +v.coforce };
    ROLES.forEach(([k]) => (c[k] = v[CHAMP[k]]));
    return c;
  };
  const rendre = (p, v) => {
    const look = Object.assign({}, p.look);
    ['font', 'bg', 'corners', 'style'].forEach(k => (look[k] = v[k]));
    DETAILS.forEach(([k]) => (look[k] = !!v[k]));
    return { colors: Object.assign({}, p.colors, couleurs(v)), look };
  };

  /* les polices de l'écran TV : chargées seulement quand on ouvre l'éditeur */
  const polices = () => {
    if (document.querySelector('link[data-polices-tv]')) return;
    const l = document.createElement('link');
    Object.assign(l, { rel: 'stylesheet', href: '/fonts/fonts.css' });
    l.dataset.policesTv = '';
    document.head.append(l);
  };

  /* ---------- l'aperçu : l'écran entier, en petit ---------- */
  const jetons = v =>
    Object.entries(T.jetons(couleurs(v)))
      .map(([k, x]) => `--${k}:${x}`)
      .join(';') + `;--titre:'${E.LOOK_FONTS[v.font] || 'Anton'}',Anton,sans-serif`;
  const paire = (n, s, p) => `<span class="tv-ed__paire"><b>${n}</b><b>${s}</b><i>${p}</i></span>`;
  const apercu = (v, o) =>
    `<div class="tv-ed__ecran" role="img" aria-label="Aperçu de l’écran TV"><div class="tv-ed__scene" data-fond="${esc(v.bg)}" data-angles="${esc(v.corners)}" style="${esc(jetons(v))}"><span class="tv-fond"></span>
      <span class="tv-ed__tete"><b>En direct</b><span>${o.logo ? `<img src="${esc(o.logo)}" alt="">` : `<b>${esc(o.club || 'Ton club')}</b>`}<b>14 h 30</b></span></span>
      <span class="tv-ed__une"><span><b>Terrain 1</b><u>Demi-finale</u></span>${paire('ROUX FAURE', '6 3', '30')}${paire('MARTIN BLANC', '4 2', '15')}</span>
      <span class="tv-ed__carte"><b>Terrain 2</b><u>à 15 h</u><em>COLIN PETIT</em></span>
      <span class="tv-ed__carte tv-ed__carte--bas"><b>Résultat</b><u>terrain 3</u><em>6-4 6-2</em></span>
      <span class="tv-ed__pied">Finale à 18 h<u>Nos partenaires</u></span></div></div>`;
  const mesure = new ResizeObserver(l => l.forEach(x => x.target.style.setProperty('--e', x.contentRect.width / 1920)));
  new MutationObserver(() =>
    document.querySelectorAll('.tv-ed__ecran:not([data-mesure])').forEach(e => {
      e.dataset.mesure = '';
      mesure.observe(e);
    })
  ).observe(document.documentElement, { childList: true, subtree: true });

  /* ---------- le sélecteur complet : teinte, intensité et clarté ---------- */
  const versTsv = h => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255),
      M = Math.max(r, g, b),
      d = M - Math.min(r, g, b),
      t = !d ? -1 : M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [t < 0 ? -1 : t * 60, M ? d / M : 0, M];
  };
  const versHex = (t, s, v) =>
    '#' +
    [5, 3, 1]
      .map(n => {
        const k = (n + t / 60) % 6;
        return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))))
          .toString(16)
          .padStart(2, '0');
      })
      .join('');
  const actuelle = v => v[CHAMP[role]] || T.jetons(couleurs(v)).motif;
  const place = v => {
    const [t, s, c] = versTsv(actuelle(v));
    if (t >= 0 && versHex(teinte, s, c) !== actuelle(v)) teinte = t;
    return [s, c];
  };
  const selecteur = v => {
    const [s, c] = place(v),
      h = actuelle(v);
    return `<div class="tv-ed__complet" style="--teinte:${versHex(teinte, 1, 1)};--x:${s * 100}%;--y:${(1 - c) * 100}%;--ici:${h}"><div class="tv-ed__carre" data-tv-carre role="slider" tabindex="0" aria-label="Intensité et clarté" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(s * 100)}" aria-valuetext="Intensité ${Math.round(s * 100)} %, clarté ${Math.round(c * 100)} %"><i></i></div>
      <input class="tv-ed__teinte" type="range" min="0" max="359" step="1" value="${Math.round(teinte)}" data-tv-teinte aria-label="Teinte">
      <div class="tv-ed__code"><i aria-hidden="true"></i>${PI.champ('', 'Code hexadécimal', h.toUpperCase(), { max: 7 }).replace('name=""', 'data-tv-hex autocomplete="off" spellcheck="false"')}</div></div>`;
  };

  /* ---------- les morceaux de l'éditeur ---------- */
  const themes = v => {
    const ici = T.theme(couleurs(v));
    return (ici ? [] : [['', 'Le mien', v.cobg, v.coprimary, v.coaccent, v.coaccent2]])
      .concat(T.THEMES)
      .map(
        ([k, nom, f, c, a, d]) =>
          `<button class="tv-ed__theme" type="button" role="radio" aria-checked="${k === ici}" data-tv-theme="${k}"><span aria-hidden="true" style="background:${f}"><i style="background:${a}"></i><i style="background:${c}"></i><i style="background:${d}"></i></span><span>${nom}${P('cocher')}</span></button>`
      )
      .join('');
  };
  const roles = v =>
    ROLES.map(
      ([k, [nom]]) =>
        `<button class="tv-ed__role" type="button" role="radio" aria-checked="${k === role}" data-tv-role="${k}"><i style="background:${v[CHAMP[k]] || T.jetons(couleurs(v)).motif}" aria-hidden="true"></i>${nom}</button>`
    ).join('');
  const pastilles = v =>
    (role === 'motif' ? [['Automatique', '']] : [])
      .concat(T.PALETTE)
      .map(
        ([nom, h]) =>
          `<button class="tv-ed__pastille" type="button" role="radio" aria-checked="${h === v[CHAMP[role]]}" data-tv-couleur="${h}" aria-label="${nom}" title="${nom}" style="--ici:${h || T.jetons(Object.assign(couleurs(v), { motif: '' })).motif};--sur:${T.jetons({ accent: h || T.jetons(couleurs(v)).motif })['sur-accent']}">${h ? '' : '<span>Auto</span>'}${P('cocher')}</button>`
      )
      .join('');
  const detail = () => T.ROLES[role][1];
  const fonds = v =>
    T.FONDS.map(
      ([k, nom]) =>
        `<button class="tv-ed__fond" type="button" role="radio" aria-checked="${k === v.bg}" data-tv-fond="${k}"><span class="tv-ed__dessin" data-fond="${k}" aria-hidden="true"><span class="tv-fond"></span></span><span>${nom}${P('cocher')}</span></button>`
    ).join('');
  const bloc = (nom, corps) =>
    `<div class="reglages__bloc"><h3 class="reglages__nom">${nom}</h3><div class="carte tv-ed__boite">${corps}</div></div>`;
  const vue = (v, o = {}) => {
    polices();
    return `<div class="tv-ed" data-tv-editeur>${Object.values(CHAMP)
      .concat('bg')
      .map(k => `<input type="hidden" name="${k}" value="${esc(v[k])}">`)
      .join('')}<div class="tv-ed__colle" data-tv-apercu>${apercu(v, o)}</div>
      ${bloc('Thèmes', `<div class="tv-ed__themes" role="radiogroup" aria-label="Thème de l’écran" data-tv-themes>${themes(v)}</div>`)}
      ${bloc('Mes couleurs', `<div class="tv-ed__roles" role="radiogroup" aria-label="Couleur à changer" data-tv-roles>${roles(v)}</div><p class="t-petit t-second" data-tv-detail>${detail()}</p><div class="tv-ed__pastilles" role="radiogroup" aria-label="Couleur" data-tv-pastilles>${pastilles(v)}</div><button class="bouton bouton--surface" type="button" data-tv-complet aria-expanded="${complet}">${P(complet ? 'haut' : 'plus')}<span class="bouton__nom">${complet ? 'Moins de couleurs' : 'Plus de couleurs'}</span></button><div data-tv-selecteur>${complet ? selecteur(v) : ''}</div><p class="t-petit t-second">Les textes s’éclaircissent ou foncent tout seuls pour rester lisibles de loin.</p>`)}
      ${bloc('Arrière-plan', `<div class="tv-ed__fonds" role="radiogroup" aria-label="Arrière-plan" data-tv-fonds style="${esc(jetons(v))}">${fonds(v)}</div><label class="reglette"><span class="reglette__tete"><span>Force du dessin</span><output>${v.coforce} %</output></span><input type="range" name="coforce" min="0" max="100" step="5" value="${v.coforce}" style="--v:${v.coforce}%" aria-label="Force du dessin"></label>`)}
      ${bloc('Titres et cartes', `<div class="tv-ed__deux">${PI.choix('font', 'Police des titres', Object.entries(E.LOOK_FONTS), v.font)}${PI.choix('corners', 'Coins des cartes', ANGLES, v.corners)}</div>`)}
      ${bloc('Bandeau de score du stream', `${PI.choix('style', 'Titres', TITRES, v.style)}<div>${DETAILS.map(([k, n]) => `<label class="ligne-reglage"><span class="ligne-reglage__nom">${n}</span><span class="interrupteur"><input type="checkbox" role="switch" name="${k}"${v[k] ? ' checked' : ''}><span class="interrupteur__piste"><span class="interrupteur__bouton"></span></span></span></label>`).join('')}</div>`)}</div>`;
  };

  /* ---------- lire et changer, sans redessiner : le défilement et le doigt restent où ils sont ---------- */
  const lire = r => {
    const v = {};
    r.querySelectorAll('input[name]').forEach(i => (v[i.name] = i.type === 'checkbox' ? i.checked : i.value));
    r.querySelectorAll('[data-choix-nom]').forEach(d => {
      const s = d.querySelector('.option[aria-selected="true"]');
      v[d.dataset.choixNom] = s ? s.dataset.v : '';
    });
    return v;
  };
  const poser = (r, sel, html) => {
    const z = r.querySelector(sel),
      ici = z.contains(document.activeElement) ? [...z.children].indexOf(document.activeElement) : -1;
    z.innerHTML = html;
    if (ici >= 0) (z.querySelector('[aria-checked="true"]') || z.children[ici] || z).focus({ preventScroll: true });
  };
  const suivre = (r, sauf) => {
    const v = lire(r),
      s = r.querySelector('.tv-ed__scene');
    s.style.cssText = jetons(v);
    s.dataset.fond = v.bg;
    s.dataset.angles = v.corners;
    r.querySelector('[data-tv-fonds]').style.cssText = jetons(v);
    poser(r, '[data-tv-themes]', themes(v));
    poser(r, '[data-tv-roles]', roles(v));
    poser(r, '[data-tv-pastilles]', pastilles(v));
    r.querySelector('[data-tv-detail]').textContent = detail();
    r.querySelectorAll('[data-tv-fond]').forEach(b =>
      b.setAttribute('aria-checked', String(b.dataset.tvFond === v.bg))
    );
    const z = r.querySelector('[data-tv-selecteur]');
    if (!complet) z.innerHTML = '';
    else if (!z.firstElementChild) z.innerHTML = selecteur(v);
    else {
      const [i, c] = place(v),
        k = z.firstElementChild,
        carre = k.querySelector('[data-tv-carre]'),
        h = actuelle(v);
      k.style.cssText = `--teinte:${versHex(teinte, 1, 1)};--x:${i * 100}%;--y:${(1 - c) * 100}%;--ici:${h}`;
      carre.setAttribute('aria-valuenow', Math.round(i * 100));
      carre.setAttribute('aria-valuetext', `Intensité ${Math.round(i * 100)} %, clarté ${Math.round(c * 100)} %`);
      const [g, x] = [k.querySelector('[data-tv-teinte]'), k.querySelector('[data-tv-hex]')];
      if (g !== sauf) g.value = Math.round(teinte);
      if (x !== sauf) x.value = h.toUpperCase();
    }
  };
  const changer = (r, o, sauf) => {
    Object.keys(o).forEach(k => (r.querySelector(`input[name="${k}"]`).value = o[k]));
    suivre(r, sauf);
    r.querySelector('input[name="cobg"]').dispatchEvent(new Event('change', { bubbles: true })); // le formulaire relève
  };

  document.addEventListener('click', ev => {
    const r = ev.target.closest('[data-tv-editeur]');
    if (!r) return;
    const b = ev.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.tvTheme) {
      const [, , f, c, a, e] = T.THEMES.find(x => x[0] === d.tvTheme);
      changer(r, { cobg: f, coprimary: c, coaccent: a, coaccent2: e, comotif: '' });
    } else if (d.tvRole) {
      role = d.tvRole;
      suivre(r);
    } else if (d.tvCouleur != null) changer(r, { [CHAMP[role]]: d.tvCouleur });
    else if (d.tvFond) changer(r, { bg: d.tvFond });
    else if (d.tvComplet != null) {
      complet = !complet;
      b.setAttribute('aria-expanded', String(complet));
      b.innerHTML = `${P(complet ? 'haut' : 'plus')}<span class="bouton__nom">${complet ? 'Moins de couleurs' : 'Plus de couleurs'}</span>`;
      suivre(r);
    } else if (b.matches('.option')) setTimeout(() => r.isConnected && suivre(r)); // le socle pose d'abord le choix
  });
  document.addEventListener('input', ev => {
    const el = ev.target,
      r = el.closest && el.closest('[data-tv-editeur]');
    if (!r) return;
    if (el.matches('[data-tv-teinte]')) {
      const [s, c] = place(lire(r));
      teinte = +el.value;
      // un gris ou un noir n'a pas de teinte : la bouger lui en donne une
      changer(r, { [CHAMP[role]]: versHex(teinte, s < 0.05 ? 0.7 : s, c < 0.1 ? 0.5 : c) }, el);
    } else if (el.matches('[data-tv-hex]')) {
      let h = el.value.trim().replace(/^#?/, '#').toLowerCase();
      if (/^#[0-9a-f]{3}$/.test(h)) h = '#' + [...h.slice(1)].map(x => x + x).join('');
      if (T.valide(h)) changer(r, { [CHAMP[role]]: h }, el);
    } else if (el.name === 'coforce') {
      el.style.setProperty('--v', el.value + '%');
      el.closest('.reglette').querySelector('output').textContent = el.value + ' %';
      suivre(r);
    } else if (el.name) suivre(r);
  });
  /* le carré : au doigt, à la souris et aux flèches */
  const viser = (r, s, c) =>
    changer(r, { [CHAMP[role]]: versHex(teinte, Math.max(0, Math.min(1, s)), Math.max(0, Math.min(1, c))) });
  const pointer = ev => {
    const z = ev.target.closest && ev.target.closest('[data-tv-carre]');
    if (!z || (ev.type === 'pointermove' && !z.hasPointerCapture(ev.pointerId))) return;
    if (ev.type === 'pointerdown') z.setPointerCapture(ev.pointerId);
    const q = z.getBoundingClientRect();
    viser(z.closest('[data-tv-editeur]'), (ev.clientX - q.left) / q.width, 1 - (ev.clientY - q.top) / q.height);
  };
  ['pointerdown', 'pointermove'].forEach(t => document.addEventListener(t, pointer));
  document.addEventListener('keydown', ev => {
    const z = ev.target.closest && ev.target.closest('[data-tv-carre]'),
      pas = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key];
    if (!z || !pas) return;
    ev.preventDefault();
    const r = z.closest('[data-tv-editeur]'),
      [s, c] = place(lire(r));
    viser(r, s + pas[0] * 0.03, c + pas[1] * 0.03);
  });

  PI.ecranTV = { depart, rendre, vue, lire };
})();
