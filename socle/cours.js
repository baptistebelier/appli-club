/* Choisir un cours (25/12/2026, Figma 188:95) : la même brique sur la page publique de /Dojo et dans /Buvette.
   Un terrain par nombre de joueurs, les variantes dans la carte, une carte à poinçonner par pack, une carte par abonnement.
   Ici, seulement de l'affichage : celui qui l'utilise donne « attr(type, id) », les attributs du bouton touché. */
(function () {
  const esc = s =>
    String(s == null ? '' : s).replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  const P = n => window.Socle.picto(n, 'picto');
  const euros = n => {
    const v = Math.round(+n * 100) / 100;
    return v.toLocaleString('fr-FR', { minimumFractionDigits: v % 1 ? 2 : 0 }) + ' €';
  };
  const duree = m => (m % 60 ? (m >= 60 ? `${Math.floor(m / 60)} h ${m % 60}` : `${m} min`) : `${m / 60} h`);

  /* le terrain vu du dessus : les élèves pleins, l'enseignant en cercle */
  const PLACES = [
    [58, 27],
    [58, 73],
    [142, 27],
    [142, 73],
    [22, 50],
    [178, 50],
    [82, 50],
    [118, 50]
  ];
  function terrain(n) {
    const l = n === 1 ? [[58, 50]] : PLACES.slice(0, Math.min(n, 8)),
      prof = n > 2 ? [100, 50] : [142, 50];
    return `<svg class="co-terrain" viewBox="0 0 200 100" aria-hidden="true"><path class="co-lignes" pathLength="1" d="M4 4h192v92H4zM36 4v92M164 4v92M36 50h128"/><path class="co-filet" d="M100 0v100"/>${n > 6 ? '' : `<circle class="co-prof" cx="${prof[0]}" cy="${prof[1]}" r="7"/>`}${l
      .map(([x, y], i) => `<circle class="co-joueur" style="--i:${i}" cx="${x}" cy="${y}" r="9"/>`)
      .join('')}</svg>`;
  }

  /* ---------- les formules, rangées par nombre de joueurs ---------- */
  const FAMILLES = [
    ['solo', 'Individuel', 'Toi et ton enseignant', n => n === 1],
    ['duo', 'À deux', 'Avec ton partenaire', n => n === 2],
    ['groupe', 'Collectif', 'En petit groupe', n => n > 2]
  ];
  const familles = l =>
    FAMILLES.map(([cle, nom, detail, ok]) => ({
      cle,
      nom,
      detail,
      l: l
        .filter(f => ok(Math.max(1, +f.joueurs || 1)))
        .sort((a, b) => a.joueurs - b.joueurs || a.duree - b.duree || a.prix - b.prix)
    })).filter(f => f.l.length);
  const chacun = f => f.par === 'personne' && +f.joueurs > 1;
  const prix = f => euros(f.prix) + (chacun(f) ? ' chacun' : '');
  const distincts = (l, k) => new Set(l.map(f => f[k])).size === l.length;
  /* ce qui distingue les variantes d'une carte : la durée, le nombre de joueurs, sinon leur nom */
  function question(l) {
    const memeNom =
      new Set(
        l.map(f =>
          String(f.nom)
            .toLowerCase()
            .replace(/\d+|\bh\b|\bmin\w*|\bheures?\b|[^a-zà-ÿ]+/g, '')
        )
      ).size === 1;
    if (memeNom && distincts(l, 'duree')) return ['Combien de temps ?', f => duree(f.duree), () => ''];
    if (memeNom && distincts(l, 'joueurs'))
      return [
        `Vous serez combien ?${l.every(chacun) ? ' Prix par personne.' : ''}`,
        f => 'À ' + f.joueurs,
        f => duree(f.duree)
      ];
    return ['Quelle séance ?', f => f.nom, f => `${duree(f.duree)}${f.joueurs > 2 ? ', à ' + f.joueurs : ''}`];
  }
  function formules(l, choisi, attr, bouge) {
    return `<div class="co-cartes">${familles(l)
      .map(fam => {
        const f = fam.l.find(x => x.id === choisi),
          moins = fam.l.reduce((a, b) => (b.prix < a.prix ? b : a));
        if (!f)
          return `<button class="co-carte co-carte--pliee" type="button" ${attr('f', fam.l[0].id)}><span class="co-vignette">${terrain(fam.l[0].joueurs)}</span><span class="co-textes"><span class="co-nom">${esc(fam.nom)}</span><span class="co-detail">${esc(fam.detail)}</span></span><span class="co-prix co-prix--petit">${fam.l.length > 1 ? 'dès ' : ''}${esc(prix(moins))}</span></button>`;
        const [q, nom, detail] = question(fam.l);
        return `<section class="co-carte co-carte--ouverte"${bouge ? ' data-neuve' : ''} aria-label="${esc(fam.nom)}"><div class="co-scene">${terrain(f.joueurs)}</div><div class="co-tete"><span class="co-textes"><span class="co-nom">${esc(fam.nom)}</span><span class="co-detail">${esc(fam.l.length > 1 ? fam.detail : `${f.nom}, ${duree(f.duree)}`)}</span></span><span class="co-prix"><span class="co-roule">${esc(euros(f.prix))}</span>${chacun(f) ? '<small>chacun</small>' : ''}</span></div>${
          fam.l.length > 1
            ? `<p class="co-question">${esc(q)}</p><div class="co-variantes" role="radiogroup" aria-label="${esc(q)}">${fam.l
                .map(
                  x =>
                    `<button class="co-variante" type="button" role="radio" aria-checked="${x === f}" ${attr('f', x.id)}><span>${esc(nom(x))}</span><small>${esc([detail(x), euros(x.prix)].filter(Boolean).join(' · '))}</small></button>`
                )
                .join('')}</div>`
            : ''
        }</section>`;
      })
      .join('')}</div>`;
  }

  /* ---------- la vitrine : une carte par façon de jouer, tous les prix visibles, chacun mène à la réservation (Figma 201:2, A) ---------- */
  function vitrine(l, attr) {
    return `<div class="co-cartes co-vitrine">${familles(l)
      .map(fam => {
        const memes = k => new Set(fam.l.map(f => f[k])).size === 1,
          noms = fam.l.map(f =>
            [memes('joueurs') ? '' : 'À ' + f.joueurs, memes('duree') && !memes('joueurs') ? '' : duree(f.duree)]
              .filter(Boolean)
              .join(', ')
          ),
          // deux formules de même durée et de même nombre : leur nom les distingue
          clair = new Set(noms).size === noms.length;
        const detail = [
          fam.detail,
          memes('duree') && !memes('joueurs') && duree(fam.l[0].duree),
          fam.l.every(chacun) && 'prix par joueur'
        ]
          .filter(Boolean)
          .join(', ');
        return `<section class="co-carte" aria-label="${esc(fam.nom)}"><div class="co-carte--pliee"><span class="co-vignette co-vignette--large">${terrain(Math.max(...fam.l.map(f => +f.joueurs || 1)))}</span><span class="co-textes"><span class="co-nom">${esc(fam.nom)}</span><span class="co-detail">${esc(detail)}</span></span></div><div class="co-tarifs">${fam.l
          .map(
            (f, i) =>
              `<button class="co-tarif" type="button" ${attr('f', f.id)}><span>${esc(clair ? noms[i] : f.nom)}</span><b>${esc(euros(f.prix))}</b></button>`
          )
          .join('')}</div></section>`;
      })
      .join('')}</div>`;
  }

  /* ---------- la carte à poinçonner ---------- */
  const MOIS = 'jfmamjjasond';
  /* neufs : un nombre, ou les dates choisies [{ d, t }] ; chacune s'inscrit alors dans son rond */
  /* prevues : déjà posées, pas encore faites */
  function ronds(total, faits, choix = 0, prevues = 0) {
    const n = Math.min(total, 20),
      poses = Array.isArray(choix) ? choix : [],
      neufs = Array.isArray(choix) ? choix.length : choix;
    const dedans = i => {
      const p = poses[i - faits];
      return i >= faits && p
        ? `${+p.d.slice(8)} ${MOIS[+p.d.slice(5, 7) - 1]}.`
        : i < faits + neufs
          ? P('cocher')
          : i + 1;
    };
    const pose = i => {
      const p = i >= faits && poses[i - faits];
      return p ? ` data-pose="${esc(p.d + '@' + p.t)}"` : '';
    };
    return `<span class="co-ronds" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<span class="co-rond"${i < faits ? ' data-fait' : i < faits + neufs ? ' data-neuf' : i < faits + neufs + prevues ? ' data-prevu' : ''}${pose(i)} style="--i:${Math.max(0, i - faits)}">${dedans(i)}</span>`).join('')}${total > n ? `<span class="co-rond co-rond--plus">+${total - n}</span>` : ''}</span>`;
  }
  function packs(l, toutes, choisi, attr, simple, dates = []) {
    return `<div class="co-cartes"${simple ? '' : ' role="radiogroup" aria-label="Packs"'}>${l
      .map(p => {
        const f = toutes.find(x => x.id === p.formule),
          gain = f ? Math.round(f.prix * p.seances - p.prix) : 0;
        return `<button class="co-carte co-pack" type="button"${simple ? '' : ` role="radio" aria-checked="${p.id === choisi}"`} ${attr('p', p.id)}><span class="co-tete"><span class="co-textes"><span class="co-nom">${esc(p.nom)}</span><span class="co-detail">${esc([f && f.joueurs > 1 ? 'À ' + f.joueurs : '', duree(p.duree), p.stage ? 'sur une semaine' : p.validite ? `valable ${p.validite} mois` : ''].filter(Boolean).join(', '))}</span></span><span class="co-prix">${esc(euros(p.prix))}</span></span>${ronds(p.seances, 0, p.id === choisi ? dates : 0)}<span class="co-pied"><span>${esc(euros(p.prix / p.seances))} la séance</span>${gain >= 1 ? `<span class="co-gain">${esc(euros(gain))} de moins</span>` : ''}</span></button>`;
      })
      .join('')}</div>`;
  }

  /* ---------- les abonnements : un ensemble par carte, ses durées dedans ---------- */
  const PERIODE = { mois: 'par mois', trimestre: 'par trimestre', '6 mois': 'tous les 6 mois', an: 'par an' };
  const parPeriode = a => PERIODE[a.periode] || 'par mois';
  /* « Abonnement du club · Individuel 1 h · 6 mois » : l'ensemble, l'abonnement, la durée d'engagement */
  const ENGAGEMENT = /^\d+\s*(mois|ans?|semaines?|trimestres?)$/i;
  const nomAbo = a => {
    const l = String(a.nom)
        .split(' · ')
        .map(x => x.trim())
        .filter(Boolean),
      option = l.length > 1 && ENGAGEMENT.test(l[l.length - 1]) ? l.pop() : '',
      ens = l.length > 1 ? l.shift() : '';
    return { ens, nom: l.join(' · '), option };
  };
  const engagement = a =>
    a.engagement > 1
      ? `Engagement ${a.periode === 'mois' ? a.engagement + ' mois' : a.periode === 'an' ? a.engagement + ' ans' : `${a.engagement} fois ${a.periode === 'trimestre' ? '3 mois' : '6 mois'}`}`
      : 'Sans engagement';
  const joueursDe = (x, toutes) => +x.joueurs || +((toutes || []).find(f => f.id === x.formule) || {}).joueurs || 0;
  const aCombien = n => (n > 2 ? 'à ' + n : n === 2 ? 'à deux' : n === 1 ? 'seul avec ton enseignant' : '');
  /* une carte par abonnement ; dedans, seulement ce qui reste à choisir : la durée d'engagement */
  function abos(l, choisi, attr, toutes) {
    const cartes = [];
    l.forEach(a => {
      const n = nomAbo(a),
        c = n.option && cartes.find(x => x.ens === n.ens && x.nom === n.nom && x.l[0].option);
      if (c) c.l.push({ a, option: n.option });
      else cartes.push({ ...n, l: [{ a, option: n.option }] });
    });
    const carte = c => {
      const x = c.l.find(y => y.a.id === choisi),
        moins = c.l.reduce((p, y) => (y.a.prix < p.a.prix ? y : p)),
        plus = Math.max(...c.l.map(y => +y.a.prix)),
        a = (x || c.l[0]).a,
        n = Math.max(1, +a.parMois || 4),
        j = joueursDe(a, toutes);
      return `<section class="co-carte co-abo" data-choisi="${!!x}"><button class="co-abo__haut" type="button" aria-pressed="${!!x}" ${attr('a', a.id)}><span class="co-vignette">${terrain(j || 1)}</span><span class="co-textes"><span class="co-nom">${esc(c.nom)}</span><span class="co-detail">${esc([duree(a.duree), aCombien(j)].filter(Boolean).join(', '))}</span></span><span class="co-prix">${!x && c.l.length > 1 ? '<small class="co-des">dès</small>' : ''}${esc(euros((x || moins).a.prix))}<small>${parPeriode(a)}</small></span></button><p class="co-rythme">${P('agenda')}<span>${+a.parSemaine === 1 || n === 4 ? '1 séance par semaine' : `${n} ${n > 1 ? 'séances' : 'séance'} par mois`}</span></p>${
        c.l.length > 1
          ? `<div class="co-variantes" role="radiogroup" aria-label="Durée de l’abonnement">${c.l
              .map(
                y =>
                  `<button class="co-variante" type="button" role="radio" aria-checked="${y === x}" ${attr('a', y.a.id)}><span>${esc(y.option)}</span><small>${esc(euros(y.a.prix))}${plus - y.a.prix >= 1 && y.a.periode === 'mois' ? esc(`, ${euros(plus - y.a.prix)} de moins par mois`) : ''}</small></button>`
              )
              .join('')}</div>`
          : `<p class="co-detail">${esc(engagement(a))}</p>`
      }</section>`;
    };
    return [...new Set(cartes.map(c => c.ens))]
      .map(
        ens =>
          `${ens ? `<h2 class="co-ensemble">${esc(ens)}</h2>` : ''}<div class="co-cartes">${cartes
            .filter(c => c.ens === ens)
            .map(carte)
            .join('')}</div>`
      )
      .join('');
  }

  /* ---------- les filtres : seulement ceux qui séparent vraiment les offres montrées ---------- */
  const FILTRES = [
    ['joueurs', 'Joueurs', (x, t) => joueursDe(x, t), v => (v === 1 ? 'Seul' : v === 2 ? 'À deux' : 'À ' + v)],
    ['duree', 'Durée d’une séance', x => +x.duree || 0, v => duree(v)],
    ['seances', 'Nombre de séances', x => +x.seances || 0, v => v + ' séances'],
    ['stage', 'Rythme', x => (x.seances ? (x.stage ? 2 : 1) : 0), v => (v === 2 ? 'Stage' : 'Toute l’année')],
    ['engagement', 'Engagement', x => (x.periode ? +x.engagement || 1 : 0), v => (v > 1 ? v + ' mois' : 'Sans')],
    ['sport', 'Sport', x => x.sport || 0, v => v]
  ];
  const passe = (x, choix, toutes, sauf) =>
    FILTRES.every(([k, , lire]) => k === sauf || !choix[k] || String(lire(x, toutes)) === String(choix[k]));
  /* l : les offres d'une sorte ; choix : { joueurs: '2', duree: '60'… } → { l: celles qui restent, html, n: filtres posés } */
  function filtrer(l, toutes, choix, attr, ouvert) {
    const groupes = FILTRES.map(([k, nom, lire, dire]) => ({
      k,
      nom,
      dire,
      v: [...new Set(l.map(x => lire(x, toutes)).filter(Boolean))].sort((a, b) => (a > b ? 1 : -1))
    })).filter(g => g.v.length > 1);
    // un filtre qui ne veut rien dire ici (autre sorte d'offre) est oublié ; plus rien à montrer : on repart de tout
    let c = Object.fromEntries(
      groupes.filter(g => g.v.some(v => String(v) === String(choix[g.k]))).map(g => [g.k, choix[g.k]])
    );
    if (!l.some(x => passe(x, c, toutes))) c = {};
    const reste = l.filter(x => passe(x, c, toutes)),
      n = Object.keys(c).length;
    if (l.length < 4 || !groupes.length) return { l: reste, html: '', n };
    return {
      l: reste,
      n,
      html: `<section class="co-filtres" aria-label="Filtrer les formules"${ouvert ? ' data-ouvert' : ''}>${groupes
        .map(
          g =>
            `<div class="co-filtre" role="group" aria-label="${g.nom}"><span class="co-filtre__nom">${g.nom}</span><span class="co-filtre__choix">${g.v
              .map(v => {
                const oui = String(c[g.k]) === String(v),
                  rien = !oui && !l.some(x => passe(x, { ...c, [g.k]: v }, toutes));
                return `<button class="co-puce" type="button" aria-pressed="${oui}"${rien ? ' disabled' : ''} ${attr(g.k, oui ? '' : v)}>${esc(g.dire(v))}</button>`;
              })
              .join('')}</span></div>`
        )
        .join(
          ''
        )}<div class="co-filtres__pied"><span role="status">${reste.length} ${reste.length > 1 ? 'formules' : 'formule'}</span>${groupes.length > 1 ? `<button class="co-lien co-lien--plus" type="button" aria-expanded="${!!ouvert}" ${attr('plus', ouvert ? '' : '1')}>${P('filtre')}<span>${ouvert ? 'Moins de filtres' : 'Plus de filtres'}</span></button>` : ''}${n ? `<button class="co-lien" type="button" ${attr('tout', '')}>Tout montrer</button>` : ''}</div></section>`
    };
  }

  /* les trois sortes d'offre, seulement celles qui existent */
  const SORTES = [
    ['f', 'joueur', 'À la séance'],
    ['p', 'cocher', 'Pack'],
    ['a', 'agenda', 'Abonnement']
  ];
  function onglets(dispo, actif, attr) {
    const l = SORTES.filter(s => dispo.includes(s[0]));
    return l.length < 2
      ? ''
      : `<div class="co-onglets" role="tablist" aria-label="Sorte de formule">${l.map(([k, p, nom]) => `<button class="co-onglet" type="button" role="tab" aria-selected="${k === actif}" ${attr(k)}>${P(p)}<span>${nom}</span></button>`).join('')}</div>`;
  }

  window.Cours = {
    terrain,
    familles,
    formules,
    vitrine,
    ronds,
    packs,
    abos,
    nomAbo,
    onglets,
    filtrer,
    euros,
    duree,
    prix,
    parPeriode
  };
})();
